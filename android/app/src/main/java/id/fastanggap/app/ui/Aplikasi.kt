package id.fastanggap.app.ui

import android.Manifest
import android.os.Build
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.ui.platform.LocalContext
import id.fastanggap.app.notif.Notifikasi
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.scaleOut
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutVertically
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.AssignmentInd
import androidx.compose.material.icons.rounded.Home
import androidx.compose.material.icons.rounded.Inbox
import androidx.compose.material.icons.rounded.Insights
import androidx.compose.material.icons.rounded.NotificationsActive
import androidx.compose.material.icons.rounded.Person
import androidx.compose.material.icons.rounded.ReceiptLong
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import dev.chrisbanes.haze.HazeState
import dev.chrisbanes.haze.hazeSource
import id.fastanggap.app.AppViewModel
import id.fastanggap.app.data.Laporan
import id.fastanggap.app.data.Peran
import id.fastanggap.app.ui.petugas.AksiPetugas
import id.fastanggap.app.ui.petugas.AkunLayar
import id.fastanggap.app.ui.petugas.DaftarTugas
import id.fastanggap.app.ui.petugas.RingkasanPetugas
import id.fastanggap.app.ui.petugas.TugasSaya
import id.fastanggap.app.ui.siswa.BerandaSiswa
import id.fastanggap.app.ui.siswa.DetailLaporan
import id.fastanggap.app.ui.siswa.DialogPanggilan
import id.fastanggap.app.ui.siswa.LaporanSaya
import id.fastanggap.app.ui.siswa.LaporFlow
import kotlinx.coroutines.delay

@Composable
fun Aplikasi(vm: AppViewModel) {
    Box(Modifier.fillMaxSize().background(Warna.Latar)) {
        AnimatedContent(
            targetState = when {
                vm.memuat -> 0
                vm.sesi == null -> 1
                vm.sesi?.perluSandi == true -> 3
                else -> 2
            },
            transitionSpec = { (fadeIn(tween(400)) + scaleIn(initialScale = 0.96f)) togetherWith fadeOut(tween(250)) },
            label = "akar",
        ) { tahap ->
            when (tahap) {
                0 -> Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                    CircularProgressIndicator(color = Warna.Merah)
                }
                1 -> {
                    var daftar by rememberSaveable { mutableStateOf(false) }
                    BackHandler(enabled = daftar) { daftar = false }
                    if (daftar) DaftarLayar(vm, keMasuk = { daftar = false })
                    else MasukLayar(vm, keDaftar = { daftar = true })
                }
                3 -> AturSandiLayar(vm)
                else -> Rangka(vm)
            }
        }
        NotifPulau(vm)
    }
}

