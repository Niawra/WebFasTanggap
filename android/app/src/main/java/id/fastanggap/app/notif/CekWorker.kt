package id.fastanggap.app.notif

import android.content.Context
import androidx.work.CoroutineWorker
import androidx.work.WorkerParameters

/** Dijalankan WorkManager secara berkala: cek perubahan laporan lalu tampilkan notifikasi. */
class CekWorker(ctx: Context, params: WorkerParameters) : CoroutineWorker(ctx, params) {
    override suspend fun doWork(): Result {
        runCatching { Pemeriksa.periksa(applicationContext) }
        return Result.success()
    }
}
