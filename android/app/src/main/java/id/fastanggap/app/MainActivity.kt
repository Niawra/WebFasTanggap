package id.fastanggap.app

import android.content.Intent
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.viewModels
import androidx.compose.runtime.Composable
import androidx.compose.ui.InternalComposeUiApi
import androidx.compose.ui.platform.createLifecycleAwareWindowRecomposer
import id.fastanggap.app.ui.Gerak
import androidx.compose.ui.tooling.preview.Preview
import id.fastanggap.app.data.Repo
import id.fastanggap.app.notif.Notifikasi
import io.github.jan.supabase.auth.handleDeeplinks
import id.fastanggap.app.ui.Aplikasi
import id.fastanggap.app.ui.TemaFasTanggap

class MainActivity : ComponentActivity() {
    private val vm: AppViewModel by viewModels()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        if (savedInstanceState == null) {
            bacaNotif(intent)
            bacaLink(intent)
        }
        // Skala animasi kita sendiri dipasang ke recomposer jendela, jadi saklar dan
        // kecepatan animasi di tab Akun sampai ke setiap animasi Compose.
        Gerak.mulai(this)
        @OptIn(InternalComposeUiApi::class)
        val recomposer = window.decorView.createLifecycleAwareWindowRecomposer(Gerak.skalaDurasi, lifecycle)
        setContent(parent = recomposer) {
            TemaFasTanggap { Aplikasi(vm) }
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        bacaNotif(intent)
        bacaLink(intent)
    }

    /** Link dari email (fastanggap://login#access_token=...): simpan sesinya lalu muat ulang akun. */
    private fun bacaLink(i: Intent?) {
        if (i?.data?.scheme != "fastanggap") return
        Repo.supabase.handleDeeplinks(i) { vm.setelahLink() }
    }

    /** Notifikasi diketuk: buka laporan terkait. */
    private fun bacaNotif(i: Intent?) {
        val id = i?.getStringExtra(Notifikasi.EKSTRA_LAPORAN) ?: return
        i.removeExtra(Notifikasi.EKSTRA_LAPORAN)
        vm.bukaDariNotif(id)
    }
}

@Preview(showBackground = true, showSystemUi = true)
@Composable
private fun AplikasiPreview() {
    TemaFasTanggap { Aplikasi(AppViewModel.contoh()) }
}
