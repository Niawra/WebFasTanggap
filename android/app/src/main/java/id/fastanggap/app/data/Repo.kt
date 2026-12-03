package id.fastanggap.app.data

import id.fastanggap.app.BuildConfig
import io.github.jan.supabase.auth.Auth
import io.github.jan.supabase.auth.auth
import io.github.jan.supabase.auth.providers.builtin.Email
import io.github.jan.supabase.auth.providers.builtin.OTP
import io.github.jan.supabase.createSupabaseClient
import io.github.jan.supabase.postgrest.Postgrest
import io.github.jan.supabase.postgrest.from
import io.github.jan.supabase.postgrest.postgrest
import io.github.jan.supabase.postgrest.query.Columns
import io.github.jan.supabase.postgrest.query.Order
import io.github.jan.supabase.realtime.PostgresAction
import io.github.jan.supabase.realtime.Realtime
import io.github.jan.supabase.realtime.channel
import io.github.jan.supabase.realtime.postgresChangeFlow
import io.github.jan.supabase.realtime.decodeRecord
import io.github.jan.supabase.postgrest.query.filter.FilterOperator
import kotlinx.coroutines.flow.map
import io.github.jan.supabase.realtime.realtime
import io.github.jan.supabase.storage.Storage
import io.github.jan.supabase.storage.storage
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.onCompletion
import kotlinx.coroutines.flow.onStart
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put
import java.util.UUID
import kotlin.time.Duration.Companion.hours

/** Semua akses ke Supabase. Tabelnya sama dengan yang dipakai website. */
object Repo {
    val supabase = createSupabaseClient(BuildConfig.SUPABASE_URL, BuildConfig.SUPABASE_KEY) {
        install(Auth) {
            // Bawaan library: perpanjangan token berhenti saat aplikasi ke latar belakang, sehingga
            // setelah token habis (±1 jam) pemantau notifikasi gagal sampai aplikasi dibuka lagi.
            enableLifecycleCallbacks = false
            // Link pendaftaran di email membuka aplikasi lewat fastanggap://login.
            scheme = "fastanggap"
            host = "login"
        }
        install(Postgrest)
        install(Storage)
        install(Realtime)
    }

    private const val BUCKET = "report-photos"
    private const val KOLOM_LAPORAN = "*, categories(name), locations(name)"

    /* ---------- akun ---------- */

    /** Siswa wajib memakai email sekolah: NIS@student.smktelkom-pwt.sch.id. Petugas dikecualikan. */
    private val POLA_EMAIL_SISWA = Regex("^[0-9]+@student\\.smktelkom-pwt\\.sch\\.id$", RegexOption.IGNORE_CASE)
    const val PESAN_EMAIL_SISWA = "Harus gunakan email sekolah (NIS@student.smktelkom-pwt.sch.id)."
    fun emailSiswaValid(email: String): Boolean = POLA_EMAIL_SISWA.matches(email.trim())

    suspend fun muatSesi(): Sesi? {
        supabase.auth.awaitInitialization()
        val user = supabase.auth.currentUserOrNull() ?: return null
        val profil = supabase.from("profiles")
            .select { filter { eq("id", user.id) } }
            .decodeSingleOrNull<Profil>()
        return Sesi(
            id = user.id,
            email = user.email.orEmpty(),
            nama = profil?.nama ?: user.email.orEmpty().substringBefore("@"),
            panggilan = profil?.nickname?.trim().orEmpty(),
            peran = if (profil?.role == "petugas") Peran.PETUGAS else Peran.SISWA,
            kelas = profil?.kelas.orEmpty(),
            telepon = profil?.phone.orEmpty(),
            peringatan = profil?.peringatan ?: 0,
            perluSandi = (user.userMetadata?.get("perlu_sandi") as? JsonPrimitive)?.content == "true",
        )
    }

