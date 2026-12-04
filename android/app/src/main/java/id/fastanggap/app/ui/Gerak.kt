package id.fastanggap.app.ui

import android.content.Context
import android.database.ContentObserver
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.AnimationSpec
import androidx.compose.runtime.Composable
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.State
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.MotionDurationScale
import androidx.compose.ui.graphics.Color
import kotlinx.coroutines.launch

/** Pilihan kecepatan animasi di tab Akun, dari paling lambat ke paling cepat. */
val PilihanKecepatan = listOf(0.5f, 0.75f, 1f, 1.5f, 2f)

/**
 * Pengaturan animasi untuk seluruh aplikasi.
 *
 * [skalaDurasi] dipasang ke recomposer jendela (lihat MainActivity), jadi setiap animasi Compose
 * membacanya tiap frame: animasi mati = semua langsung lompat ke akhir, kecepatan 2x = durasi separuh.
 * Setelan "Skala durasi animator" di Opsi Pengembang Android tetap ikut dihitung.
 */
object Gerak {
    private const val PREFS = "gerak"

    /** false: tidak ada yang beranimasi, semua langsung ke keadaan akhir. */
    var aktif by mutableStateOf(true)
        private set

    /** Pengali kecepatan. 1 = kecepatan normal Android. */
    var kecepatan by mutableFloatStateOf(1f)
        private set

    private var skalaSistem by mutableFloatStateOf(1f)
    private var pengamat: ContentObserver? = null

    val skalaDurasi: MotionDurationScale = object : MotionDurationScale {
        override val scaleFactor: Float
            get() = if (!aktif) 0f else skalaSistem / kecepatan.coerceAtLeast(0.1f)
    }

    /** Dipanggil sekali dari MainActivity: muat setelan tersimpan dan ikuti setelan animasi sistem. */
    fun mulai(konteks: Context) {
        val prefs = konteks.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        aktif = prefs.getBoolean("aktif", true)
        kecepatan = prefs.getFloat("kecepatan", 1f)
        if (pengamat != null) return
        val resolver = konteks.applicationContext.contentResolver
        fun baca() = Settings.Global.getFloat(resolver, Settings.Global.ANIMATOR_DURATION_SCALE, 1f)
        skalaSistem = baca()
        pengamat = object : ContentObserver(Handler(Looper.getMainLooper())) {
            override fun onChange(selfChange: Boolean) {
                skalaSistem = baca()
            }
        }.also {
            resolver.registerContentObserver(Settings.Global.getUriFor(Settings.Global.ANIMATOR_DURATION_SCALE), false, it)
        }
    }

    fun aturAktif(konteks: Context, nilai: Boolean) {
        aktif = nilai
        konteks.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putBoolean("aktif", nilai).apply()
    }

    fun aturKecepatan(konteks: Context, nilai: Float) {
        kecepatan = nilai
        konteks.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putFloat("kecepatan", nilai).apply()
    }
}

/** Label kecepatan: 1x, 1.5x, 0.75x. */
fun labelKecepatan(k: Float): String =
    (if (k % 1f == 0f) k.toInt().toString() else k.toString().trimEnd('0')) + "x"

/*
 * Versi ringan animate*AsState: tidak menjalankan apa pun sampai nilainya benar-benar berubah.
 * Kartu di daftar panjang jadi tidak membuat satu coroutine per animasi saat pertama tampil.
 */

@Composable
fun animasiFloat(target: Float, spec: AnimationSpec<Float>): State<Float> {
    val anim = remember { Animatable(target) }
    val lingkup = rememberCoroutineScope()
    val terakhir = remember { floatArrayOf(target) }
    SideEffect {
        if (terakhir[0] != target) {
            terakhir[0] = target
            lingkup.launch { anim.animateTo(target, spec) }
        }
    }
    return anim.asState()
}

@Composable
fun animasiWarna(target: Color, spec: AnimationSpec<Color>): State<Color> {
    val anim = remember { androidx.compose.animation.Animatable(target) }
    val lingkup = rememberCoroutineScope()
    val terakhir = remember { arrayOf(target) }
    SideEffect {
        if (terakhir[0] != target) {
            terakhir[0] = target
            lingkup.launch { anim.animateTo(target, spec) }
        }
    }
    return anim.asState()
}