/** Kerangka setelah masuk: isi tab + bilah kaca + lapisan layar penuh. */
@Composable
private fun Rangka(vm: AppViewModel) {
    val sesi = vm.sesi ?: return
    val petugas = sesi.peran == Peran.PETUGAS
    val kaca = remember { HazeState() }
    var tab by rememberSaveable { mutableIntStateOf(0) }
    var lapor by remember { mutableStateOf(false) }
    var detail by remember { mutableStateOf<Laporan?>(null) }
    var ai by remember { mutableStateOf(false) }
    val lingkup = rememberCoroutineScope()
    val transisi = remember { TransisiDetail(lingkup) }
    val asalKartu = remember { AsalKartu() }
    val tutupDetail: (Float) -> Unit = { v -> transisi.tutup(v) { detail = null } }

    // Android 13+: minta izin notifikasi sistem setelah masuk (sistem membatasi maksimal 2 kali tolak).
    val konteks = LocalContext.current
    val mintaIzin = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { boleh ->
        if (!boleh) vm.kabari("Notifikasi dimatikan. Izinkan di Pengaturan HP.")
    }
    LaunchedEffect(Unit) {
        if (!Notifikasi.bolehTampil(konteks) && Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            mintaIzin.launch(Manifest.permission.POST_NOTIFICATIONS)
        }
    }

    // Notifikasi diketuk: buka detail laporannya begitu datanya sudah termuat.
    LaunchedEffect(vm.bukaId, vm.laporan, vm.tersembunyi) {
        val id = vm.bukaId ?: return@LaunchedEffect
        val l = (vm.laporan + vm.tersembunyi).firstOrNull { it.id == id } ?: return@LaunchedEffect
        ai = false
        lapor = false
        detail = l
        transisi.buka(null)
        vm.selesaiBuka()
    }

    BackHandler(enabled = ai || lapor || detail != null || tab != 0) {
        when {
            ai -> ai = false
            lapor -> lapor = false
            detail != null -> tutupDetail(0f)
            else -> tab = 0
        }
    }

    val item = if (petugas) {
        listOf(
            ItemNav("Tugas", Icons.Rounded.Inbox),
            ItemNav("Tugasku", Icons.Rounded.AssignmentInd),
            ItemNav("Ringkasan", Icons.Rounded.Insights),
            ItemNav("Akun", Icons.Rounded.Person),
        )
    } else {
        listOf(
            ItemNav("Beranda", Icons.Rounded.Home),
            ItemNav("Laporan", Icons.Rounded.ReceiptLong),
            ItemNav("Akun", Icons.Rounded.Person),
        )
    }

    // Siswa yang belum punya nama panggilan (baru daftar) ditanya lewat popup.
    if (!petugas && sesi.panggilan.isBlank()) DialogPanggilan(vm)

    CompositionLocalProvider(LocalAsalKartu provides asalKartu) {
    Box(Modifier.fillMaxSize()) {
        Box(
            Modifier
                .fillMaxSize()
                .hazeSource(kaca)
                .background(Warna.Latar),
        ) {
            AnimatedContent(
                targetState = tab,
                transitionSpec = {
                    val arah = if (targetState > initialState) 1 else -1
                    (fadeIn(tween(260)) + slideInVertically(pegas()) { arah * it / 14 }) togetherWith fadeOut(tween(160))
                },
                label = "tab",
            ) { t ->
                val buka: (Laporan) -> Unit = {
                    detail = it
                    transisi.buka(asalKartu.ambil())
                }
                if (petugas) {
                    when (t) {
                        0 -> DaftarTugas(vm, buka)
                        1 -> TugasSaya(vm, buka)
                        2 -> RingkasanPetugas(vm)
                        else -> AkunLayar(vm)
                    }
                } else {
                    when (t) {
                        0 -> BerandaSiswa(vm, buka, lapor = { lapor = true }, semua = { tab = 1 })
                        1 -> LaporanSaya(vm, buka)
                        else -> AkunLayar(vm)
                    }
                }
            }
        }

        // Daftar digulir ke balik status bar dan memudar lewat blur bertahap.
        KepalaBuram(kaca, Modifier.align(Alignment.TopCenter))

        BilahKaca(
            state = kaca,
            item = item,
            terpilih = tab,
            pilih = { tab = it },
            modifier = Modifier.align(Alignment.BottomCenter).navigationBarsPadding().padding(bottom = 10.dp),
            aksi = if (petugas) null else Icons.Rounded.Add,
            labelAksi = "Buat laporan",
            tekanAksi = { lapor = true },
        )

        if (!lapor && detail == null) {
            TombolTanggapAi(
                buka = { ai = true },
                modifier = Modifier.align(Alignment.BottomEnd).navigationBarsPadding().padding(end = 20.dp, bottom = 96.dp),
            )
        }

        // Detail tumbuh dari kartu yang diketuk; usap ke bawah untuk mengecilkannya kembali.
        LembarDetail(transisi, tutup = tutupDetail) {
            detail?.let { l ->
                val segar = vm.laporan.firstOrNull { it.id == l.id } ?: l
                DetailLaporan(
                    vm,
                    segar,
                    tutup = { tutupDetail(0f) },
                    aksi = if (petugas) ({ AksiPetugas(vm, segar) }) else null,
                )
            }
        }

        AnimatedVisibility(
            visible = lapor,
            enter = slideInVertically(pegas()) { it } + fadeIn(),
            exit = slideOutVertically(tween(280)) { it } + fadeOut(),
        ) {
            LaporFlow(vm, tutup = { lapor = false }, lihat = { lapor = false; tab = 1 })
        }

        AnimatedVisibility(
            visible = ai,
            enter = slideInVertically(pegas()) { it } + fadeIn(),
            exit = slideOutVertically(tween(280)) { it } + fadeOut(),
        ) {
            TanggapAiLayar(vm, tutup = { ai = false })
        }
    }
    }
}

/** Notifikasi kecil yang turun dari atas seperti Dynamic Island. */
@Composable
private fun NotifPulau(vm: AppViewModel) {
    var teks by remember { mutableStateOf<String?>(null) }
    var tampil by remember { mutableStateOf(false) }
    LaunchedEffect(Unit) {
        vm.pesan.collect {
            teks = it
            tampil = true
            delay(2800)
            tampil = false
        }
    }
    Box(Modifier.fillMaxSize().statusBarsPadding().padding(top = 8.dp), contentAlignment = Alignment.TopCenter) {
        AnimatedVisibility(
            visible = tampil,
            enter = slideInVertically(pegas()) { -it * 2 } + scaleIn(initialScale = 0.6f) + fadeIn(),
            exit = slideOutVertically(tween(260)) { -it * 2 } + fadeOut(),
        ) {
            Row(
                Modifier
                    .clip(RoundedCornerShape(50))
                    .background(Color(0xF21D1B1B))
                    .padding(start = 8.dp, end = 18.dp, top = 8.dp, bottom = 8.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Box(
                    Modifier.size(30.dp).clip(CircleShape).background(Warna.Merah),
                    contentAlignment = Alignment.Center,
                ) { Icon(Icons.Rounded.NotificationsActive, null, tint = Color.White, modifier = Modifier.size(17.dp)) }
                Spacer(Modifier.width(10.dp))
                Text(teks.orEmpty(), color = Color.White, fontSize = 14.sp, fontWeight = FontWeight.Medium)
            }
        }
    }
}