    /** Daftar cukup dengan NIS: link dikirim ke email sekolah, kata sandi dibuat setelah link dibuka. */
    suspend fun kirimLinkDaftar(nis: String) {
        supabase.auth.signInWith(OTP, redirectUrl = "fastanggap://login") {
            email = "${nis.trim()}@student.smktelkom-pwt.sch.id"
            createUser = true
            data = buildJsonObject {
                put("full_name", nis.trim())
                put("perlu_sandi", true)
            }
        }
    }

    /** Masuk lewat link email = pendaftaran: tandai wajib buat kata sandi (juga untuk akun lama). */
    suspend fun tandaiPerluSandi() {
        supabase.auth.updateUser { data = buildJsonObject { put("perlu_sandi", true) } }
    }

    suspend fun aturSandi(sandi: String): Sesi? {
        supabase.auth.updateUser {
            password = sandi
            data = buildJsonObject { put("perlu_sandi", false) }
        }
        return muatSesi()
    }

    suspend fun masuk(email: String, sandi: String): Sesi? {
        // Siswa boleh mengetik NIS saja.
        val akun = email.trim().let { if (it.all(Char::isDigit)) "$it@student.smktelkom-pwt.sch.id" else it }
        supabase.auth.signInWith(Email) {
            this.email = akun
            password = sandi
        }
        return muatSesi()
    }

    /** Daftar akun siswa baru, lalu langsung masuk. Sama seperti di website. */
    suspend fun daftar(nama: String, kelas: String, email: String, sandi: String): Sesi? {
        supabase.auth.signUpWith(Email) {
            this.email = email.trim()
            password = sandi
            data = buildJsonObject { put("full_name", nama.trim()) }
        }
        if (supabase.auth.currentSessionOrNull() == null) {
            supabase.auth.signInWith(Email) {
                this.email = email.trim()
                password = sandi
            }
        }
        val user = supabase.auth.currentUserOrNull() ?: return null
        supabase.from("profiles").update({
            set("full_name", nama.trim())
            set("class_name", kelas.trim())
        }) { filter { eq("id", user.id) } }
        return muatSesi()
    }

    suspend fun keluar() = supabase.auth.signOut()

    /** Simpan nama panggilan ke kolom profiles.nickname. */
    suspend fun simpanPanggilan(idPengguna: String, panggilan: String) {
        supabase.from("profiles").update({ set("nickname", panggilan.trim()) }) {
            filter { eq("id", idPengguna) }
        }
    }

    /** Nomor WhatsApp disimpan dalam format 62xxxx tanpa tanda plus. */
    suspend fun simpanTelepon(idPengguna: String, nomor: String) {
        supabase.from("profiles").update({ set("phone", normalkanNomor(nomor)) }) {
            filter { eq("id", idPengguna) }
        }
    }

    fun normalkanNomor(nomor: String): String {
        val angka = nomor.filter { it.isDigit() }
        return when {
            angka.startsWith("0") -> "62" + angka.drop(1)
            angka.startsWith("8") -> "62$angka"
            else -> angka
        }
    }

    /* ---------- referensi ---------- */

    suspend fun kategori(): List<Ref> =
        supabase.from("categories").select { order("name", Order.ASCENDING) }
            .decodeList<Ref>().filter { it.aktif }

    suspend fun lokasi(): List<Ref> =
        supabase.from("locations").select { order("name", Order.ASCENDING) }
            .decodeList<Ref>().filter { it.aktif }

    /* ---------- laporan ---------- */

    /** RLS di Supabase yang menentukan isinya: siswa hanya miliknya, petugas semuanya. */
    suspend fun laporan(): List<Laporan> =
        supabase.from("reports").select(Columns.raw(KOLOM_LAPORAN)) {
            order("created_at", Order.DESCENDING)
        }.decodeList<Laporan>()

    suspend fun profil(): Map<String, Profil> =
        supabase.from("profiles").select().decodeList<Profil>().associateBy { it.id }

