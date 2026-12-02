package id.fastanggap.app.notif

import android.content.Context
import androidx.core.content.edit
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.ProcessLifecycleOwner
import id.fastanggap.app.data.Peran
import id.fastanggap.app.data.Repo
import id.fastanggap.app.data.Status
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.asSharedFlow
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.serialization.json.Json

/**
 * Membandingkan data Supabase sekarang dengan catatan terakhir di HP, lalu mengabarkan:
 * - siswa: status laporannya berubah (beserta catatan/alasan petugas) dan pesan baru dari petugas;
 * - petugas: laporan baru masuk dan pesan baru di laporan yang ia tangani.
 * Dipanggil oleh CekWorker (berkala) dan oleh realtime saat aplikasi masih hidup.
 */
object Pemeriksa {
    private const val PREFS = "notif"
    private val kunci = Mutex()

    private val _diDalam = MutableSharedFlow<Kabar>(extraBufferCapacity = 16)
    /** Kabar saat aplikasi sedang dibuka: ditampilkan sebagai notifikasi kecil di dalam aplikasi. */
    val diDalam = _diDalam.asSharedFlow()

    private fun latarDepan(): Boolean =
        ProcessLifecycleOwner.get().lifecycle.currentState.isAtLeast(Lifecycle.State.STARTED)

    fun lupakan(ctx: Context) = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit(commit = true) { clear() }

    /** Ringkasan pengecekan terakhir, ditampilkan di halaman Akun untuk diagnosa. */
    fun diagnosa(ctx: Context): String {
        val p = ctx.getSharedPreferences(PREFS_DIAG, Context.MODE_PRIVATE)
        val waktu = p.getLong("waktu", 0L).takeIf { it > 0 } ?: return "Belum pernah mengecek."
        val jam = java.text.SimpleDateFormat("dd/MM HH:mm:ss", java.util.Locale("id")).format(java.util.Date(waktu))
        val asal = p.getString("asal", "")
        val galat = p.getString("galat", null)
        return "Cek terakhir $jam ($asal): " + (galat?.let { "GAGAL – $it" } ?: "berhasil")
    }

    private const val PREFS_DIAG = "notif_diag"

    suspend fun periksa(ctx: Context) {
        val hasil = runCatching { periksaInti(ctx) }
        val asal = if (latarDepan()) "aplikasi dibuka" else "latar belakang"
        ctx.getSharedPreferences(PREFS_DIAG, Context.MODE_PRIVATE).edit {
            putLong("waktu", System.currentTimeMillis())
            putString("asal", asal)
            putString("galat", hasil.exceptionOrNull()?.let { (it.message ?: it::class.simpleName).orEmpty().take(120) })
        }
        hasil.getOrThrow()
    }

    private suspend fun periksaInti(ctx: Context) = kunci.withLock {
        Repo.pastikanToken()
        val sesi = Repo.muatSesi() ?: error("belum masuk / sesi hilang")
        val prefs = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        if (prefs.getString("user", null) != sesi.id) prefs.edit(commit = true) { clear(); putString("user", sesi.id) }

        val petugas = sesi.peran == Peran.PETUGAS
        val kabar = mutableListOf<Kabar>()
        val semua = Repo.laporan()

        // Pertama kali hanya mencatat keadaan awal, tanpa notifikasi.
        val lama: Map<String, String>? = prefs.getString("status", null)
            ?.let { runCatching { Json.decodeFromString<Map<String, String>>(it) }.getOrNull() }
        if (lama != null) {
            for (l in semua) {
                val sebelum = lama[l.id]
                if (petugas) {
                    if (sebelum == null && !l.tersembunyi && Status.dari(l.status) == Status.MENUNGGU) {
                        val tempat = l.lokasi.takeIf { it.isNotBlank() }?.let { " · $it" }.orEmpty()
                        kabar += Kabar(l.id, "baru", "Laporan baru masuk", "${l.kode} · ${l.title}$tempat", "Laporan baru ${l.kode}")
                    }
                } else if (sebelum != null && sebelum != l.status) {
                    val st = Status.dari(l.status)
                    val catatan = if (st == Status.DITOLAK) l.alasanTolak else runCatching { Repo.catatanTerakhir(l.id) }.getOrNull()
                    val judul = when (st) {
                        Status.DIPROSES -> "Laporanmu sedang diproses"
                        Status.SELESAI -> "Laporanmu sudah selesai"
                        Status.DITOLAK -> "Laporanmu ditolak"
                        Status.MENUNGGU -> "Status laporanmu berubah"
                    }
                    val tambahan = catatan?.takeIf { it.isNotBlank() }?.let { "\nCatatan petugas: $it" }.orEmpty()
                    kabar += Kabar(l.id, "status", judul, "${l.kode} · ${l.title}$tambahan", "${l.kode}: ${st.label}")
                }
            }
        }
        prefs.edit { putString("status", Json.encodeToString(semua.associate { it.id to it.status })) }

        // Pesan chat baru dari orang lain.
        val sejak = prefs.getString("pesan", null)
        if (sejak == null) {
            prefs.edit { putString("pesan", Repo.pesanTerakhir()?.createdAt ?: "1970-01-01T00:00:00Z") }
        } else {
            val baru = Repo.pesanSejak(sejak, sesi.id)
            val milik = semua.associateBy { it.id }
            for (p in baru) {
                val l = milik[p.reportId] ?: continue
                if (petugas && l.assignedTo != sesi.id) continue
                val dari = if (petugas) "pelapor" else "petugas"
                kabar += Kabar(l.id, "pesan", "Pesan baru dari $dari · ${l.kode}", p.body, "Pesan baru di ${l.kode}")
            }
            baru.lastOrNull()?.let { prefs.edit { putString("pesan", it.createdAt) } }
        }

        if (kabar.isEmpty()) return@withLock
        // Selalu kirim ke status bar; kalau aplikasi sedang dibuka, tampil juga di dalam aplikasi.
        val depan = latarDepan()
        kabar.forEach {
            Notifikasi.tampil(ctx, it)
            if (depan) _diDalam.tryEmit(it)
        }
    }
}
