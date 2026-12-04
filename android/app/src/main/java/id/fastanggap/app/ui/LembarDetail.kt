package id.fastanggap.app.ui

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.spring
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.RoundRect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Outline
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.TransformOrigin
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.lerp
import androidx.compose.ui.input.nestedscroll.NestedScrollConnection
import androidx.compose.ui.input.nestedscroll.NestedScrollSource
import androidx.compose.ui.input.nestedscroll.nestedScroll
import androidx.compose.ui.layout.boundsInRoot
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.Velocity
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.launch

/*
 * Detail laporan yang "tumbuh" dari kartunya (container transform), dan bisa diusap ke bawah
 * untuk ditutup: lembarnya mengecil kembali ke kartu asal mengikuti jari.
 *
 * Satu nilai [TransisiDetail.progres] menggerakkan semuanya: 0 = sebesar kartu, 1 = layar penuh.
 * Nilai itu hanya dibaca di graphicsLayer/drawBehind, jadi selama animasi tidak ada recompose.
 */

/** Membuka: sedikit memantul di akhir, supaya lembarnya "mendarat", bukan berhenti mendadak. */
private val PegasBuka = spring<Float>(dampingRatio = 0.8f, stiffness = 260f, visibilityThreshold = 0.001f)

/** Menutup: tanpa pantulan, langsung masuk ke tempat kartunya. */
private val PegasTutup = spring<Float>(dampingRatio = 1f, stiffness = 320f, visibilityThreshold = 0.001f)

/** Usapan lebih cepat dari ini (progres per detik) langsung menentukan arah. */
private const val UsapanMenentukan = 1.4f

/** Seberapa jauh ke depan lepasan pelan diproyeksikan sebelum memilih buka/tutup. */
private const val ProyeksiDetik = 0.14f

/** Kalau proyeksinya di bawah ini, lembar ditutup. */
private const val AmbangTutup = 0.72f

/** Batas kecepatan yang diteruskan ke pegas, supaya usapan keras tidak melempar terlalu jauh. */
private const val KecepatanMaks = 4.5f

/** Kotak kartu yang terakhir diketuk, dicatat oleh [Modifier.catatAsalKartu]. */
class AsalKartu {
    internal var kotak: Rect? = null

    /** Ambil kotak kartu yang barusan diketuk, sekali pakai. */
    fun ambil(): Rect? = kotak.also { kotak = null }
}

val LocalAsalKartu = staticCompositionLocalOf { AsalKartu() }

/** Kotak kartu di layar. Disimpan di objek biasa (bukan state), jadi menggulir tidak memicu recompose. */
class KotakKartu {
    var kotak: Rect = Rect.Zero
}

fun Modifier.ukurKotak(simpan: KotakKartu): Modifier =
    onGloballyPositioned { simpan.kotak = it.boundsInRoot() }

@Stable
class TransisiDetail(private val lingkup: CoroutineScope) {
    val progres = Animatable(0f)

    var asal by mutableStateOf<Rect?>(null)
        private set

    /** Lembar sedang tampil (termasuk selama animasi menutup). */
    var tampil by mutableStateOf(false)
        private set

    internal var ditarik = false
    internal var nilaiTarik = 1f

    fun buka(dari: Rect?) {
        asal = dari?.takeIf { it.width > 0f && it.height > 0f }
        tampil = true
        ditarik = false
        lingkup.launch {
            progres.snapTo(0f)
            progres.animateTo(1f, PegasBuka)
        }
    }

    fun tutup(kecepatan: Float = 0f, selesai: () -> Unit) {
        ditarik = false
        lingkup.launch {
            progres.animateTo(0f, PegasTutup, initialVelocity = kecepatan)
            tampil = false
            selesai()
        }
    }

    internal fun kembali(kecepatan: Float) {
        lingkup.launch { progres.animateTo(1f, PegasBuka, initialVelocity = kecepatan) }
    }

    internal fun geser(ke: Float) {
        nilaiTarik = ke
        lingkup.launch { progres.snapTo(ke) }
    }
}

private fun lerpF(a: Float, b: Float, t: Float) = a + (b - a) * t

/** Persegi membulat setinggi [tinggi] dari atas lapisan: lembar yang "tumbuh" ke bawah. */
private class PotongAtas(private val tinggi: Float, private val radius: Float) : Shape {
    override fun createOutline(size: Size, layoutDirection: LayoutDirection, density: Density): Outline =
        Outline.Rounded(RoundRect(0f, 0f, size.width, tinggi, CornerRadius(radius)))
}

/**
 * Menarik lembar ke bawah saat isinya sudah mentok di atas, dan mengembalikannya saat jari naik lagi.
 * Delta gulir datang dalam koordinat isi yang sedang diperkecil, jadi dikali [skala] supaya
 * lembar bergerak sejauh jari di layar.
 */
