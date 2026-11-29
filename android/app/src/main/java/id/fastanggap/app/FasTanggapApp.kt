package id.fastanggap.app

import android.app.Application
import android.content.Context
import id.fastanggap.app.notif.Notifikasi

class FasTanggapApp : Application() {
    companion object {
        /** Konteks aplikasi untuk notifikasi dan WorkManager (dipakai dari ViewModel). */
        lateinit var konteks: Context
            private set
    }

    override fun onCreate() {
        super.onCreate()
        konteks = this
        Notifikasi.buatKanal(this)
    }
}