    suspend fun kirimLaporan(
        idPengguna: String,
        kategoriId: String,
        lokasiId: String,
        judul: String,
        deskripsi: String,
        fotoJpeg: ByteArray?,
    ): HasilKode {
        val jalur = fotoJpeg?.let {
            val path = "$idPengguna/${UUID.randomUUID()}.jpg"
            supabase.storage.from(BUCKET).upload(path, it)
            path
        }
        return supabase.from("reports").insert(
            LaporanBaru(idPengguna, kategoriId, lokasiId, judul.trim(), deskripsi.trim(), jalur),
        ) { select(Columns.list("id", "code")) }.decodeSingle<HasilKode>()
    }

    /** Hapus laporan milik sendiri yang belum diproses. Gagal jika database menolak (RLS). */
    suspend fun hapusLaporan(idLaporan: String) {
        val terhapus = supabase.from("reports").delete {
            select()
            filter { eq("id", idLaporan) }
        }.decodeList<Laporan>()
        check(terhapus.isNotEmpty()) { "Laporan tidak bisa dihapus." }
    }

    suspend fun urlFoto(jalur: String): String =
        supabase.storage.from(BUCKET).createSignedUrl(jalur, 1.hours)

    /** Petugas mengambil tugas. Database hanya menerima petugas pertama. */
    suspend fun ambilTugas(idLaporan: String): HasilAmbil =
        supabase.postgrest.rpc("ambil_tugas", buildJsonObject { put("p_id", idLaporan) })
            .decodeAs<HasilAmbil>()

    suspend fun ubahStatus(laporan: Laporan, status: Status, catatan: String, idPetugas: String) {
        supabase.from("reports").update({
            set("status", status.db)
            if (status == Status.DITOLAK) set("rejection_reason", catatan.trim())
        }) { filter { eq("id", laporan.id) } }
        if (status != Status.DITOLAK && catatan.isNotBlank()) {
            supabase.from("report_notes").insert(Catatan(laporan.id, idPetugas, catatan.trim()))
        }
    }

    /** Petugas: tolak laporan asal-asalan, tanpa peringatan/blokir (migrasi-tolak-otomatis.sql). */
    suspend fun tandaiAsal(idLaporan: String, alasan: String) {
        supabase.postgrest.rpc("tandai_asal", buildJsonObject { put("p_id", idLaporan); put("p_alasan", alasan) })
    }

    /** Petugas: munculkan lagi laporan yang disembunyikan dan cabut peringatannya. */
    suspend fun pulihkan(idLaporan: String) {
        supabase.postgrest.rpc("pulihkan_laporan", buildJsonObject { put("p_id", idLaporan) })
    }

    /** Nomor WA petugas yang menangani laporan milik pelapor ini (lihat migrasi-aplikasi.sql). */
    suspend fun kontakPetugas(idLaporan: String): String? {
        val mentah = supabase.postgrest.rpc("kontak_petugas", buildJsonObject { put("p_id", idLaporan) }).data
        val isi = Json.parseToJsonElement(mentah.ifBlank { "null" })
        return (isi as? JsonPrimitive)?.takeIf { it.isString }?.content
    }

    /** Mengalir setiap kali tabel reports berubah, supaya daftar tugas selalu segar. */
    fun perubahanLaporan(): Flow<PostgresAction> {
        val kanal = supabase.channel("laporan-${UUID.randomUUID()}")
        return kanal.postgresChangeFlow<PostgresAction>(schema = "public") { table = "reports" }
            .onStart { kanal.subscribe() }
            .onCompletion { supabase.realtime.removeChannel(kanal) }
    }

    /* ---------- untuk notifikasi sistem ---------- */

    /** Perpanjang token login kalau hampir/sudah habis (dipakai pemantau di latar belakang). */
    suspend fun pastikanToken() {
        supabase.auth.awaitInitialization()
        val s = supabase.auth.currentSessionOrNull() ?: return
        if (s.expiresAt < kotlinx.datetime.Clock.System.now() + kotlin.time.Duration.parse("2m")) {
            supabase.auth.refreshCurrentSession()
        }
    }

