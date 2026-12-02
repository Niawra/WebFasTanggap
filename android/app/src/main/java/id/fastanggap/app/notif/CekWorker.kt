package id.fastanggap.app.notif

import android.content.Context
import androidx.work.CoroutineWorker
import androidx.work.WorkerParameters

/** Dijalankan WorkManager secara berkala: cek perubahan laporan lalu tampilkan notifikasi. */
class CekWorker(ctx: Context, params: WorkerParameters) : CoroutineWorker(ctx, params) {
    override suspend fun doWork(): Result {
        runCatching { Pemeriksa.periksa(applicationContext) }
        // Coba hidupkan lagi pemantau kalau sempat dimatikan HP (Android bisa menolak dari latar).
        LayananPantau.mulai(applicationContext)
        // Cek cepat menjadwalkan dirinya lagi (±1 menit); yang berkala 15 menit jadi cadangan.
        if (tags.contains(Notifikasi.TAG_CEPAT)) Notifikasi.jadwalkanCepat(applicationContext)
        return Result.success()
    }
}
