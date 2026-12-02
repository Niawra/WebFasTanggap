package id.fastanggap.app.notif

import android.Manifest
import android.annotation.SuppressLint
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import androidx.work.Constraints
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import id.fastanggap.app.MainActivity
import id.fastanggap.app.R
import java.util.concurrent.TimeUnit

/** Satu kejadian yang perlu dikabarkan ke pengguna. */
data class Kabar(
    val idLaporan: String,
    val jenis: String,
    val judul: String,
    val isi: String,
    /** Versi pendek untuk notifikasi kecil di dalam aplikasi. */
    val ringkas: String,
)

/** Notifikasi sistem Android (status bar / laci notifikasi). */
object Notifikasi {
    const val KANAL = "laporan"
    const val EKSTRA_LAPORAN = "laporan_id"
    private const val KERJA = "cek-laporan"

    fun buatKanal(ctx: Context) {
        val kanal = NotificationChannel(KANAL, "Laporan & pesan", NotificationManager.IMPORTANCE_HIGH).apply {
            description = "Status laporan, pesan dari petugas, dan laporan baru"
        }
        val pantau = NotificationChannel(KANAL_PANTAU, "Pemantau latar belakang", NotificationManager.IMPORTANCE_MIN).apply {
            description = "Ikon tetap selama FasTanggap memantau laporan di latar belakang"
            setShowBadge(false)
        }
        ctx.getSystemService(NotificationManager::class.java).createNotificationChannels(listOf(kanal, pantau))
    }

    const val KANAL_PANTAU = "pantau"

    fun bolehTampil(ctx: Context): Boolean =
        Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU ||
            ContextCompat.checkSelfPermission(ctx, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED

    @SuppressLint("MissingPermission")
    fun tampil(ctx: Context, k: Kabar) {
        if (!bolehTampil(ctx)) return
        val buka = Intent(ctx, MainActivity::class.java).apply {
            // action unik supaya PendingIntent tiap laporan tidak saling menimpa.
            action = "id.fastanggap.app.BUKA_LAPORAN.${k.idLaporan}"
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP
            putExtra(EKSTRA_LAPORAN, k.idLaporan)
        }
        val pi = PendingIntent.getActivity(
            ctx,
            k.idLaporan.hashCode(),
            buka,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
        val n = NotificationCompat.Builder(ctx, KANAL)
            .setSmallIcon(R.drawable.ic_notif)
            .setColor(0xFFDD3333.toInt())
            .setContentTitle(k.judul)
            .setContentText(k.isi)
            .setStyle(NotificationCompat.BigTextStyle().bigText(k.isi))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setCategory(NotificationCompat.CATEGORY_MESSAGE)
            .setAutoCancel(true)
            .setContentIntent(pi)
            .build()
        NotificationManagerCompat.from(ctx).notify("${k.jenis}:${k.idLaporan}".hashCode(), n)
    }

    /** Cek berkala tiap ±15 menit (batas minimum WorkManager), tetap jalan walau aplikasi ditutup. */
    fun jadwalkan(ctx: Context) {
        val kerja = PeriodicWorkRequestBuilder<CekWorker>(15, TimeUnit.MINUTES)
            .setConstraints(jaringan)
            .build()
        WorkManager.getInstance(ctx).enqueueUniquePeriodicWork(KERJA, ExistingPeriodicWorkPolicy.KEEP, kerja)
        jadwalkanCepat(ctx, lanjutan = false)
        LayananPantau.mulai(ctx)
    }

    const val TAG_CEPAT = "cek-cepat"
    private val jaringan = Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build()

    /**
     * Cek sekali lagi ±1 menit dari sekarang. Saat HP aktif ini membuat notifikasi datang
     * dalam 1–2 menit walau aplikasi ditutup; saat HP tidur (Doze) Android akan menundanya.
     */
    fun jadwalkanCepat(ctx: Context, lanjutan: Boolean = true) {
        val kerja = OneTimeWorkRequestBuilder<CekWorker>()
            .setInitialDelay(1, TimeUnit.MINUTES)
            .setConstraints(jaringan)
            .addTag(TAG_CEPAT)
            .build()
        // Dari aplikasi: KEEP (jangan dobel). Dari worker yang sedang jalan: sambung setelahnya.
        val aturan = if (lanjutan) ExistingWorkPolicy.APPEND_OR_REPLACE else ExistingWorkPolicy.KEEP
        WorkManager.getInstance(ctx).enqueueUniqueWork(TAG_CEPAT, aturan, kerja)
    }

    /** Dipanggil saat keluar akun. */
    fun berhenti(ctx: Context) {
        LayananPantau.hentikan(ctx)
        WorkManager.getInstance(ctx).cancelUniqueWork(KERJA)
        WorkManager.getInstance(ctx).cancelUniqueWork(TAG_CEPAT)
        NotificationManagerCompat.from(ctx).cancelAll()
        Pemeriksa.lupakan(ctx)
    }
}