    /** Setiap pesan chat baru (RLS membatasi yang terlihat). */
    fun perubahanPesan(): Flow<PostgresAction> {
        val kanal = supabase.channel("pesan-${UUID.randomUUID()}")
        return kanal.postgresChangeFlow<PostgresAction.Insert>(schema = "public") { table = "report_messages" }
            .onStart { kanal.subscribe() }
            .onCompletion { supabase.realtime.removeChannel(kanal) }
    }

    /** Catatan petugas terbaru untuk laporan ini (diisi saat status diubah). */
    suspend fun catatanTerakhir(idLaporan: String): String? =
        supabase.from("report_notes").select(Columns.list("note")) {
            filter { eq("report_id", idLaporan) }
            order("created_at", Order.DESCENDING)
            limit(1)
        }.decodeList<IsiCatatan>().firstOrNull()?.note

    /** Pesan chat paling akhir yang terlihat (untuk titik awal pengecekan). */
    suspend fun pesanTerakhir(): Pesan? =
        supabase.from("report_messages").select {
            order("created_at", Order.DESCENDING)
            limit(1)
        }.decodeList<Pesan>().firstOrNull()

    /** Pesan dari orang lain setelah waktu tertentu. RLS membatasi siswa ke laporannya sendiri. */
    suspend fun pesanSejak(sejak: String, kecuali: String): List<Pesan> =
        supabase.from("report_messages").select {
            filter {
                gt("created_at", sejak)
                neq("sender_id", kecuali)
            }
            order("created_at", Order.ASCENDING)
            limit(30)
        }.decodeList<Pesan>()

    /* ---------- chat per laporan ---------- */

    suspend fun muatChat(idLaporan: String): List<Pesan> =
        supabase.from("report_messages").select {
            filter { eq("report_id", idLaporan) }
            order("created_at", Order.ASCENDING)
        }.decodeList<Pesan>()

    suspend fun kirimChat(idLaporan: String, idPengirim: String, isi: String) {
        supabase.from("report_messages").insert(PesanBaru(idLaporan, idPengirim, isi.trim()))
    }

    /**
     * Nama orang-orang di obrolan satu laporan. Pakai fungsi nama_chat (migrasi-nama-chat.sql)
     * supaya siswa juga bisa melihat nama petugas; kalau fungsinya belum ada, baca profiles biasa.
     */
    suspend fun namaChat(idLaporan: String, ids: Collection<String>): Map<String, Profil> {
        val lewatFungsi = runCatching {
            supabase.postgrest.rpc("nama_chat", buildJsonObject { put("p_id", idLaporan) })
                .decodeList<Profil>().associateBy { it.id }
        }.getOrNull().orEmpty()
        val kurang = ids.filter { it !in lewatFungsi }
        return lewatFungsi + runCatching { namaPengguna(kurang) }.getOrDefault(emptyMap())
    }

    suspend fun namaPengguna(ids: Collection<String>): Map<String, Profil> =
        if (ids.isEmpty()) emptyMap()
        else supabase.from("profiles").select { filter { isIn("id", ids.toList()) } }
            .decodeList<Profil>().associateBy { it.id }

    /** Pesan baru di laporan ini, langsung dari realtime. */
    fun chatMasuk(idLaporan: String): Flow<Pesan> {
        val kanal = supabase.channel("chat-$idLaporan-${UUID.randomUUID()}")
        return kanal.postgresChangeFlow<PostgresAction.Insert>(schema = "public") {
            table = "report_messages"
            filter("report_id", FilterOperator.EQ, idLaporan)
        }.map { it.decodeRecord<Pesan>() }
            .onStart { kanal.subscribe() }
            .onCompletion { supabase.realtime.removeChannel(kanal) }
    }
}
