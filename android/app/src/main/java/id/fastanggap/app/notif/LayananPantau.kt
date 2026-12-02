package id.fastanggap.app.notif

import android.app.PendingIntent
import android.app.Service
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.IBinder
import androidx.core.app.NotificationCompat
import androidx.core.app.ServiceCompat
import androidx.core.content.ContextCompat
import id.fastanggap.app.MainActivity
import id.fastanggap.app.R
import id.fastanggap.app.data.Repo
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.catch
import kotlinx.coroutines.flow.collect
import kotlinx.coroutines.flow.onEach
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch

/**
 * Layanan latar (foreground service): tetap tersambung ke realtime Supabase walau aplikasi
 * ditutup, sehingga notifikasi datang seketika. Selama berjalan ada ikon tetap di status bar.
 */
class LayananPantau : Service() {
    private val lingkup = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private var jalan = false

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        tampilkanIkon()
        if (!jalan) {
            jalan = true
            lingkup.launch {
                if (runCatching { Repo.muatSesi() }.getOrNull() == null) {
                    // Belum/tidak lagi masuk akun: tidak ada yang perlu dipantau.
                    stopSelf()
                    return@launch
                }
                pantau { Repo.perubahanLaporan() }
                pantau { Repo.perubahanPesan() }
                // Cadangan kalau sambungan realtime putus diam-diam.
                launch {
                    while (isActive) {
                        periksa()
                        delay(90_000)
                    }
                }
            }
        }
        return START_STICKY
    }

    /** Dengarkan satu aliran realtime; kalau putus, sambung lagi setelah jeda. */
    private fun pantau(aliran: () -> Flow<*>) = lingkup.launch {
        while (isActive) {
            aliran().onEach { periksa() }.catch { }.collect()
            delay(5_000)
        }
    }

    private suspend fun periksa() {
        runCatching { Pemeriksa.periksa(applicationContext) }
    }

    private fun tampilkanIkon() {
        val buka = PendingIntent.getActivity(
            this, 0,
            Intent(this, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP),
            PendingIntent.FLAG_IMMUTABLE,
        )
        val n = NotificationCompat.Builder(this, Notifikasi.KANAL_PANTAU)
            .setSmallIcon(R.drawable.ic_notif)
            .setColor(0xFFDD3333.toInt())
            .setContentTitle("FasTanggap aktif")
            .setContentText("Memantau laporan supaya notifikasi datang langsung")
            .setPriority(NotificationCompat.PRIORITY_MIN)
            .setOngoing(true)
            .setSilent(true)
            .setContentIntent(buka)
            .build()
        val jenis = if (Build.VERSION.SDK_INT >= 34) ServiceInfo.FOREGROUND_SERVICE_TYPE_REMOTE_MESSAGING else 0
        ServiceCompat.startForeground(this, ID_IKON, n, jenis)
    }

    override fun onDestroy() {
        lingkup.cancel()
        super.onDestroy()
    }

    companion object {
        private const val ID_IKON = 7001

        /** Aman dipanggil berkali-kali. Gagal diam-diam kalau Android melarang (mis. dari latar). */
        fun mulai(ctx: Context) {
            runCatching { ContextCompat.startForegroundService(ctx, Intent(ctx, LayananPantau::class.java)) }
        }

        fun hentikan(ctx: Context) {
            ctx.stopService(Intent(ctx, LayananPantau::class.java))
        }
    }
}

/** Setelah HP dinyalakan ulang / aplikasi diperbarui, jalankan lagi pemantau. */
class PemicuNyala : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        when (intent.action) {
            Intent.ACTION_BOOT_COMPLETED, Intent.ACTION_MY_PACKAGE_REPLACED, "android.intent.action.QUICKBOOT_POWERON" ->
                LayananPantau.mulai(context)
        }
    }
}