private class SambunganTarik(
    private val t: TransisiDetail,
    private val jarak: () -> Float,
    private val skala: () -> Float,
    private val tutup: (Float) -> Unit,
) : NestedScrollConnection {
    override fun onPreScroll(available: Offset, source: NestedScrollSource): Offset {
        if (!t.ditarik || available.y >= 0f) return Offset.Zero
        val sebelum = t.nilaiTarik
        val sesudah = (sebelum - available.y * skala() / jarak()).coerceAtMost(1f)
        t.geser(sesudah)
        if (sesudah >= 1f) t.ditarik = false
        return Offset(0f, -(sesudah - sebelum) * jarak() / skala())
    }

    override fun onPostScroll(consumed: Offset, available: Offset, source: NestedScrollSource): Offset {
        if (source != NestedScrollSource.UserInput || available.y <= 0f) return Offset.Zero
        if (!t.ditarik) {
            t.ditarik = true
            t.nilaiTarik = t.progres.value.coerceAtMost(1f)
        }
        t.geser((t.nilaiTarik - available.y * skala() / jarak()).coerceAtLeast(0f))
        return Offset(0f, available.y)
    }

    override suspend fun onPreFling(available: Velocity): Velocity {
        if (!t.ditarik) return Velocity.Zero
        t.ditarik = false
        val v = (-available.y * skala() / jarak()).coerceIn(-KecepatanMaks, KecepatanMaks)
        val proyeksi = t.nilaiTarik + v * ProyeksiDetik
        val keTutup = v < -UsapanMenentukan || (v <= UsapanMenentukan && proyeksi < AmbangTutup)
        if (keTutup) tutup(v) else t.kembali(v)
        return available
    }
}

@Composable
fun LembarDetail(transisi: TransisiDetail, tutup: (kecepatan: Float) -> Unit, isi: @Composable () -> Unit) {
    if (!transisi.tampil) return
    val kerapatan = LocalDensity.current
    val radiusKartu = with(kerapatan) { 24.dp.toPx() }
    val tepi = with(kerapatan) { 18.dp.toPx() }
    val tinggiCadangan = with(kerapatan) { 170.dp.toPx() }

    BoxWithConstraints(Modifier.fillMaxSize()) {
        val w = constraints.maxWidth.toFloat()
        val h = constraints.maxHeight.toFloat()
        // Dibuka dari notifikasi (tidak ada kartu): tumbuh dari kartu bayangan di bawah tengah layar.
        val asal = transisi.asal ?: Rect(tepi, h * 0.58f, w - tepi, h * 0.58f + tinggiCadangan)
        val skalaAwal = (asal.width / w).coerceIn(0.2f, 1f)
        fun skala(): Float = lerpF(skalaAwal, 1f, transisi.progres.value.coerceAtLeast(0f))

        val sambungan = remember(transisi, skalaAwal, h) {
            SambunganTarik(transisi, jarak = { h * 0.55f }, skala = ::skala, tutup = tutup)
        }

        // Latar gelap tipis di belakang lembar.
        Box(
            Modifier
                .fillMaxSize()
                .graphicsLayer { alpha = transisi.progres.value.coerceIn(0f, 1f) }
                .background(Color.Black.copy(alpha = 0.28f)),
        )

        Box(
            Modifier
                .fillMaxSize()
                .graphicsLayer {
                    val p = transisi.progres.value.coerceAtLeast(0f)
                    val s = lerpF(skalaAwal, 1f, p)
                    transformOrigin = TransformOrigin(0f, 0f)
                    scaleX = s
                    scaleY = s
                    translationX = lerpF(asal.left, 0f, p)
                    translationY = lerpF(asal.top, 0f, p)
                    // Di 10% terakhir saat menutup, lembar memudar dan kartu aslinya terlihat lagi.
                    alpha = (p / 0.1f).coerceIn(0f, 1f)
                    shape = PotongAtas(
                        tinggi = lerpF(asal.height / skalaAwal, h, p),
                        radius = lerpF(radiusKartu, 0f, p.coerceAtMost(1f)) / s,
                    )
                    clip = true
                }
                .drawBehind {
                    drawRect(lerp(Warna.Kartu, Warna.Latar, transisi.progres.value.coerceIn(0f, 1f)))
                }
                .nestedScroll(sambungan),
        ) {
            Box(
                Modifier
                    .fillMaxSize()
                    .graphicsLayer { alpha = ((transisi.progres.value - 0.12f) / 0.45f).coerceIn(0f, 1f) },
            ) { isi() }
        }
    }
}
