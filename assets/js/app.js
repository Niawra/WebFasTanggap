/*
 * app.js
 * Tampilan dan navigasi FasTanggap.
 */

const akar = document.querySelector("#konten");
const navigasi = document.querySelector("#navigasi");
const navigasiAksi = document.querySelector("#navigasiAksi");
const menuTombol = document.querySelector("#menuTombol");
const toastEl = document.querySelector("#toast");

let waktuToast = 0;

/* ---------- Bantuan kecil ------------------------------------------------ */

function esc(nilai) {
  return String(nilai == null ? "" : nilai)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function tanggal(iso, denganJam) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  const opsi = { day: "numeric", month: "short", year: "numeric" };
  if (denganJam) {
    opsi.hour = "2-digit";
    opsi.minute = "2-digit";
  }
  return d.toLocaleDateString("id-ID", opsi).replace(/\./g, ":");
}

function relatif(iso) {
  const selisih = Date.now() - new Date(iso).getTime();
  const menit = Math.round(selisih / 60000);
  if (menit < 1) return "baru saja";
  if (menit < 60) return `${menit} menit lalu`;
  const jam = Math.round(menit / 60);
  if (jam < 24) return `${jam} jam lalu`;
  const hari = Math.round(jam / 24);
  if (hari < 30) return `${hari} hari lalu`;
  return tanggal(iso);
}

function namaKategori(id) {
  const k = Store.kategori().find((item) => item.id === id);
  return k ? k.nama : "Kategori lain";
}

// Kategori di Supabase memakai id uuid, jadi ikon dipilih dari namanya.
function kunciIkon(id) {
  const k = Store.kategori().find((item) => item.id === id);
  const n = (k ? k.nama : String(id || "")).toLowerCase();
  if (/kipas/.test(n)) return "kipas";
  if (/lampu|listrik/.test(n)) return "lampu";
  if (/meja|kursi/.test(n)) return "meja";
  if (/proyektor|layar/.test(n)) return "proyektor";
  if (/komputer|pc|jaringan|wi-?fi/.test(n)) return "komputer";
  if (/pintu|jendela/.test(n)) return "pintu";
  if (/toilet|kran|air/.test(n)) return "toilet";
  if (/^ac\b|pendingin/.test(n) || n === "ac") return "ac";
  return IKON[n] ? n : "lain";
}

function sedangMemuat() {
  akar.innerHTML = `<section class="halaman"><div class="bungkus sempit" style="padding-top:80px"><div class="memuat" role="status" aria-label="Memuat"><span></span><span></span></div></div></section>`;
}

function statusPil(status) {
  const s = STATUS[status] || STATUS.menunggu;
  return `<span class="status" data-nada="${s.nada}">${esc(s.label)}</span>`;
}

function toast(pesan, jenis) {
  toastEl.textContent = pesan;
  toastEl.dataset.jenis = jenis || "info";
  toastEl.classList.add("tampil");
  clearTimeout(waktuToast);
  waktuToast = setTimeout(() => toastEl.classList.remove("tampil"), 4200);
}

/* ---------- Bilah atas --------------------------------------------------- */

function gambarAksi() {
  const sesi = Store.sesi();
  // Petugas tidak membuat laporan: tautan "Buat laporan" di navbar diganti "Tugas".
  const tautanUtama = document.querySelector('#navigasi a[data-rute="/lapor"], #navigasi a[data-rute="/petugas"]');
  if (tautanUtama) {
    const petugas = sesi && sesi.peran === "petugas";
    tautanUtama.href = petugas ? "#/petugas" : "#/lapor";
    tautanUtama.dataset.rute = petugas ? "/petugas" : "/lapor";
    tautanUtama.textContent = petugas ? "Tugas" : "Buat laporan";
  }
  if (!sesi) {
    navigasiAksi.innerHTML = `
      <a class="tombol tombol--garis tombol--kecil" href="#/daftar">Daftar</a>
      <a class="tombol tombol--utama tombol--kecil" href="#/masuk">Masuk</a>`;
    return;
  }
  const tujuan = sesi.peran === "petugas" ? "#/petugas/rekap" : "#/laporan";
  const label = sesi.peran === "petugas" ? "Ringkasan" : "Laporan saya";
  navigasiAksi.innerHTML = `
    <span class="navigasi__siapa" title="${esc(sesi.nama)}">${esc(sesi.nama)}</span>
    <a class="tombol tombol--garis tombol--kecil" href="${tujuan}">${label}</a>
    <button class="tombol tombol--teks tombol--kecil" type="button" id="keluarTombol">Keluar</button>`;
  document.querySelector("#keluarTombol").addEventListener("click", async () => {
    await Store.keluar();
    gambarAksi();
    toast("Kamu sudah keluar.");
    location.hash = "#/";
  });
}

function tandaiRute(rute) {
  document.querySelectorAll(".navigasi > a[data-rute]").forEach((a) => {
    if (a.dataset.rute === rute) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  geserPil();
}

/* Pil navigasi: meluncur ke link yang disorot, kembali ke halaman aktif. */
const pilNav = navigasi.querySelector(".navigasi__pil");
function geserPil(sasaran) {
  if (!pilNav) return;
  const aktif = navigasi.querySelector('.navigasi > a[aria-current="page"]');
  const tujuan = sasaran || aktif;
  if (!tujuan || matchMedia("(max-width: 820px)").matches) {
    pilNav.style.opacity = "0";
    return;
  }
  pilNav.classList.toggle("lain", tujuan !== aktif);
  pilNav.style.width = `${tujuan.offsetWidth}px`;
  pilNav.style.transform = `translateX(${tujuan.offsetLeft}px)`;
  pilNav.style.opacity = "1";
}
navigasi.addEventListener("pointerover", (e) => {
  const a = e.target.closest(".navigasi > a");
  if (a) geserPil(a);
});
navigasi.addEventListener("pointerleave", () => geserPil());
navigasi.addEventListener("focusin", (e) => {
  if (e.target.matches(".navigasi > a")) geserPil(e.target);
});
navigasi.addEventListener("focusout", () => geserPil());
addEventListener("resize", () => geserPil());
if (document.fonts) document.fonts.ready.then(() => geserPil());

function tutupMenu() {
  navigasi.classList.remove("terbuka");
  menuTombol.setAttribute("aria-expanded", "false");
  menuTombol.setAttribute("aria-label", "Buka menu");
}

menuTombol.addEventListener("click", () => {
  const terbuka = navigasi.classList.toggle("terbuka");
  menuTombol.setAttribute("aria-expanded", String(terbuka));
  menuTombol.setAttribute("aria-label", terbuka ? "Tutup menu" : "Buka menu");
});

navigasi.addEventListener("click", (e) => {
  if (e.target.closest("a")) tutupMenu();
});

/* ---------- Ikon garis sederhana --------------------------------------- */

const IKON = {
  ac: '<rect x="3" y="5" width="18" height="8" rx="2"/><path d="M6 10h12M7 17v2M12 17v3M17 17v2"/>',
  kipas: '<circle cx="12" cy="10" r="1.6"/><path d="M12 8.4c-.3-3.6 3.6-4.6 3.8-2.2.2 2-2 3.1-3.8 3.8M13.4 11c3.3 1.6 2.3 5.4.1 4.3-1.8-.9-1.6-3.4-1.5-5.3M10.6 10.7c-3.3 1.5-5.6-1.7-3.4-3 1.8-1 3.5.9 4.8 2.3M12 12v8M8 20h8"/>',
  lampu: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3z"/>',
  meja: '<path d="M3 9h18M5 9v11M19 9v11M3 14h18M8 9V5h8v4"/>',
  proyektor: '<rect x="2" y="8" width="20" height="9" rx="2"/><circle cx="16" cy="12.5" r="2.5"/><path d="M6 12h4M5 20h2M17 20h2"/>',
  komputer: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
  pintu: '<path d="M6 21V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17M3 21h18"/><circle cx="14.5" cy="12" r="1"/>',
  toilet: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/><path d="M9.5 14.5a2.5 2.5 0 0 0 2.5 2.5"/>',
  lain: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z"/>',
  tulis: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M12 12v6M9 15h6"/>',
  cari: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  daftar: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6h.01M4 12h.01M4 18h.01"/>',
  perisai: '<path d="M12 3 4 6v6c0 5 3.4 8.4 8 9 4.6-.6 8-4 8-9V6z"/><path d="m9 12 2 2 4-4"/>',
};

function ikon(nama, kelas) {
  return `<svg class="${kelas || "ikon"}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IKON[nama] || IKON.lain}</svg>`;
}

/* ---------- Halaman: beranda -------------------------------------------- */

const FAQ = [
  ["Siapa saja yang bisa membuat laporan?", "Semua siswa yang punya akun FasTanggap. Kalau belum punya, kamu bisa mendaftar sendiri lewat halaman Daftar cukup dengan NIS."],
  ["Apakah foto wajib dilampirkan?", "Tidak. Foto membantu petugas memahami kerusakan lebih cepat, tetapi laporan tetap bisa dikirim tanpa foto. Foto otomatis diperkecil sebelum disimpan."],
  ["Bagaimana cara mengetahui laporanku sudah ditangani?", "Setiap laporan mendapat nomor seperti FT-2611-001. Masukkan nomor itu di halaman Lacak laporan, atau buka menu Laporan saya setelah masuk."],
  ["Kenapa laporanku ditolak?", "Petugas menolak laporan yang tidak sesuai dengan kondisi di lokasi atau sudah tercatat di laporan lain. Alasan penolakan selalu tertulis di riwayat laporan."],
  ["Berapa lama laporan diproses?", "Tergantung prioritas dan jenis kerusakan. Prioritas ditetapkan petugas setelah memeriksa laporan, dan setiap perubahan status tercatat lengkap dengan waktunya."],
];

const BAB_CERITA = [
  {
    pendek: "Rusak",
    judul: "Ada yang rusak di kelas.",
    isi: "Kaki meja patah, kursi terguling, lampu mati, AC menetes. Biasanya cuma jadi keluhan di grup kelas, lalu dilupakan.",
    status: "menunggu",
    catatan: "Belum ada yang melaporkan.",
  },
  {
    pendek: "Dilaporkan",
    judul: "Kamu kirim laporan.",
    isi: "Pilih kategori dan lokasi, tulis singkat, lampirkan foto. Laporan langsung dapat nomor dan masuk ke meja petugas.",
    status: "menunggu",
    catatan: "Laporan dikirim dan menunggu pemeriksaan petugas.",
  },
  {
    pendek: "Diperiksa",
    judul: "Petugas memeriksa.",
    isi: "Petugas sarana mencocokkan laporan dengan kondisi di lokasi, lalu menandai kerusakan dan menetapkan prioritas.",
    status: "menunggu",
    catatan: "Laporan sesuai kondisi. Prioritas: tinggi.",
  },
  {
    pendek: "Diproses",
    judul: "Teknisi memperbaiki.",
    isi: "Satu per satu dibetulkan: kaki meja dipasang lagi, kursi ditegakkan, lampu diganti, saluran AC dibersihkan.",
    status: "diproses",
    catatan: "Teknisi sedang memperbaiki di lokasi.",
  },
  {
    pendek: "Selesai",
    judul: "Kelas siap dipakai lagi.",
    isi: "Laporan ditutup, dan riwayat serta catatan petugas tetap tersimpan. Lihat yang rusak? Laporkan, jangan cuma diceritakan.",
    status: "selesai",
    catatan: "Semua perbaikan selesai dan sudah diuji.",
  },
];

// Hitung kemajuan gulir di dalam bagian cerita (0 sampai jumlah bab - 1).
function progresCerita() {
  const bagian = document.querySelector("#cerita");
  if (!bagian) return 0;
  const r = bagian.getBoundingClientRect();
  // Dengan tirai aktif, 100svh terakhir dipakai kapsul untuk naik menutupi adegan.
  const kapsul = document.querySelector("#kapsul");
  const tutup = kapsul ? Math.max(0, -parseFloat(getComputedStyle(kapsul).marginTop) || 0) : 0;
  const jarak = bagian.offsetHeight - innerHeight - tutup;
  const t = Math.min(1, Math.max(0, -r.top / Math.max(1, jarak)));
  return t * (BAB_CERITA.length - 1);
}
window.progresCerita = progresCerita;

let pendengarCerita = null;

function pasangCerita() {
  const panggung = document.querySelector("#ceritaPanggung");
  if (!panggung) return;
  const bab = [...panggung.querySelectorAll(".cerita__bab")];
  const titik = [...panggung.querySelectorAll("[data-ke-bab]")];
  const status = panggung.querySelector("#ceritaStatus");
  const catatan = panggung.querySelector("#ceritaCatatan");
  const jejak = panggung.querySelector("#ceritaJejak");
  const progres = panggung.querySelector("#ceritaProgres");
  let aktif = -1;

  const perbarui = () => {
    if (!panggung.isConnected) {
      removeEventListener("scroll", pendengarCerita);
      return;
    }
    const p = progresCerita();
    panggung.style.setProperty("--prog", (p / (BAB_CERITA.length - 1)).toFixed(4));
    progres.style.transform = `scaleX(${p / (BAB_CERITA.length - 1)})`;
    jejak.style.transform = `scaleX(${Math.min(1, p / (BAB_CERITA.length - 1))})`;
    // Awal halaman: hanya judul FasTanggap di atas adegan 3D; teks cerita muncul setelah mulai digulir.
    panggung.classList.toggle("cerita--awal", p < 0.3);
    const i = Math.min(BAB_CERITA.length - 1, Math.round(p));
    if (i === aktif) return;
    aktif = i;
    panggung.dataset.bab = i;
    bab.forEach((el, j) => {
      el.classList.toggle("aktif", j === i);
      el.classList.toggle("lewat", j < i);
      if (j === i) el.removeAttribute("aria-hidden");
      else el.setAttribute("aria-hidden", "true");
    });
    titik.forEach((el, j) => {
      el.classList.toggle("aktif", j === i);
      el.classList.toggle("lewat", j < i);
    });
    status.innerHTML = i === 0 ? `<span class="status" data-nada="kosong">Belum dilaporkan</span>` : statusPil(BAB_CERITA[i].status);
    catatan.textContent = BAB_CERITA[i].catatan;
    catatan.classList.remove("ganti");
    void catatan.offsetWidth;
    catatan.classList.add("ganti");
  };

  if (pendengarCerita) removeEventListener("scroll", pendengarCerita);
  pendengarCerita = () => requestAnimationFrame(perbarui);
  addEventListener("scroll", pendengarCerita, { passive: true });
  perbarui();

  titik.forEach((el) =>
    el.addEventListener("click", () => {
      const bagian = document.querySelector("#cerita");
      const kapsul = document.querySelector("#kapsul");
      const tutup = kapsul ? Math.max(0, -parseFloat(getComputedStyle(kapsul).marginTop) || 0) : 0;
      const jarak = bagian.offsetHeight - innerHeight - tutup;
      const tujuan = bagian.offsetTop + (jarak * Number(el.dataset.keBab)) / (BAB_CERITA.length - 1);
      window.gulirKe(tujuan + 2);
    })
  );
}

/* Tirai + kapsul: hero diam di tempat, kapsul naik menutupinya. Bentuk merah
   lalu pindah dari kanan ke tengah, membesar (zoom in), menyedot gelembung
   keluhan, berubah jadi formulir yang terisi sendiri, terkirim, dan akhirnya
   mengecil (zoom out) menjadi tiket yang masuk ke meja petugas. */
let pendengarKapsul = null;

function pasangKapsul() {
  const bagian = document.querySelector("#kapsul");
  if (!bagian) return;
  // Yang ditutupi kapsul: panggung adegan 3D di atasnya.
  const pembuka = document.querySelector("#ceritaPanggung");
  const panggung = bagian.querySelector("#kapsulPanggung");
  const bentuk = bagian.querySelector("#kapsulBentuk");
  const isi = bagian.querySelector("#kapsulIsi");
  const teks = bagian.querySelector(".kapsul__teks");
  const kartu = bagian.querySelector(".kapsul__kartu");
  const gelembung = [...bagian.querySelectorAll(".kapsul__gel")];
  const el = {
    kat: bagian.querySelector("#kapKat"),
    lok: bagian.querySelector("#kapLok"),
    ket: bagian.querySelector("#kapKet"),
    foto: bagian.querySelector("#kapFoto"),
    kirim: bagian.querySelector("#kapKirim"),
    tiket: bagian.querySelector("#kapTiket"),
  };
  const hemat = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const TEKS = { kat: "AC dan pendingin", lok: "Ruang kelas XI PPLG 4", ket: "AC menetes dan tidak dingin sejak Senin." };
  const jepit = (n) => Math.min(1, Math.max(0, n));
  const antara = (p, a, b) => jepit((p - a) / (b - a));
  const lerp = (a, b, t) => a + (b - a) * t;
  const keluar = (t) => 1 - Math.pow(1 - t, 3);
  const halus = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const ketik = (node, teks, t) => {
    node.textContent = teks.slice(0, Math.round(teks.length * jepit(t)));
  };

  // Diukur ulang saat ukuran layar berubah, bukan tiap frame.
  let tiraiAktif = false;
  let vektor = [];
  const ukur = () => {
    tiraiAktif = !!pembuka && parseFloat(getComputedStyle(bagian).marginTop) < 0;
    if (pembuka && !tiraiAktif) {
      pembuka.style.transform = "";
      pembuka.style.opacity = "";
    }
    const cx = panggung.clientWidth / 2;
    const cy = panggung.clientHeight / 2;
    vektor = gelembung.map((g) => [cx - (g.offsetLeft + g.offsetWidth / 2), cy - (g.offsetTop + g.offsetHeight / 2)]);
  };

  const perbarui = () => {
    if (!bagian.isConnected) {
      removeEventListener("scroll", pendengarKapsul);
      removeEventListener("resize", pendengarKapsul);
      return;
    }
    const W = panggung.clientWidth;
    const H = panggung.clientHeight;
    const kecil = W < 720;
    const atas = bagian.getBoundingClientRect().top;
    const stik = parseFloat(getComputedStyle(panggung).top) || 0;
    // Di layar lebar slide aplikasi menutupi 100svh terakhir; animasi kapsul selesai sebelum itu.
    const apl = document.querySelector("#aplikasi");
    const tutupApl = apl ? Math.max(0, -parseFloat(getComputedStyle(apl).marginTop) || 0) : 0;
    const jarak = Math.max(1, bagian.offsetHeight - panggung.offsetHeight - tutupApl);
    const p = hemat ? 1 : jepit((stik - atas) / jarak);

    // 0. Tirai: hero naik sedikit dan meredup selama tertutup. Tanpa scale,
    //    supaya blok merah tetap mentok ke tepi layar.
    if (tiraiAktif && !hemat) {
      const tutup = jepit(1 - (atas - stik) / Math.max(1, innerHeight - stik));
      pembuka.style.transform = `translateY(${-60 * tutup}px)`;
      pembuka.style.opacity = (1 - 0.6 * tutup).toFixed(3);
    }

    const m = halus(antara(p, 0, 0.34)); // pindah ke tengah + membesar
    const q = antara(p, 0.02, 0.28); // gelembung tersedot
    const c = antara(p, 0.3, 0.42); // isi muncul
    const f = antara(p, 0.42, 0.76); // isian terketik
    const s = antara(p, 0.8, 0.85); // terkirim
    const z = keluar(antara(p, 0.86, 0.97)); // zoom out jadi tiket

    // 1. Bentuk: dari kapsul di tengah menjadi panel lebar.
    const w0 = kecil ? 150 : 210;
    const h0 = Math.min(H * 0.62, 460);
    const w1 = Math.min(1080, W - (kecil ? 24 : 48));
    const h1 = Math.min(H - (kecil ? 16 : 40), kecil ? 560 : 640);
    const w = lerp(w0, w1, m);
    const h = lerp(h0, h1, m);
    const rad = Math.max(28, lerp(Math.min(w, h) / 2, 28, m));
    // Kapsul berdiri tegak di tengah sejak awal, lalu membesar dari situ.
    const x = 0;
    const rot = 0;
    bentuk.style.width = `${w}px`;
    bentuk.style.height = `${h}px`;
    bentuk.style.borderRadius = `${rad}px`;
    bentuk.style.transform = `translateX(${x}px) rotate(${rot}deg) scale(${1 - 0.05 * z})`;
    panggung.style.setProperty("--g", m.toFixed(3));

    // 2. Gelembung keluhan tersedot masuk ke kapsul.
    const qq = q * q;
    gelembung.forEach((g, i) => {
      const [dx, dy] = vektor[i] || [0, 0];
      g.style.translate = `${dx * qq + x * qq}px ${dy * qq}px`;
      g.style.scale = `${1 - 0.85 * qq}`;
      g.style.opacity = `${1 - antara(q, 0.65, 1)}`;
    });

    // 3. Isi formulir: muncul, lalu terketik mengikuti gulir.
    isi.style.width = `${w1}px`;
    isi.style.opacity = c;
    isi.style.visibility = c > 0 ? "visible" : "hidden";
    isi.style.pointerEvents = c > 0.8 ? "auto" : "none";
    isi.style.transform = `translate(-50%, -50%) scale(${0.9 + 0.1 * c})`;
    teks.style.transform = `translateY(${(1 - c) * 40 - z * 16}px)`;

    el.kat.style.opacity = jepit(f / 0.12);
    ketik(el.kat, TEKS.kat, 1);
    ketik(el.lok, TEKS.lok, (f - 0.12) / 0.25);
    ketik(el.ket, TEKS.ket, (f - 0.4) / 0.4);
    el.foto.style.opacity = f > 0.85 ? 1 : 0;
    el.foto.style.transform = f > 0.85 ? "none" : "translateY(6px)";
    el.kirim.classList.toggle("tekan", f >= 1 && s < 0.5);
    el.kirim.classList.toggle("terkirim", s >= 0.5);

    // 4. Zoom out: kartu mengecil dan miring, tiket muncul di sudutnya.
    kartu.style.transform = `translate(${z * (kecil ? 0 : -24)}px, ${z * -10}px) scale(${1 - 0.12 * z}) rotate(${-3 * z}deg)`;
    kartu.style.opacity = `${1 - 0.35 * z}`;
    el.tiket.style.opacity = z;
    el.tiket.style.transform = `translate(${(1 - z) * 30}px, ${(1 - z) * 30}px) scale(${0.4 + 0.6 * z}) rotate(${8 - 11 * z}deg)`;
  };

  if (pendengarKapsul) {
    removeEventListener("scroll", pendengarKapsul);
    removeEventListener("resize", pendengarKapsul);
  }
  let antre = false;
  pendengarKapsul = (e) => {
    if (e && e.type === "resize") ukur();
    if (antre) return;
    antre = true;
    requestAnimationFrame(() => {
      antre = false;
      perbarui();
    });
  };
  addEventListener("scroll", pendengarKapsul, { passive: true });
  addEventListener("resize", pendengarKapsul);
  ukur();
  perbarui();
}

const LANGKAH = [
  { judul: "Kirim laporan", isi: "Pilih kategori, tulis lokasi dan keterangan, lampirkan foto bila ada. Nomor laporan langsung keluar.", status: "menunggu", catatan: "Laporan dikirim dan menunggu pemeriksaan petugas." },
  { judul: "Diverifikasi petugas", isi: "Petugas sarana mencocokkan laporan dengan kondisi di lokasi, lalu menetapkan prioritas.", status: "menunggu", catatan: "Laporan diperiksa. Prioritas: tinggi." },
  { judul: "Diproses teknisi", isi: "Teknisi dijadwalkan ke lokasi. Laporan yang tidak sesuai ditolak beserta alasannya.", status: "diproses", catatan: "Teknisi dijadwalkan Kamis pagi." },
  { judul: "Selesai & tercatat", isi: "Laporan ditutup. Riwayat dan catatan petugas tetap bisa kamu baca kapan saja.", status: "selesai", catatan: "Freon diisi ulang, AC diuji kembali." },
];

const KELUHAN = ["AC kelas tidak dingin?", "Lampu lab mati?", "Kran toilet bocor?", "Proyektor redup?", "Kaki meja patah?", "Wi-Fi lab putus?"];

const CONTOH_PAPAN = [
  { kode: "FT-2611-012", judul: "AC ruang kelas tidak dingin", lokasi: "Ruang kelas XI PPLG 4", kategoriId: "ac", status: "diproses" },
  { kode: "FT-2611-011", judul: "Lampu lorong lantai 2 berkedip", lokasi: "Lorong lantai 2", kategoriId: "lampu", status: "menunggu" },
  { kode: "FT-2611-010", judul: "Kran wastafel bocor terus", lokasi: "Toilet lantai 2", kategoriId: "toilet", status: "selesai" },
  { kode: "FT-2611-009", judul: "PC nomor 14 tidak menyala", lokasi: "Lab Komputer 1", kategoriId: "komputer", status: "diproses" },
  { kode: "FT-2611-008", judul: "Engsel pintu perpustakaan lepas", lokasi: "Perpustakaan", kategoriId: "pintu", status: "selesai" },
];

let pemutarBeranda = [];

function hentikanPemutar() {
  pemutarBeranda.forEach((id) => clearInterval(id));
  pemutarBeranda = [];
}

function barisPapan(l) {
  return `
    <li class="papan-langsung__baris">
      <span class="papan-langsung__ikon">${ikon(CONTOH_PAPAN.includes(l) ? l.kategoriId : kunciIkon(l.kategoriId))}</span>
      <span class="papan-langsung__teks">
        <b>${esc(l.judul)}</b>
        <small>${esc(l.kode)} · ${esc(l.lokasi)}</small>
      </span>
      ${statusPil(l.status)}
    </li>`;
}

function halamanBeranda(parameter) {
  hentikanPemutar();
  const hemat = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const { r, jumlahPer, terbaru: semuaTerbaru } = Store.beranda();
  const sesi = Store.sesi();
  const kategori = Store.kategori();
  const terbaru = semuaTerbaru.slice(0, 5);
  const papan = semuaTerbaru.length >= 3 ? semuaTerbaru : CONTOH_PAPAN;
  const papanContoh = semuaTerbaru.length < 3;
  const persen = (n) => (r.total ? (n / r.total) * 100 : 0);
  const akun = sesi ? (sesi.peran === "petugas" ? "#/petugas" : "#/laporan") : "#/daftar";

  akar.innerHTML = `
    <div class="tirai" id="tirai">
    <section class="cerita" id="cerita" aria-label="Perjalanan satu laporan">
      <div class="cerita__panggung" id="ceritaPanggung" data-bab="0">
        <canvas class="cerita__kanvas" id="ceritaKanvas" aria-hidden="true"></canvas>
        <div class="cerita__cadangan" aria-hidden="true"></div>
        <div class="cerita__merek">
          <h1>Fas<span>Tanggap</span></h1>
        </div>
        <div class="bungkus cerita__lapis">
          <p class="cerita__label"><span class="simpul"></span>Perjalanan satu laporan</p>
          <div class="cerita__teks">
            ${BAB_CERITA.map(
              (b, i) => `
              <article class="cerita__bab" data-bab="${i}" ${i ? 'aria-hidden="true"' : ""}>
                <span class="cerita__no">${String(i + 1).padStart(2, "0")} / ${String(BAB_CERITA.length).padStart(2, "0")}</span>
                <h2>${b.judul}</h2>
                <p>${b.isi}</p>
              </article>`
            ).join("")}
          </div>
          <aside class="cerita__tiket" aria-live="polite">
            <header>
              <span class="cerita__kode">FT-2611-012</span>
              <span id="ceritaStatus">${statusPil("menunggu")}</span>
            </header>
            <b>Meja &amp; kursi kelas rusak, lampu mati</b>
            <small>Meja dan kursi · Ruang kelas XI PPLG 4</small>
            <div class="cerita__jejak"><i id="ceritaJejak"></i></div>
            <p id="ceritaCatatan">Belum ada yang melaporkan.</p>
            <span class="cerita__cap" aria-hidden="true">SELESAI</span>
          </aside>
          <nav class="cerita__rel" aria-label="Lompat ke tahap">
            ${BAB_CERITA.map((b, i) => `<button type="button" data-ke-bab="${i}" aria-label="Tahap ${i + 1}: ${b.judul}"><span>${b.pendek}</span></button>`).join("")}
          </nav>
          <a class="tombol tombol--utama cerita__ajak" href="#/lapor">Laporkan kerusakan di sekolahmu</a>
        </div>
        <div class="cerita__progres" aria-hidden="true"><i id="ceritaProgres"></i></div>
      </div>
    </section>

    <section class="kapsul" id="kapsul" aria-label="Cara mengirim laporan">
      <div class="kapsul__panggung" id="kapsulPanggung">
        <p class="kapsul__judul"><span class="simpul"></span>Lapor itu singkat. Gulir dan lihat.</p>
        <div class="kapsul__gelembung" aria-hidden="true">
          ${KELUHAN.map((k, i) => `<span class="kapsul__gel" style="--i:${i}">${esc(k)}</span>`).join("")}
        </div>
        <div class="kapsul__bentuk" id="kapsulBentuk">
          <span class="kapsul__tambah" aria-hidden="true">${ikon("tulis")}</span>
          <div class="kapsul__isi" id="kapsulIsi">
            <div class="kapsul__teks">
              <h2>Isi tiga kolom. Selesai.</h2>
              <p>Pilih kategori, tulis lokasi dan keterangan singkat. Nomor laporan langsung keluar dan masuk ke meja petugas.</p>
              <a class="tombol tombol--putih tombol--besar" href="#/lapor">Buat laporan ${ikon("tulis")}</a>
            </div>
            <div class="kapsul__kartu" aria-hidden="true">
              <div class="kapsul__medan">
                <small>Kategori</small>
                <span class="kapsul__chip" id="kapKat"></span>
              </div>
              <div class="kapsul__medan">
                <small>Lokasi</small>
                <span class="kapsul__isian"><span id="kapLok"></span><i class="kursor"></i></span>
              </div>
              <div class="kapsul__medan">
                <small>Keterangan</small>
                <span class="kapsul__isian kapsul__isian--tinggi"><span id="kapKet"></span></span>
              </div>
              <div class="kapsul__medan">
                <small>Foto</small>
                <span class="kapsul__foto" id="kapFoto"><i class="simpul"></i>kerusakan-ac.jpg</span>
              </div>
              <button type="button" class="kapsul__kirim" id="kapKirim" tabindex="-1">
                <span class="kapsul__kirim-a">Kirim laporan</span>
                <span class="kapsul__kirim-b">Terkirim &middot; FT-2611-013</span>
              </button>
              <div class="kapsul__tiket" id="kapTiket">
                <span class="kapsul__tiket-kode">FT-2611-013</span>
                <b>Masuk ke meja petugas</b>
                ${statusPil("menunggu")}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
    ${window.htmlAplikasi ? window.htmlAplikasi() : ""}
    </div>

    <section class="angka-pita" aria-label="Ringkasan laporan">
      <div class="bungkus">
        <div class="angka-pita__grid">
          ${[
            ["Laporan masuk", r.total, ""],
            ["Menunggu", r.menunggu, "tunggu"],
            ["Diproses", r.diproses, "proses"],
            ["Selesai", r.selesai, "selesai"],
          ]
            .map(
              ([label, n, nada], i) => `
            <div class="angka-pita__sel" data-nada="${nada}" data-muncul style="--tunda:${i * 0.08}s">
              <b data-hitung="${n}">0</b><span>${label}</span>
            </div>`
            )
            .join("")}
        </div>
        <div class="sebaran" data-muncul aria-hidden="true">
          ${r.total
            ? [
                ["tunggu", r.menunggu],
                ["proses", r.diproses],
                ["selesai", r.selesai],
                ["tolak", r.ditolak],
              ]
                .filter(([, n]) => n)
                .map(([nada, n], i) => `<i data-nada="${nada}" style="flex:${n};--tunda:${0.2 + i * 0.12}s"></i>`)
                .join("")
            : `<i data-nada="kosong" style="flex:1"></i>`}
        </div>
      </div>
    </section>

    <section class="bagian">
      <div class="bungkus">
        <div class="judul-bagian2" data-muncul>
          <h2>Apa yang rusak?</h2>
          <p>Pilih kategori, formulir laporan langsung terisi.</p>
        </div>
        <div class="kategori-grid">
          ${kategori
            .map(
              (k, i) => `
            <a class="kategori-kartu" href="#/lapor?kategori=${encodeURIComponent(k.id)}" data-muncul style="--tunda:${(i % 3) * 0.07 + Math.floor(i / 3) * 0.05}s">
              <span class="kategori-kartu__ikon">${ikon(kunciIkon(k.id), "ikon ikon--gambar")}</span>
              <span class="kategori-kartu__teks">
                <b>${esc(k.nama)}</b>
                <small>${esc(k.contoh)}</small>
              </span>
              <span class="kategori-kartu__jumlah">${jumlahPer[k.id] || 0}<small> laporan</small></span>
              <span class="kategori-kartu__panah" aria-hidden="true">&rarr;</span>
            </a>`
            )
            .join("")}
        </div>
      </div>
    </section>


    <section class="bagian bagian--hangat bagian--rapat">
      <div class="bungkus">
        <details class="figur-lipat">
          <summary>Lihat alurnya sebagai figur isometrik</summary>
          <div class="alur-figur">
            <iframe
              src="figure/triage.html"
              title="Figur isometrik: kartu laporan bergerak melewati pos pemeriksaan, penentu prioritas, dan cap selesai."
              loading="lazy"
              scrolling="no"
            ></iframe>
          </div>
        </details>
      </div>
    </section>

    <section class="bagian">
      <div class="bungkus">
        <div class="judul-bagian2 judul-bagian2--baris" data-muncul>
          <div>
            <h2>Laporan terbaru</h2>
            <p>Kerusakan yang baru dilaporkan dan posisinya sekarang.</p>
          </div>
          <a class="tautan-panah" href="#/lacak">Lacak laporan lain <span aria-hidden="true">&rarr;</span></a>
        </div>
        ${
          terbaru.length
            ? `<div class="daftar-terbaru">${terbaru.map((l) => kartuHasilLacak(l)).join("")}</div>`
            : `<div class="kosong" data-muncul>
                <h3>Belum ada laporan</h3>
                <p>Laporan yang dikirim siswa akan tampil di sini.</p>
                <a class="tombol tombol--utama" href="#/lapor">Kirim laporan pertama</a>
              </div>`
        }
      </div>
    </section>

    <section class="bagian bagian--hangat" id="faq">
      <div class="bungkus faq">
        <div class="judul-bagian2" data-muncul>
          <h2>Pertanyaan yang sering diajukan</h2>
          <p>Belum menemukan jawabannya? Temui petugas sarana dan prasarana di sekolah.</p>
        </div>
        <div class="faq__daftar">
          ${FAQ.map(
            ([t, j], i) => `
            <details class="faq__item" data-muncul style="--tunda:${i * 0.05}s" ${i === 0 ? "open" : ""}>
              <summary>${t}</summary>
              <p>${j}</p>
            </details>`
          ).join("")}
        </div>
      </div>
    </section>

    <section class="ajakan-merah">
      <div class="bungkus ajakan-merah__isi" data-muncul>
        <h2>Lihat yang rusak hari ini?<br />Butuh dua menit untuk melaporkannya.</h2>
        <a class="tombol tombol--putih tombol--besar" href="#/lapor">Buat laporan ${ikon("tulis")}</a>
      </div>
    </section>`;

  /* --- Lacak cepat --- */
  document.querySelector("#lacakCepat")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const input = document.querySelector("#kodeCepat");
    const kode = input.value.trim();
    const galat = document.querySelector("#galatCepat");
    const hasil = document.querySelector("#hasilCepat");
    if (!kode) {
      galat.textContent = "Isi nomor laporan dulu.";
      galat.classList.add("tampil");
      input.setAttribute("aria-invalid", "true");
      input.focus();
      hasil.innerHTML = "";
      return;
    }
    galat.classList.remove("tampil");
    input.removeAttribute("aria-invalid");
    hasil.innerHTML = `<div class="memuat" role="status" aria-label="Mencari laporan"><span></span><span></span></div>`;
    const laporan = await Store.cariKodeJauh(kode);
    hasil.innerHTML = laporan
      ? kartuHasilLacak(laporan)
      : `<div class="galat-kotak">Nomor <strong>${esc(kode.toUpperCase())}</strong> tidak ditemukan.</div>`;
  });

  /* --- Jam papan --- */
  const jam = document.querySelector("#jamPapan");
  if (jam) {
    const tulisJam = () => {
      if (!jam.isConnected) return hentikanPemutar();
      jam.textContent = new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
    };
    tulisJam();
    pemutarBeranda.push(setInterval(tulisJam, 15000));
  }

  if (!hemat && document.querySelector("#ketik")) {
    /* --- Judul mengetik: keluhan bergantian --- */
    const ketik = document.querySelector("#ketik");
    let iKeluhan = 0;
    let huruf = KELUHAN[0].length;
    let mundur = false;
    let jeda = 22;
    pemutarBeranda.push(
      setInterval(() => {
        if (!ketik.isConnected) return hentikanPemutar();
        if (jeda > 0) return jeda--;
        const kata = KELUHAN[iKeluhan];
        if (mundur) {
          huruf--;
          if (huruf <= 0) {
            mundur = false;
            iKeluhan = (iKeluhan + 1) % KELUHAN.length;
          }
        } else {
          huruf++;
          if (huruf >= KELUHAN[iKeluhan].length) {
            mundur = true;
            jeda = 26;
          }
        }
        ketik.textContent = (mundur ? kata : KELUHAN[iKeluhan]).slice(0, huruf) || " ";
      }, 70)
    );

    /* --- Papan laporan: baris baru masuk dari atas --- */
    if (papan.length > 4) {
      const daftar = document.querySelector("#papanDaftar");
      let berikut = 4;
      pemutarBeranda.push(
        setInterval(() => {
          if (!daftar.isConnected) return hentikanPemutar();
          const tmp = document.createElement("ul");
          tmp.innerHTML = barisPapan(papan[berikut % papan.length]);
          const baru = tmp.firstElementChild;
          baru.classList.add("baru");
          daftar.prepend(baru);
          const akhir = daftar.lastElementChild;
          akhir.classList.add("keluar");
          setTimeout(() => akhir.remove(), 500);
          berikut++;
        }, 3200)
      );
    }
  }

  /* --- Cerita perbaikan: bab mengikuti posisi gulir --- */
  pasangCerita();
  pasangKapsul();
  if (window.pasangAplikasi) window.pasangAplikasi();

  if (parameter && parameter.get("ke") === "faq") {
    setTimeout(() => window.gulirKe(document.querySelector("#faq")), 60);
  }
}

/* ---------- Halaman: daftar akun siswa ---------------------------------- */

// Tombol "Lihat" / "Sembunyikan" kata sandi di halaman masuk & daftar.
function pasangLihatSandi() {
  akar.querySelectorAll("[data-lihat]").forEach((tombol) => {
    tombol.addEventListener("click", () => {
      const input = document.getElementById(tombol.dataset.lihat);
      const tampil = input.type === "password";
      input.type = tampil ? "text" : "password";
      tombol.textContent = tampil ? "Sembunyikan" : "Lihat";
      tombol.setAttribute("aria-label", tampil ? "Sembunyikan kata sandi" : "Tampilkan kata sandi");
    });
  });
}

// Tombol "Continue with student.smktelkom-pwt.sch.id": kirim link masuk ke email sekolah (tanpa kata sandi).
const TEKS_TOMBOL_SEKOLAH = "Continue with student.smktelkom-pwt.sch.id";
function tombolSekolah() {
  return `
    <button class="tombol-sekolah" type="button" data-link-masuk>
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
        <rect x="2.5" y="4.5" width="19" height="15" rx="3" fill="#fce9e7" stroke="#dd3333" stroke-width="1.6"/>
        <path d="m4 7 8 6 8-6" fill="none" stroke="#dd3333" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
      <span>${TEKS_TOMBOL_SEKOLAH}</span>
    </button>
    <p class="tombol-sekolah__bantuan">Isi email sekolahmu di bawah, lalu klik tombol ini. Kami kirim link masuk, tanpa kata sandi. Akun baru langsung dibuat.</p>
    <div class="pemisah-atau"><span>atau pakai email &amp; kata sandi</span></div>`;
}

function pasangTombolSekolah({ email, nama, kotak }) {
  const tombol = document.querySelector("[data-link-masuk]");
  if (!tombol) return;
  tombol.addEventListener("click", async () => {
    const elEmail = document.querySelector(email);
    const elKotak = document.querySelector(kotak);
    const tampilkan = (teks, sukses) => {
      elKotak.textContent = teks;
      elKotak.classList.toggle("kotak-sukses", Boolean(sukses));
      elKotak.hidden = false;
    };
    if (/^[0-9]+$/.test(elEmail.value.trim())) elEmail.value = elEmail.value.trim() + "@student.smktelkom-pwt.sch.id";
    if (!Store.emailSiswaValid(elEmail.value)) {
      elEmail.setAttribute("aria-invalid", "true");
      elEmail.focus();
      tampilkan("Harus gunakan email sekolah (NIS@student.smktelkom-pwt.sch.id).");
      return;
    }
    elEmail.removeAttribute("aria-invalid");
    tombol.disabled = true;
    tombol.querySelector("span").textContent = "Mengirim link...";
    const hasil = await Store.kirimLinkMasuk(elEmail.value, nama ? document.querySelector(nama).value : "");
    tombol.disabled = false;
    tombol.querySelector("span").textContent = TEKS_TOMBOL_SEKOLAH;
    if (hasil.ok) tampilkan(`Link masuk sudah dikirim ke ${hasil.email}. Buka email sekolahmu lalu klik linknya.`, true);
    else tampilkan(hasil.pesan);
  });
}

function kerangkaAuth(judulSisi, isiSisi, form) {
  return `
    <section class="auth">
      <div class="auth__kartu">
        <aside class="auth__sisi">
          <div class="auth__logo"><span><img src="figure/logo.png" alt="" /></span>FasTanggap</div>
          <h2>${judulSisi}</h2>
          <p>${isiSisi}</p>
          <ul class="auth__poin">
            <li>Semua laporanmu tersimpan rapi.</li>
            <li>Baca catatan tindak lanjut dari petugas.</li>
            <li>Ngobrol langsung dengan petugas di tiap laporan.</li>
          </ul>
        </aside>
        ${form}
      </div>
    </section>`;
}

// Daftar cukup isi NIS. Link dikirim ke NIS@student.smktelkom-pwt.sch.id, kata sandi dibuat setelah link dibuka.
function halamanDaftar() {
  if (Store.sesi()) {
    location.hash = Store.sesi().perluSandi ? "#/atur-sandi" : "#/laporan";
    return;
  }
  akar.innerHTML = kerangkaAuth(
    "Buat akun siswa cukup pakai NIS.",
    "Kami kirim link ke email sekolahmu. Setelah link dibuka, kamu tinggal membuat kata sandi.",
    `<form class="auth__form formulir" id="formDaftar" novalidate>
          <div>
            <h1>Daftar akun siswa</h1>
            <p class="auth__sub">Isi NIS kamu. Link dikirim ke <b>NIS@student.smktelkom-pwt.sch.id</b>. Akun petugas dibuat oleh sekolah.</p>
          </div>
          <div class="medan">
            <label for="dNis">NIS</label>
            <input type="text" id="dNis" inputmode="numeric" autocomplete="username" maxlength="15" placeholder="Contoh: 541251106" />
            <p class="medan__galat" id="gNis" role="alert"></p>
          </div>
          <p class="galat-kotak" id="gDaftar" role="alert" hidden></p>
          <button class="tombol-sekolah" type="submit">
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
              <rect x="2.5" y="4.5" width="19" height="15" rx="3" fill="#fce9e7" stroke="#dd3333" stroke-width="1.6"/>
              <path d="m4 7 8 6 8-6" fill="none" stroke="#dd3333" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
            <span>${TEKS_TOMBOL_SEKOLAH}</span>
          </button>
          <p class="auth__ganti">Sudah punya akun? <a href="#/masuk">Masuk</a></p>
        </form>`
  );

  const input = document.querySelector("#dNis");
  input.addEventListener("input", () => (input.value = input.value.replace(/\D/g, "")));
  document.querySelector("#formDaftar").addEventListener("submit", async (e) => {
    e.preventDefault();
    const gNis = document.querySelector("#gNis");
    const kotak = document.querySelector("#gDaftar");
    const nis = input.value.trim();
    const salah = /^[0-9]{5,15}$/.test(nis) ? "" : "NIS harus berupa angka.";
    gNis.textContent = salah;
    gNis.classList.toggle("tampil", Boolean(salah));
    if (salah) {
      input.setAttribute("aria-invalid", "true");
      input.focus();
      return;
    }
    input.removeAttribute("aria-invalid");
    const tombol = document.querySelector("#formDaftar button[type=submit]");
    tombol.disabled = true;
    tombol.querySelector("span").textContent = "Mengirim link...";
    const hasil = await Store.daftarNis(nis);
    tombol.disabled = false;
    tombol.querySelector("span").textContent = TEKS_TOMBOL_SEKOLAH;
    kotak.textContent = hasil.ok ? `Link sudah dikirim ke ${hasil.email}. Buka email sekolahmu, klik linknya, lalu buat kata sandi.` : hasil.pesan;
    kotak.classList.toggle("kotak-sukses", hasil.ok);
    kotak.hidden = false;
  });
}

// Dibuka otomatis setelah link pendaftaran diklik: buat kata sandi akun.
function halamanAturSandi() {
  const s = Store.sesi();
  if (!s) {
    location.hash = "#/daftar";
    return;
  }
  akar.innerHTML = kerangkaAuth(
    "Satu langkah lagi.",
    `Email ${esc(s.email)} sudah terverifikasi. Buat kata sandi supaya nanti bisa masuk dengan NIS dan kata sandi.`,
    `<form class="auth__form formulir" id="formSandi" novalidate>
          <div>
            <h1>Buat kata sandi</h1>
            <p class="auth__sub">Akun: <b>${esc(s.email)}</b></p>
          </div>
          <div class="medan">
            <label for="sSandi">Kata sandi</label>
            <div class="auth__sandi">
              <input type="password" id="sSandi" autocomplete="new-password" placeholder="Min. 6 karakter" />
              <button class="auth__lihat" type="button" data-lihat="sSandi" aria-label="Tampilkan kata sandi">Lihat</button>
            </div>
            <p class="medan__galat" id="gSSandi" role="alert"></p>
          </div>
          <div class="medan">
            <label for="sUlang">Ulangi kata sandi</label>
            <div class="auth__sandi">
              <input type="password" id="sUlang" autocomplete="new-password" placeholder="Ketik ulang" />
              <button class="auth__lihat" type="button" data-lihat="sUlang" aria-label="Tampilkan kata sandi">Lihat</button>
            </div>
            <p class="medan__galat" id="gSUlang" role="alert"></p>
          </div>
          <p class="galat-kotak" id="gSandiKotak" role="alert" hidden></p>
          <button class="tombol tombol--utama auth__kirim" type="submit">Simpan kata sandi</button>
        </form>`
  );
  pasangLihatSandi();

  document.querySelector("#formSandi").addEventListener("submit", async (e) => {
    e.preventDefault();
    const sandi = document.querySelector("#sSandi").value;
    const ulang = document.querySelector("#sUlang").value;
    const galat = {
      gSSandi: sandi.length < 6 ? "Kata sandi minimal 6 karakter." : "",
      gSUlang: ulang !== sandi ? "Kata sandi tidak sama." : "",
    };
    Object.entries(galat).forEach(([id, teks]) => {
      const el = document.querySelector(`#${id}`);
      el.textContent = teks;
      el.classList.toggle("tampil", Boolean(teks));
    });
    if (galat.gSSandi || galat.gSUlang) return;
    const tombol = document.querySelector("#formSandi button[type=submit]");
    tombol.disabled = true;
    tombol.textContent = "Menyimpan...";
    const hasil = await Store.aturSandi(sandi);
    tombol.disabled = false;
    tombol.textContent = "Simpan kata sandi";
    if (!hasil.ok) {
      const kotak = document.querySelector("#gSandiKotak");
      kotak.textContent = hasil.pesan;
      kotak.hidden = false;
      return;
    }
    if (hasil.pengguna.panggilan) {
      gambarAksi();
      toast(`Selamat datang, ${hasil.pengguna.panggilan}.`);
      location.hash = "#/lapor";
      return;
    }
    langkahPanggilan();
  });
}

// Langkah setelah kata sandi: tanya nama panggilan, lalu langsung masuk.
function langkahPanggilan() {
  const form = document.querySelector("#formSandi");
  form.outerHTML = `<form class="auth__form formulir" id="formPanggilan" novalidate>
          <div>
            <h1>Kami bisa memanggilmu siapa?</h1>
            <p class="auth__sub">Nama ini dipakai untuk menyapamu di FasTanggap.</p>
          </div>
          <div class="medan">
            <label for="pNama">Nama panggilan</label>
            <input type="text" id="pNama" maxlength="30" autocomplete="nickname" placeholder="Contoh: Falah" />
            <p class="medan__galat" id="gPNama" role="alert"></p>
          </div>
          <button class="tombol tombol--utama auth__kirim" type="submit">Lanjut</button>
        </form>`;
  const input = document.querySelector("#pNama");
  input.focus();
  document.querySelector("#formPanggilan").addEventListener("submit", async (e) => {
    e.preventDefault();
    const galat = document.querySelector("#gPNama");
    if (!input.value.trim()) {
      galat.textContent = "Nama panggilan belum diisi.";
      galat.classList.add("tampil");
      return;
    }
    const tombol = document.querySelector("#formPanggilan button[type=submit]");
    tombol.disabled = true;
    tombol.textContent = "Menyimpan...";
    const hasil = await Store.simpanPanggilan(input.value.slice(0, 30));
    tombol.disabled = false;
    tombol.textContent = "Lanjut";
    if (!hasil.ok) {
      galat.textContent = hasil.pesan;
      galat.classList.add("tampil");
      return;
    }
    gambarAksi();
    toast(`Selamat datang, ${hasil.pengguna.panggilan}.`);
    location.hash = "#/lapor";
  });
}

function kartuHasilLacak(laporan) {
  return `
    <a class="baris-laporan" href="#/laporan/${encodeURIComponent(laporan.kode)}">
      <div>
        <div class="baris-laporan__kode">${esc(laporan.kode)} · ${esc(relatif(laporan.dibuat))}</div>
        <div class="baris-laporan__judul">${esc(laporan.judul)}</div>
        <div class="baris-laporan__meta">
          <span>${esc(namaKategori(laporan.kategoriId))}</span>
          <span>${esc(laporan.lokasi)}</span>
        </div>
      </div>
      <div class="baris-laporan__kanan">${statusPil(laporan.status)}</div>
    </a>`;
}

/* ---------- Halaman: lacak ---------------------------------------------- */

const LANGKAH_LACAK = [
  { s: "menunggu", judul: "Dikirim", teks: "Menunggu diperiksa petugas" },
  { s: "diproses", judul: "Diproses", teks: "Petugas sedang menangani" },
  { s: "selesai", judul: "Selesai", teks: "Fasilitas sudah diperbaiki" },
];

function hasilLacak(l) {
  const ditolak = l.status === "ditolak";
  const urut = ditolak ? 0 : (STATUS[l.status] || STATUS.menunggu).urut;
  const langkah = LANGKAH_LACAK.map((x, i) => {
    const kelas = ditolak ? (i === 0 ? "selesai" : "") : i < urut ? "selesai" : i === urut ? "aktif" : "";
    return `<li class="lk-langkah ${kelas}">
        <span class="lk-langkah__titik" aria-hidden="true">${i < urut || (ditolak && i === 0) ? "&#10003;" : i + 1}</span>
        <span class="lk-langkah__judul">${esc(x.judul)}</span>
        <span class="lk-langkah__teks">${esc(x.teks)}</span>
      </li>`;
  }).join("");
  const riwayat = (l.riwayat || []).slice().reverse().map((r) => `
      <li class="lk-riwayat__item" data-nada="${esc((STATUS[r.status] || STATUS.menunggu).nada)}">
        <div class="lk-riwayat__kepala">
          <strong>${esc((STATUS[r.status] || STATUS.menunggu).label)}</strong>
          <time>${esc(tanggal(r.waktu, true))}</time>
        </div>
        <p>${esc(r.catatan || "")}</p>
      </li>`).join("");
  return `
    <article class="lk-hasil">
      <header class="lk-hasil__kepala">
        <div>
          <div class="lk-hasil__kode">${esc(l.kode)}</div>
          <h2 class="lk-hasil__judul">${esc(l.judul)}</h2>
          <div class="lk-hasil__meta">
            <span>${esc(l.kategoriNama || namaKategori(l.kategoriId))}</span>
            <span>${esc(l.lokasi)}</span>
            <span>Dikirim ${esc(relatif(l.dibuat))}</span>
          </div>
        </div>
        ${statusPil(l.status)}
      </header>
      ${ditolak
        ? `<div class="lk-tolak"><strong>Laporan ditolak.</strong> Laporan ini tidak diproses lebih lanjut. Lihat catatan petugas di bawah.</div>`
        : `<ol class="lk-langkah-daftar" style="--maju:${urut / (LANGKAH_LACAK.length - 1)}">${langkah}</ol>`}
      ${l.deskripsi ? `<div class="lk-blok"><h3>Keterangan</h3><p>${esc(l.deskripsi)}</p></div>` : ""}
      ${riwayat ? `<div class="lk-blok"><h3>Riwayat penanganan</h3><ol class="lk-riwayat">${riwayat}</ol></div>` : ""}
      <footer class="lk-hasil__kaki">
        <a class="tombol tombol--garis" href="#/laporan/${encodeURIComponent(l.kode)}">Buka detail laporan</a>
      </footer>
    </article>`;
}

function halamanLacak() {
  akar.innerHTML = `
    <section class="halaman lk-halaman">
      <div class="bungkus sempit">
        <div class="halaman__kepala">
          <div>
            <h1>Lacak laporan</h1>
            <p>Cek perkembangan laporanmu cukup dengan nomornya. Tidak perlu masuk.</p>
          </div>
        </div>

        <form class="lk-cari" id="formLacak" novalidate role="search">
          <label class="lk-cari__label" for="kode">Nomor laporan</label>
          <div class="lk-cari__baris">
            <div class="lk-cari__kolom">
              <svg class="lk-cari__ikon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="m20 20-3.5-3.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
              <input type="text" id="kode" name="kode" placeholder="FT-2611-001" autocomplete="off" spellcheck="false" autofocus />
            </div>
            <button class="tombol tombol--utama" type="submit">Lacak</button>
          </div>
          <p class="lk-cari__bantuan">Nomor ada di layar setelah laporan terkirim, contohnya <button type="button" class="lk-contoh" data-kode="FT-2611-003">FT-2611-003</button>.</p>
          <p class="medan__galat" id="galatKode" role="alert"></p>
        </form>

        <div id="hasil" aria-live="polite">
          <div class="lk-kosong">
            <h2>Arti tiap status</h2>
            <ul class="lk-arti">
              <li><span class="status" data-nada="tunggu">Menunggu verifikasi</span><p>Laporan sudah masuk dan menunggu dicek petugas sarana.</p></li>
              <li><span class="status" data-nada="proses">Diproses</span><p>Petugas sudah mengambil laporan dan sedang memperbaiki.</p></li>
              <li><span class="status" data-nada="selesai">Selesai</span><p>Fasilitas sudah diperbaiki dan laporan ditutup.</p></li>
              <li><span class="status" data-nada="tolak">Ditolak</span><p>Laporan tidak jelas atau tidak sesuai, sehingga tidak diproses.</p></li>
            </ul>
          </div>
        </div>
      </div>
    </section>`;

  const form = document.querySelector("#formLacak");
  const input = document.querySelector("#kode");
  const galat = document.querySelector("#galatKode");
  const hasil = document.querySelector("#hasil");

  form.querySelector(".lk-contoh").addEventListener("click", (e) => {
    input.value = e.currentTarget.dataset.kode;
    input.focus();
  });
  input.addEventListener("input", () => {
    galat.classList.remove("tampil");
    input.removeAttribute("aria-invalid");
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const nilai = input.value.trim();
    if (!nilai) {
      galat.textContent = "Nomor laporan belum diisi.";
      galat.classList.add("tampil");
      input.setAttribute("aria-invalid", "true");
      input.focus();
      return;
    }
    const tombol = form.querySelector("button[type=submit]");
    tombol.disabled = true;
    hasil.innerHTML = `<div class="lk-memuat" role="status">Mencari laporan ${esc(nilai.toUpperCase())}…</div>`;
    Store.cariKodeJauh(nilai).then((laporan) => {
      tombol.disabled = false;
      hasil.innerHTML = laporan
        ? hasilLacak(laporan)
        : `<div class="lk-tidak-ada">
             <h2>Laporan tidak ditemukan</h2>
             <p>Tidak ada laporan dengan nomor <strong>${esc(nilai.toUpperCase())}</strong>. Periksa lagi penulisannya, atau hubungi petugas sarana kalau nomornya sudah benar.</p>
           </div>`;
    });
  });
}

/* ---------- Halaman: masuk ---------------------------------------------- */

function halamanMasuk() {
  if (Store.sesi()) {
    location.hash = Store.sesi().peran === "petugas" ? "#/petugas" : "#/laporan";
    return;
  }
  akar.innerHTML = `
    <section class="auth">
      <div class="auth__kartu">
        <aside class="auth__sisi">
          <div class="auth__logo"><span><img src="figure/logo.png" alt="" /></span>FasTanggap</div>
          <h2>Fasilitas rusak? Laporkan, pantau, beres.</h2>
          <p>Laporan dari siswa langsung diterima petugas sarana dan bisa dipantau sampai selesai.</p>
          <ul class="auth__poin">
            <li>Kirim laporan lengkap dengan foto dalam hitungan detik.</li>
            <li>Dapat kabar setiap kali status laporan berubah.</li>
            <li>Tanya TanggapAI untuk bantu menyusun laporan.</li>
          </ul>
        </aside>
        <form class="auth__form formulir" id="formMasuk" novalidate>
          <div>
            <h1>Masuk</h1>
            <p class="auth__sub">Masuk pakai NIS dan kata sandi. Belum punya akun? <a href="#/daftar">Daftar dulu</a>.</p>
          </div>
          <div class="medan">
            <label for="namaPengguna">NIS</label>
            <input type="text" id="namaPengguna" name="namaPengguna" autocomplete="username" placeholder="Contoh: 541251106" />
            <p class="medan__galat" id="galatNama" role="alert"></p>
          </div>
          <div class="medan">
            <label for="sandi">Kata sandi</label>
            <div class="auth__sandi">
              <input type="password" id="sandi" name="sandi" autocomplete="current-password" placeholder="Kata sandi" />
              <button class="auth__lihat" type="button" data-lihat="sandi" aria-label="Tampilkan kata sandi">Lihat</button>
            </div>
            <p class="medan__galat" id="galatSandi" role="alert"></p>
          </div>
          <p class="galat-kotak" id="galatMasuk" role="alert" hidden></p>
          <button class="tombol tombol--utama auth__kirim" type="submit">Masuk</button>
          <p class="auth__ganti">Belum punya akun? <a href="#/daftar">Daftar akun siswa</a> · <a href="${esc(window.FASTANGGAP_ADMIN_URL || "https://fastanggap-admin.vercel.app")}" target="_blank" rel="noopener">Dasbor admin</a></p>
          <p class="auth__ganti" style="font-size:13px">Akun petugas dibuat oleh pihak sekolah.</p>
        </form>
      </div>
    </section>`;

  pasangLihatSandi();
  if (Store.hasilLink && !Store.hasilLink.ok) {
    const kotak = document.querySelector("#galatMasuk");
    kotak.textContent = Store.hasilLink.pesan;
    kotak.hidden = false;
    Store.hasilLink = null;
  }

  document.querySelector("#formMasuk").addEventListener("submit", async (e) => {
    e.preventDefault();
    const u = document.querySelector("#namaPengguna");
    const s = document.querySelector("#sandi");
    const galatMasuk = document.querySelector("#galatMasuk");
    [u, s].forEach((el) => el.removeAttribute("aria-invalid"));
    document.querySelectorAll(".medan__galat").forEach((el) => el.classList.remove("tampil"));
    galatMasuk.hidden = true;

    if (!u.value.trim() || !s.value) {
      if (!u.value.trim()) {
        document.querySelector("#galatNama").textContent = "NIS belum diisi.";
        document.querySelector("#galatNama").classList.add("tampil");
        u.setAttribute("aria-invalid", "true");
        u.focus();
      } else {
        document.querySelector("#galatSandi").textContent = "Kata sandi belum diisi.";
        document.querySelector("#galatSandi").classList.add("tampil");
        s.setAttribute("aria-invalid", "true");
        s.focus();
      }
      return;
    }

    const tombolMasuk = document.querySelector("#formMasuk button[type=submit]");
    tombolMasuk.disabled = true;
    tombolMasuk.textContent = "Memeriksa...";
    const hasil = await Store.masuk(u.value, s.value);
    tombolMasuk.disabled = false;
    tombolMasuk.textContent = "Masuk";
    if (!hasil.ok) {
      galatMasuk.textContent = hasil.pesan;
      galatMasuk.hidden = false;
      s.setAttribute("aria-invalid", "true");
      s.focus();
      return;
    }
    gambarAksi();
    toast(`Selamat datang, ${hasil.pengguna.nama}.`);
    location.hash = hasil.pengguna.peran === "petugas" ? "#/petugas" : "#/laporan";
  });
}

/* ---------- Halaman: buat laporan --------------------------------------- */

function halamanLapor() {
  const sesi = Store.sesi();
  if (!sesi) {
    akar.innerHTML = `
      <section class="halaman">
        <div class="bungkus sempit">
          <div class="halaman__kepala">
            <div>
              <h1>Masuk dulu untuk mengirim laporan</h1>
              <p>Laporan perlu terhubung ke akun supaya kamu bisa memantau statusnya dan petugas tahu siapa yang melapor.</p>
            </div>
          </div>
          <div class="kosong">
            <h3>Belum masuk</h3>
            <p>Gunakan akun siswa. Kalau belum punya, kamu bisa mendaftar sendiri.</p>
            <div class="kosong__aksi">
              <a class="tombol tombol--utama" href="#/masuk">Masuk ke akun</a>
              <a class="tombol tombol--garis" href="#/daftar">Daftar akun siswa</a>
            </div>
          </div>
        </div>
      </section>`;
    return;
  }
  if (sesi.peran === "petugas") {
    akar.innerHTML = `
      <section class="halaman">
        <div class="bungkus sempit">
          <div class="halaman__kepala"><div><h1>Akun petugas tidak mengirim laporan</h1></div></div>
          <div class="kosong">
            <h3>Kamu masuk sebagai petugas</h3>
            <p>Laporan dibuat oleh siswa. Dari akun petugas, kamu memeriksa dan menindaklanjuti laporan yang masuk.</p>
            <a class="tombol tombol--utama" href="#/petugas">Buka dasbor petugas</a>
          </div>
        </div>
      </section>`;
    return;
  }

  akar.innerHTML = `
    <section class="halaman">
      <div class="bungkus dua-kolom">
        <div>
          <div class="halaman__kepala">
            <div>
              <h1>Buat laporan kerusakan</h1>
              <p>Tulis apa yang rusak dan di mana. Foto membantu petugas, tetapi tidak wajib.</p>
            </div>
          </div>
          <form class="formulir" id="formLapor" novalidate>
            <div class="medan__baris">
              <div class="medan">
                <label for="kategori">Kategori fasilitas <span class="medan__wajib">(wajib)</span></label>
                <select id="kategori" name="kategori">
                  <option value="">Pilih kategori</option>
                  ${Store.kategori().map((k) => `<option value="${esc(k.id)}">${esc(k.nama)}</option>`).join("")}
                </select>
                <p class="medan__galat" id="galatKategori" role="alert"></p>
              </div>
              <div class="medan">
                <label for="lokasi">Lokasi <span class="medan__wajib">(wajib)</span></label>
                <select id="lokasi" name="lokasi">
                  <option value="">Pilih lokasi</option>
                  ${Store.lokasi().map((l) => `<option value="${esc(l)}">${esc(l)}</option>`).join("")}
                </select>
                <p class="medan__galat" id="galatLokasi" role="alert"></p>
              </div>
            </div>

            <div class="medan">
              <label for="judul">Judul laporan <span class="medan__wajib">(wajib)</span></label>
              <input type="text" id="judul" name="judul" maxlength="90" placeholder="Contoh: AC ruang kelas tidak dingin" />
              <p class="medan__bantuan">Satu kalimat singkat. Maksimal 90 karakter.</p>
              <p class="medan__galat" id="galatJudul" role="alert"></p>
            </div>

            <div class="medan">
              <label for="deskripsi">Deskripsi kerusakan <span class="medan__wajib">(wajib)</span></label>
              <textarea id="deskripsi" name="deskripsi" maxlength="800" placeholder="Ceritakan kondisinya: sejak kapan, apa yang terlihat, dan apakah masih bisa dipakai."></textarea>
              <p class="medan__bantuan"><span id="hitungDeskripsi">0</span> dari 800 karakter.</p>
              <p class="medan__galat" id="galatDeskripsi" role="alert"></p>
            </div>

            <div class="medan">
              <span class="medan__label">Foto kerusakan <span class="medan__bantuan">(opsional)</span></span>
              <div class="unggah">
                <input type="file" id="foto" accept="image/*" aria-describedby="infoFoto" />
                <p class="unggah__info" id="infoFoto">JPG atau PNG. Foto akan diperkecil otomatis sebelum disimpan.</p>
                <img class="unggah__pratinjau" id="pratinjauFoto" alt="" hidden />
                <button class="tombol tombol--teks tombol--kecil" type="button" id="hapusFoto" hidden>Hapus foto</button>
              </div>
            </div>

            <div class="formulir__aksi">
              <button class="tombol tombol--utama" type="submit" id="kirimLaporan">Kirim laporan</button>
              <a class="tombol tombol--teks" href="#/laporan">Lihat laporan saya</a>
            </div>
          </form>
        </div>
        <aside class="kartu kartu-isi">
          <h2>Yang terjadi setelah dikirim</h2>
          <p>Laporan langsung masuk ke daftar petugas dengan status Menunggu verifikasi.</p>
          <ol class="tahap">
            <li><div><h3>Nomor laporan dibuat</h3><p>Kamu menerima nomor seperti FT-2611-001 untuk melacak.</p></div></li>
            <li><div><h3>Petugas memeriksa</h3><p>Laporan dibaca dan dicocokkan dengan kondisi di lokasi.</p></div></li>
            <li><div><h3>Status diperbarui</h3><p>Setiap perubahan status tercatat beserta catatan petugas.</p></div></li>
          </ol>
        </aside>
      </div>
    </section>`;

  let fotoData = "";
  const inputFoto = document.querySelector("#foto");
  const pratinjau = document.querySelector("#pratinjauFoto");
  const hapusFoto = document.querySelector("#hapusFoto");

  document.querySelector("#deskripsi").addEventListener("input", (e) => {
    document.querySelector("#hitungDeskripsi").textContent = e.target.value.length;
  });

  inputFoto.addEventListener("change", async () => {
    const berkas = inputFoto.files && inputFoto.files[0];
    if (!berkas) return;
    if (!berkas.type.startsWith("image/")) {
      toast("Berkas itu bukan gambar.", "galat");
      inputFoto.value = "";
      return;
    }
    try {
      fotoData = await perkecilGambar(berkas);
      pratinjau.src = fotoData;
      pratinjau.hidden = false;
      hapusFoto.hidden = false;
      document.querySelector("#infoFoto").textContent = "Foto siap dikirim. Ukurannya sudah diperkecil.";
    } catch (galat) {
      toast("Foto gagal dibaca. Coba pilih file lain.", "galat");
      inputFoto.value = "";
    }
  });

  hapusFoto.addEventListener("click", () => {
    fotoData = "";
    inputFoto.value = "";
    pratinjau.hidden = true;
    pratinjau.removeAttribute("src");
    hapusFoto.hidden = true;
    document.querySelector("#infoFoto").textContent = "JPG atau PNG. Foto akan diperkecil otomatis sebelum disimpan.";
  });

  document.querySelector("#formLapor").addEventListener("submit", (e) => {
    e.preventDefault();
    const kategori = document.querySelector("#kategori");
    const lokasi = document.querySelector("#lokasi");
    const judul = document.querySelector("#judul");
    const deskripsi = document.querySelector("#deskripsi");
    const pasangan = [
      [kategori, "galatKategori", "Pilih kategori fasilitas dulu.", (v) => v !== ""],
      [lokasi, "galatLokasi", "Pilih lokasi dulu.", (v) => v !== ""],
      [judul, "galatJudul", "Judul minimal 6 karakter.", (v) => v.trim().length >= 6],
      [deskripsi, "galatDeskripsi", "Deskripsi minimal 15 karakter.", (v) => v.trim().length >= 15],
    ];
    let pertamaSalah = null;
    pasangan.forEach(([el, idGalat, pesan, sah]) => {
      const galat = document.querySelector(`#${idGalat}`);
      if (!sah(el.value)) {
        galat.textContent = pesan;
        galat.classList.add("tampil");
        el.setAttribute("aria-invalid", "true");
        if (!pertamaSalah) pertamaSalah = el;
      } else {
        galat.classList.remove("tampil");
        el.removeAttribute("aria-invalid");
      }
    });
    if (pertamaSalah) {
      pertamaSalah.focus();
      toast("Masih ada isian yang perlu diperbaiki.", "galat");
      return;
    }

    const tombol = document.querySelector("#kirimLaporan");
    tombol.disabled = true;
    tombol.textContent = "Mengirim...";

    (async () => {
      const hasil = await Store.tambahLaporan({
        kategoriId: kategori.value,
        lokasi: lokasi.value,
        judul: judul.value,
        deskripsi: deskripsi.value,
        foto: fotoData,
      });
      tombol.disabled = false;
      tombol.textContent = "Kirim laporan";
      if (!hasil.ok) {
        toast(hasil.pesan, "galat");
        return;
      }
      const v = hasil.verifikasi;
      if (v && v.verdict === "asal") {
        toast(`Laporan ditolak otomatis oleh TanggapAI: ${v.alasan}`, "galat");
        location.hash = "#/laporan";
        return;
      }
      toast(`Laporan ${hasil.laporan.kode} terkirim.`);
      location.hash = `#/laporan/${encodeURIComponent(hasil.laporan.kode)}?baru=1`;
    })();
  });
}

function perkecilGambar(berkas) {
  return new Promise((selesai, gagal) => {
    const pembaca = new FileReader();
    pembaca.onerror = () => gagal(new Error("gagal baca"));
    pembaca.onload = () => {
      const gambar = new Image();
      gambar.onerror = () => gagal(new Error("gagal muat"));
      gambar.onload = () => {
        const maks = 1000;
        const skala = Math.min(1, maks / Math.max(gambar.width, gambar.height));
        const kanvas = document.createElement("canvas");
        kanvas.width = Math.round(gambar.width * skala);
        kanvas.height = Math.round(gambar.height * skala);
        const konteks = kanvas.getContext("2d");
        konteks.drawImage(gambar, 0, 0, kanvas.width, kanvas.height);
        selesai(kanvas.toDataURL("image/jpeg", 0.75));
      };
      gambar.src = pembaca.result;
    };
    pembaca.readAsDataURL(berkas);
  });
}

/* ---------- Peringatan laporan asal-asalan ------------------------------ */

// Tanpa blokir: laporan asal-asalan ditolak AI, pelapor cukup diberi notif peringatan.
const KUNCI_PERINGATAN = "ft-peringatan-dibaca";
function peringatanDibaca() {
  try {
    return JSON.parse(localStorage.getItem(KUNCI_PERINGATAN) || "[]");
  } catch (e) {
    return [];
  }
}
function bannerPeringatan(sesi) {
  if (!sesi) return "";
  const dibaca = peringatanDibaca();
  const ditolakAi = Store.laporanMilik(sesi.id).filter(
    (l) => l.status === "ditolak" && l.aiVerdict === "asal" && !dibaca.includes(l.kode)
  );
  if (!ditolakAi.length) return "";
  const terbaru = ditolakAi[0];
  return `
    <div class="banner-peringatan" role="alert">
      <div>
        <b>Peringatan: ${ditolakAi.length > 1 ? `${ditolakAi.length} laporanmu` : `laporan ${esc(terbaru.kode)}`} ditolak TanggapAI</b>
        <p>${esc(terbaru.aiAlasan ||"Isi laporan tidak jelas atau bukan kerusakan fasilitas.")}
        Tulis laporan dengan jelas: apa yang rusak dan di mana.</p>
      </div>
      <button class="tombol tombol--garis" type="button" data-tutup-peringatan="${esc(ditolakAi.map((l) => l.kode).join(","))}">Mengerti</button>
    </div>`;
}
document.addEventListener("click", (e) => {
  const t = e.target.closest("[data-tutup-peringatan]");
  if (!t) return;
  try {
    const semua = new Set([...peringatanDibaca(), ...t.dataset.tutupPeringatan.split(",")]);
    localStorage.setItem(KUNCI_PERINGATAN, JSON.stringify([...semua]));
  } catch (err) {}
  t.closest(".banner-peringatan").remove();
});

/* ---------- Halaman: laporan saya --------------------------------------- */

function halamanLaporanSaya() {
  const sesi = Store.sesi();
  if (!sesi) {
    location.hash = "#/masuk";
    return;
  }
  const daftar = Store.laporanMilik(sesi.id);

  akar.innerHTML = `
    <section class="halaman">
      <div class="bungkus">
        <div class="halaman__kepala">
          <div>
            <h1>Laporan saya</h1>
            <p>Semua laporan yang kamu kirim dari akun ${esc(sesi.nama)}.</p>
          </div>
          <a class="tombol tombol--utama" href="#/lapor">Buat laporan baru</a>
        </div>
        ${bannerPeringatan(sesi)}
        ${
          daftar.length === 0
            ? `<div class="kosong">
                 <h3>Belum ada laporan</h3>
                 <p>Kalau ada fasilitas yang rusak di sekitar kamu, laporkan lewat formulir. Petugas akan menerima laporannya langsung.</p>
                 <a class="tombol tombol--utama" href="#/lapor">Buat laporan pertama</a>
               </div>`
            : `<div class="daftar">
                 ${daftar
                   .map(
                     (l) => `
                   <a class="baris-laporan" href="#/laporan/${encodeURIComponent(l.kode)}">
                     <div>
                       <div class="baris-laporan__kode">${esc(l.kode)} · ${esc(relatif(l.dibuat))}</div>
                       <div class="baris-laporan__judul">${esc(l.judul)}</div>
                       <div class="baris-laporan__meta">
                         <span>${esc(namaKategori(l.kategoriId))}</span>
                         <span>${esc(l.lokasi)}</span>
                       </div>
                     </div>
                     <div class="baris-laporan__kanan">${statusPil(l.status)}</div>
                   </a>`
                   )
                   .join("")}
               </div>`
        }
      </div>
    </section>`;
}

/* ---------- Halaman: detail laporan ------------------------------------- */

async function halamanDetail(kode, baru) {
  const sesi = Store.sesi();
  let laporan = Store.cariKode(kode);
  if (!laporan) {
    sedangMemuat();
    laporan = await Store.cariKodeJauh(kode);
  }
  if (!laporan) {
    akar.innerHTML = `
      <section class="halaman">
        <div class="bungkus sempit">
          <div class="halaman__kepala"><div><h1>Laporan tidak ditemukan</h1></div></div>
          <div class="galat-kotak">Nomor <strong>${esc(kode)}</strong> tidak ditemukan. Periksa kembali nomornya.</div>
          <p style="margin-top:20px"><a class="tombol tombol--garis" href="#/lacak">Cari nomor lain</a></p>
        </div>
      </section>`;
    return;
  }
  const pemilik = sesi && sesi.id === laporan.pelaporId;
  const petugas = sesi && sesi.peran === "petugas";
  const bolehLihat = pemilik || petugas;
  const urutanStatus = ["menunggu", "diproses", "selesai"];
  const posisi = urutanStatus.indexOf(laporan.status);

  akar.innerHTML = `
    <section class="halaman">
      <div class="bungkus">
        <p style="margin-bottom:18px"><a href="${petugas ? "#/petugas" : "#/laporan"}">Kembali ke daftar</a></p>
        ${
          baru
            ? `<div class="galat-kotak" style="border-color:#c8e9d4;background:#f1faf4;color:#14603a;margin-bottom:26px">
                 Laporan berhasil dikirim. Simpan nomor <strong>${esc(laporan.kode)}</strong> untuk melacak statusnya.
               </div>`
            : ""
        }
        <div class="detail__kepala">
          <div>
            <div class="detail__kode">${esc(laporan.kode)} · dikirim ${esc(tanggal(laporan.dibuat, true))}</div>
            <h1 class="detail__judul">${esc(laporan.judul)}</h1>
            <p class="detail__deskripsi">${esc(laporan.deskripsi)}</p>
            ${
              laporan.foto
                ? `<div class="detail__foto"><img src="${laporan.foto}" alt="Foto kerusakan pada laporan ${esc(laporan.kode)}" /></div>`
                : `<p class="medan__bantuan" style="margin-top:20px">Laporan ini dikirim tanpa foto.</p>`
            }
            <dl class="detail__meta">
              <dt>Kategori</dt><dd>${esc(laporan.kategoriNama || namaKategori(laporan.kategoriId))}</dd>
              <dt>Lokasi</dt><dd>${esc(laporan.lokasi)}</dd>
              <dt>Pelapor</dt><dd>${esc(laporan.pelaporNama)}${laporan.pelaporKelas ? ` · ${esc(laporan.pelaporKelas)}` : ""}</dd>
              <dt>Prioritas</dt><dd>${
                laporan.prioritas
                  ? `<span class="prioritas" data-tingkat="${esc(laporan.prioritas)}"><b>${esc(PRIORITAS[laporan.prioritas].label)}</b></span>`
                  : `<span style="color:var(--tinta-lembut)">Belum ditetapkan</span>`
              }</dd>
            </dl>
          </div>
          <aside class="kartu kartu-isi">
            <div style="margin-bottom:14px">${statusPil(laporan.status)}</div>
            <h2 style="font-size:16px">Riwayat penanganan</h2>
            <ol class="jejak" style="margin-top:16px">
              ${laporan.riwayat
                .slice()
                .reverse()
                .map(
                  (r, i) => `
                <li data-aktif="${i === 0 ? "ya" : "tidak"}">
                  <div>
                    <div class="jejak__waktu">${esc(tanggal(r.waktu, true))}</div>
                    <div class="jejak__teks">${esc(r.catatan)}</div>
                    <div class="jejak__oleh">${esc(r.oleh)}</div>
                  </div>
                </li>`
                )
                .join("")}
            </ol>
            ${
              petugas
                ? `<button class="tombol tombol--utama tombol--penuh" type="button" id="tindakLanjut" style="margin-top:8px">Tindak lanjuti laporan</button>`
                : ""
            }
            ${
              !bolehLihat
                ? `<p class="medan__bantuan" style="margin-top:14px">Kamu melihat halaman ini lewat pencarian nomor. Isi lengkap hanya terbuka untuk pelapor dan petugas.</p>`
                : ""
            }
          </aside>
        </div>
        ${
          posisi >= 0 && laporan.status !== "ditolak"
            ? `<div class="kartu kartu-isi" style="margin-top:34px">
                 <h2 style="font-size:16px">Posisi laporan</h2>
                 <div class="slip__jejak" style="padding:22px 0 4px;border-top:0" aria-hidden="true">
                   ${["Menunggu verifikasi", "Diproses", "Selesai"]
                     .map((teks, i) => `<span class="jejak__titik ${posisi === i ? "aktif" : posisi > i ? "selesai" : ""}"><i></i><span>${teks}</span></span>`)
                     .join("")}
                 </div>
               </div>`
            : ""
        }
        ${bolehLihat && laporan.id ? kotakChat(laporan) : ""}
      </div>
    </section>`;

  const tombolTindak = document.querySelector("#tindakLanjut");
  if (tombolTindak) tombolTindak.addEventListener("click", () => bukaTindakan(laporan.kode));
  if (bolehLihat && laporan.id) pasangChat(laporan);
}

/* ---------- Chat laporan (pelapor <-> petugas) -------------------------- */

let lepasChat = null;

function kotakChat(laporan) {
  const tutup = laporan.status === "selesai" || laporan.status === "ditolak";
  return `
    <div class="kartu kartu-isi chat" style="margin-top:34px">
      <div class="chat__kepala">
        <h2 style="font-size:16px">Obrolan dengan ${Store.sesi().peran === "petugas" ? "pelapor" : "petugas"}</h2>
        <span class="medan__bantuan">${tutup ? "Laporan sudah ditutup" : "Pesan terhapus otomatis saat laporan ditutup"}</span>
      </div>
      <div class="chat__daftar" id="chatDaftar" aria-live="polite" data-lenis-prevent><p class="chat__kosong">Memuat pesan...</p></div>
      ${
        tutup
          ? `<p class="medan__bantuan">Obrolan tidak tersedia karena laporan sudah ${laporan.status === "selesai" ? "selesai" : "ditolak"}.</p>`
          : `<form class="chat__form" id="chatForm">
               <label class="lewati" for="chatIsi">Tulis pesan</label>
               <input id="chatIsi" maxlength="1000" autocomplete="off" placeholder="Tulis pesan..." />
               <button class="tombol tombol--utama" type="submit">Kirim</button>
             </form>`
      }
    </div>`;
}

async function pasangChat(laporan) {
  if (lepasChat) lepasChat();
  lepasChat = null;
  const daftar = document.querySelector("#chatDaftar");
  const form = document.querySelector("#chatForm");
  const sudah = new Set();
  const tampil = (m) => {
    if (sudah.has(m.id)) return;
    sudah.add(m.id);
    const kosong = daftar.querySelector(".chat__kosong");
    if (kosong) kosong.remove();
    const el = document.createElement("div");
    el.className = "chat__pesan" + (m.milikku ? " chat__pesan--aku" : "");
    el.innerHTML = `<div class="chat__nama">${esc(m.milikku ? "Kamu" : m.nama)}${m.petugas && !m.milikku && m.nama !== "Petugas" ? " · petugas" : ""}</div>
      <div class="chat__isi">${esc(m.isi)}</div><div class="chat__waktu">${esc(tanggal(m.waktu, true))}</div>`;
    daftar.appendChild(el);
    daftar.scrollTop = daftar.scrollHeight;
  };
  const pesan = await Store.muatChat(laporan.id);
  if (!daftar.isConnected) return;
  daftar.innerHTML = pesan.length ? "" : `<p class="chat__kosong">Belum ada pesan.</p>`;
  pesan.forEach(tampil);
  if (!form) return;
  const lepas = Store.dengarChat(laporan.id, (m) => m.milikku || tampil(m));
  lepasChat = lepas;
  // Lepas langganan saat halaman berganti.
  const pantau = new MutationObserver(() => {
    if (!daftar.isConnected) {
      lepas();
      pantau.disconnect();
    }
  });
  pantau.observe(akar, { childList: true });
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const input = form.querySelector("#chatIsi");
    const isi = input.value.trim();
    if (!isi) return;
    input.value = "";
    try {
      await Store.kirimChat(laporan.id, isi);
      tampil({ id: "lokal-" + Date.now(), milikku: true, nama: "Kamu", isi, waktu: new Date().toISOString() });
    } catch (err) {
      input.value = isi;
      toast(err.message);
    }
  });
}

/* ---------- Modal tindakan petugas -------------------------------------- */

function bukaTindakan(kode) {
  const laporan = Store.cariKode(kode);
  if (!laporan) return;
  const dialog = document.createElement("dialog");
  dialog.className = "sheet";
  dialog.innerHTML = `
    <div class="sheet__isi">
      <div class="sheet__kepala">
        <div>
          <h2>Tindak lanjuti ${esc(laporan.kode)}</h2>
          <p class="medan__bantuan">${esc(laporan.judul)}</p>
        </div>
        <button class="sheet__tutup" type="button" aria-label="Tutup">×</button>
      </div>
      <form class="formulir" id="formTindakan" novalidate style="margin-top:18px">
        <div class="medan">
          <label for="statusBaru">Status penanganan</label>
          <select id="statusBaru">
            ${Object.entries(STATUS)
              .filter(([k]) => k !== "menunggu")
              .map(([k, v]) => `<option value="${k}" ${laporan.status === k ? "selected" : ""}>${esc(v.label)}</option>`)
              .join("")}
          </select>
        </div>
        <div class="medan">
          <label for="prioritasBaru">Prioritas</label>
          <select id="prioritasBaru">
            <option value="">Belum ditetapkan</option>
            ${Object.entries(PRIORITAS)
              .map(([k, v]) => `<option value="${k}" ${laporan.prioritas === k ? "selected" : ""}>${esc(v.label)}</option>`)
              .join("")}
          </select>
        </div>
        <div class="medan">
          <label for="catatanBaru">Catatan tindak lanjut</label>
          <textarea id="catatanBaru" maxlength="400" placeholder="Contoh: kerusakan sesuai laporan, teknisi dijadwalkan Kamis."></textarea>
          <p class="medan__galat" id="galatCatatan" role="alert"></p>
        </div>
        ${
          laporan.aiVerdict === "ragu"
            ? `<p class="medan__bantuan" style="color:#b7791f">TanggapAI menilai laporan ini kurang jelas: ${esc(laporan.aiAlasan)}</p>`
            : ""
        }
        <div class="sheet__aksi" style="flex-wrap:wrap">
          <button class="tombol tombol--garis" type="button" id="tandaiAsal" title="Tolak laporan karena asal-asalan">Tandai asal-asalan</button>
          <button class="tombol tombol--garis" type="button" id="batalTindakan">Batal</button>
          <button class="tombol tombol--utama" type="submit">Simpan perubahan</button>
        </div>
      </form>
    </div>`;
  document.body.appendChild(dialog);
  dialog.showModal();

  const tutup = () => {
    dialog.close();
    dialog.remove();
  };
  dialog.querySelector(".sheet__tutup").addEventListener("click", tutup);
  dialog.querySelector("#batalTindakan").addEventListener("click", tutup);
  dialog.querySelector("#tandaiAsal").addEventListener("click", async () => {
    const alasan = dialog.querySelector("#catatanBaru").value.trim() || "Isi laporan tidak jelas atau tidak sesuai.";
    if (!confirm("Tolak laporan ini karena asal-asalan?")) return;
    const hasil = await Store.tandaiAsal(kode, alasan);
    if (!hasil.ok) {
      toast(hasil.pesan, "galat");
      return;
    }
    tutup();
    toast("Laporan ditolak sebagai asal-asalan.");
    gambarRute();
  });
  dialog.addEventListener("cancel", (e) => {
    e.preventDefault();
    tutup();
  });
  dialog.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      e.preventDefault();
      tutup();
    }
  });

  dialog.querySelector("#formTindakan").addEventListener("submit", async (e) => {
    e.preventDefault();
    const status = dialog.querySelector("#statusBaru").value;
    const prioritas = dialog.querySelector("#prioritasBaru").value;
    const catatan = dialog.querySelector("#catatanBaru");
    const galat = dialog.querySelector("#galatCatatan");
    if (catatan.value.trim().length < 5) {
      galat.textContent = "Tulis catatan minimal 5 karakter supaya pelapor tahu tindak lanjutnya.";
      galat.classList.add("tampil");
      catatan.setAttribute("aria-invalid", "true");
      catatan.focus();
      return;
    }
    const tombolSimpan = dialog.querySelector("#formTindakan button[type=submit]");
    tombolSimpan.disabled = true;
    tombolSimpan.textContent = "Menyimpan...";
    const hasil = await Store.ubahStatus(kode, status, catatan.value, prioritas);
    tombolSimpan.disabled = false;
    tombolSimpan.textContent = "Simpan perubahan";
    if (!hasil.ok) {
      toast(hasil.pesan, "galat");
      return;
    }
    tutup();
    toast("Status laporan diperbarui.");
    gambarRute();
  });
}

/* ---------- Halaman: dasbor petugas ------------------------------------- */

let saringAktif = "semua";

function halamanPetugas() {
  const sesi = Store.sesi();
  if (!sesi) {
    location.hash = "#/masuk";
    return;
  }
  if (sesi.peran !== "petugas") {
    akar.innerHTML = `
      <section class="halaman">
        <div class="bungkus sempit">
          <div class="halaman__kepala"><div><h1>Halaman ini untuk petugas</h1></div></div>
          <div class="kosong">
            <h3>Akun kamu terdaftar sebagai siswa</h3>
            <p>Dasbor pemeriksaan laporan hanya bisa dibuka akun petugas sekolah.</p>
            <a class="tombol tombol--utama" href="#/laporan">Buka laporan saya</a>
          </div>
        </div>
      </section>`;
    return;
  }

  const semua = Store.semuaLaporan();
  const r = Store.ringkasan();
  const saringan = [
    ["semua", "Semua", semua.length],
    ["menunggu", "Menunggu", r.menunggu],
    ["diproses", "Diproses", r.diproses],
    ["selesai", "Selesai", r.selesai],
    ["ditolak", "Ditolak", r.ditolak],
  ];
  const tampil =
    saringAktif === "semua"
      ? semua
      : semua.filter((l) => l.status === saringAktif);

  akar.innerHTML = `
    <section class="halaman">
      <div class="bungkus">
        <div class="halaman__kepala">
          <div>
            <h1>Dasbor petugas</h1>
            <p>Laporan masuk, diperiksa, lalu ditindaklanjuti. Semua perubahan tercatat di riwayat laporan.</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <a class="tombol tombol--garis tombol--kecil" href="#/petugas/rekap">Rekap laporan</a>
            <a class="tombol tombol--garis tombol--kecil" href="#/petugas/kategori">Kategori dan lokasi</a>
          </div>
        </div>

        <div class="rekap">
          <div class="rekap__sel"><b>${r.menunggu}</b><span>Menunggu verifikasi</span></div>
          <div class="rekap__sel"><b>${r.diproses}</b><span>Sedang diproses</span></div>
          <div class="rekap__sel"><b>${r.selesai}</b><span>Selesai</span></div>
          <div class="rekap__sel"><b>${r.ditolak}</b><span>Ditolak</span></div>
        </div>

        <div class="saring" role="group" aria-label="Saring laporan menurut status">
          ${saringan
            .map(
              ([nilai, label, jumlah]) => `
            <button type="button" data-saring="${nilai}" aria-pressed="${saringAktif === nilai}">${label}<b>${jumlah}</b></button>`
            )
            .join("")}
        </div>

        ${
          tampil.length === 0
            ? `<div class="kosong">
                 <h3>${semua.length === 0 ? "Belum ada laporan masuk" : "Tidak ada laporan pada saringan ini"}</h3>
                 <p>${
                   semua.length === 0
                     ? "Begitu siswa mengirim laporan, datanya muncul di sini dengan status Menunggu verifikasi."
                     : "Coba pilih saringan lain untuk melihat laporan dengan status berbeda."
                 }</p>
                 ${
                   semua.length === 0
                     ? `<button class="tombol tombol--garis" type="button" id="muatContoh">Muat 5 laporan contoh (demo)</button>`
                     : ""
                 }
               </div>`
            : `<div class="tabel-bungkus">
                 <table class="tabel">
                   <thead>
                     <tr>
                       <th scope="col">Nomor</th>
                       <th scope="col">Laporan</th>
                       <th scope="col">Lokasi</th>
                       <th scope="col">Prioritas</th>
                       <th scope="col">Status</th>
                       <th scope="col"><span class="visual-saja">Aksi</span></th>
                     </tr>
                   </thead>
                   <tbody>
                     ${tampil
                       .map(
                         (l) => `
                       <tr>
                         <td class="sel-kode">${esc(l.kode)}</td>
                         <td class="sel-judul">${esc(l.judul)}${
                           l.aiVerdict === "ragu" && !l.tersembunyi
                             ? ` <span title="${esc(l.aiAlasan)}" style="font-size:11px;padding:2px 8px;border-radius:99px;background:#fdf3e1;color:#b7791f;white-space:nowrap">Perlu dicek (AI)</span>`
                             : ""
                         }<small>${esc(namaKategori(l.kategoriId))} · ${esc(relatif(l.dibuat))}</small></td>
                         <td>${esc(l.lokasi)}</td>
                         <td>${
                           l.prioritas
                             ? `<span class="prioritas" data-tingkat="${esc(l.prioritas)}"><b>${esc(PRIORITAS[l.prioritas].label)}</b></span>`
                             : `<span style="color:var(--tinta-lembut)">-</span>`
                         }</td>
                         <td>${statusPil(l.status)}</td>
                         <td>${
                           l.tersembunyi
                             ? `<button class="tombol tombol--garis tombol--kecil" type="button" data-pulihkan="${esc(l.kode)}" title="${esc(l.aiAlasan || "")}">Pulihkan</button>`
                             : `<button class="tombol tombol--garis tombol--kecil" type="button" data-tindak="${esc(l.kode)}">Periksa</button>`
                         }</td>
                       </tr>`
                       )
                       .join("")}
                   </tbody>
                 </table>
               </div>`
        }
      </div>
    </section>`;

  akar.querySelectorAll("[data-saring]").forEach((tombol) => {
    tombol.addEventListener("click", () => {
      saringAktif = tombol.dataset.saring;
      halamanPetugas();
    });
  });
  akar.querySelectorAll("[data-tindak]").forEach((tombol) => {
    tombol.addEventListener("click", () => bukaTindakan(tombol.dataset.tindak));
  });
  akar.querySelectorAll("[data-pulihkan]").forEach((tombol) => {
    tombol.addEventListener("click", async () => {
      if (!confirm("Pulihkan laporan ini dan cabut peringatan pelapornya?")) return;
      tombol.disabled = true;
      const hasil = await Store.pulihkan(tombol.dataset.pulihkan);
      if (!hasil.ok) {
        toast(hasil.pesan, "galat");
        tombol.disabled = false;
        return;
      }
      toast("Laporan dipulihkan dan peringatan dicabut.");
      halamanPetugas();
    });
  });
  const muat = document.querySelector("#muatContoh");
  if (muat) {
    muat.addEventListener("click", async () => {
      muat.disabled = true;
      muat.textContent = "Membuat laporan contoh...";
      const hasil = await Store.muatContoh();
      if (!hasil.ok) {
        toast(hasil.pesan, "galat");
        muat.disabled = false;
        return;
      }
      toast("5 laporan contoh dimuat untuk demo.");
      halamanPetugas();
    });
  }
}

/* ---------- Halaman: rekap ---------------------------------------------- */

function halamanRekap() {
  const sesi = Store.sesi();
  if (!sesi || sesi.peran !== "petugas") {
    location.hash = "#/masuk";
    return;
  }
  const semua = Store.semuaLaporan();
  const r = Store.ringkasan();
  const perKategori = Store.kategori().map((k) => ({
    nama: k.nama,
    jumlah: semua.filter((l) => l.kategoriId === k.id).length,
  }));
  const perLokasi = {};
  semua.forEach((l) => {
    perLokasi[l.lokasi] = (perLokasi[l.lokasi] || 0) + 1;
  });
  const lokasiUrut = Object.entries(perLokasi).sort((a, b) => b[1] - a[1]);
  const maks = Math.max(1, ...perKategori.map((k) => k.jumlah), ...lokasiUrut.map((l) => l[1]));

  akar.innerHTML = `
    <section class="halaman">
      <div class="bungkus">
        <p style="margin-bottom:18px"><a href="#/petugas">Kembali ke dasbor</a></p>
        <div class="halaman__kepala">
          <div>
            <h1>Rekap laporan</h1>
            <p>Dihitung dari ${semua.length} laporan yang tersimpan di perangkat ini. Belum ada server, jadi angkanya mengikuti browser yang kamu pakai.</p>
          </div>
        </div>

        ${
          semua.length === 0
            ? `<div class="kosong">
                 <h3>Belum ada data untuk direkap</h3>
                 <p>Rekap akan terisi setelah ada laporan yang masuk.</p>
                 <a class="tombol tombol--garis" href="#/petugas">Kembali ke dasbor</a>
               </div>`
            : `
          <div class="rekap">
            <div class="rekap__sel"><b>${r.total}</b><span>Total laporan</span></div>
            <div class="rekap__sel"><b>${r.selesai}</b><span>Selesai</span></div>
            <div class="rekap__sel"><b>${r.diproses}</b><span>Diproses</span></div>
            <div class="rekap__sel"><b>${r.ditolak}</b><span>Ditolak</span></div>
          </div>

          <h2 style="font-size:19px;margin-bottom:16px">Laporan per kategori</h2>
          <div class="batang">
            ${perKategori
              .map(
                (k) => `
              <div class="batang__baris">
                <span>${esc(k.nama)}</span>
                <span class="batang__jalur"><span class="batang__isi" style="width:${Math.round((k.jumlah / maks) * 100)}%"></span></span>
                <span class="batang__angka">${k.jumlah}</span>
              </div>`
              )
              .join("")}
          </div>

          <h2 style="font-size:19px;margin:38px 0 16px">Laporan per lokasi</h2>
          ${
            lokasiUrut.length === 0
              ? `<p class="pimpin">Belum ada lokasi yang tercatat.</p>`
              : `<div class="batang">
                  ${lokasiUrut
                    .map(
                      ([nama, jumlah]) => `
                    <div class="batang__baris">
                      <span>${esc(nama)}</span>
                      <span class="batang__jalur"><span class="batang__isi" style="width:${Math.round((jumlah / maks) * 100)}%"></span></span>
                      <span class="batang__angka">${jumlah}</span>
                    </div>`
                    )
                    .join("")}
                 </div>`
          }`
        }
      </div>
    </section>`;
}

/* ---------- Halaman: kategori dan lokasi -------------------------------- */

function halamanKategori() {
  const sesi = Store.sesi();
  if (!sesi || sesi.peran !== "petugas") {
    location.hash = "#/masuk";
    return;
  }

  const gambar = () => {
    akar.innerHTML = `
      <section class="halaman">
        <div class="bungkus">
          <p style="margin-bottom:18px"><a href="#/petugas">Kembali ke dasbor</a></p>
          <div class="halaman__kepala">
            <div>
              <h1>Kategori dan lokasi</h1>
              <p>Dipakai sebagai pilihan saat siswa mengirim laporan. Kategori yang sudah dipakai laporan tidak bisa dihapus.</p>
            </div>
          </div>
          <div class="dua-kolom">
            <div>
              <h2 style="font-size:19px;margin-bottom:14px">Kategori fasilitas</h2>
              <div class="kategori">
                ${Store.kategori()
                  .map(
                    (k) => `
                  <div class="kategori__baris" style="grid-template-columns:minmax(0,1fr) auto">
                    <div>
                      <div class="kategori__nama">${esc(k.nama)}</div>
                      <div class="kategori__contoh">${esc(k.contoh)}</div>
                    </div>
                    <button class="tombol tombol--teks tombol--kecil" type="button" data-hapus-kategori="${esc(k.id)}">Hapus</button>
                  </div>`
                  )
                  .join("")}
              </div>
              <form class="formulir" id="formKategori" novalidate style="margin-top:24px">
                <div class="medan__baris">
                  <div class="medan">
                    <label for="namaKategori">Kategori baru</label>
                    <input type="text" id="namaKategori" maxlength="40" placeholder="Contoh: Gorden kelas" />
                    <p class="medan__galat" id="galatKategoriBaru" role="alert"></p>
                  </div>
                  <div class="medan">
                    <label for="contohKategori">Contoh kerusakan</label>
                    <input type="text" id="contohKategori" maxlength="80" placeholder="Contoh: rel lepas, kain sobek" />
                  </div>
                </div>
                <div class="formulir__aksi">
                  <button class="tombol tombol--utama tombol--kecil" type="submit">Tambah kategori</button>
                </div>
              </form>
            </div>
            <div>
              <h2 style="font-size:19px;margin-bottom:14px">Lokasi</h2>
              <div class="kategori">
                ${Store.lokasi()
                  .map(
                    (l) => `
                  <div class="kategori__baris" style="grid-template-columns:minmax(0,1fr) auto">
                    <div class="kategori__nama">${esc(l)}</div>
                    <button class="tombol tombol--teks tombol--kecil" type="button" data-hapus-lokasi="${esc(l)}">Hapus</button>
                  </div>`
                  )
                  .join("")}
              </div>
              <form class="formulir" id="formLokasi" novalidate style="margin-top:24px">
                <div class="medan">
                  <label for="namaLokasi">Lokasi baru</label>
                  <input type="text" id="namaLokasi" maxlength="50" placeholder="Contoh: Ruang OSIS" />
                  <p class="medan__galat" id="galatLokasiBaru" role="alert"></p>
                </div>
                <div class="formulir__aksi">
                  <button class="tombol tombol--utama tombol--kecil" type="submit">Tambah lokasi</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </section>`;

    akar.querySelectorAll("[data-hapus-kategori]").forEach((b) => {
      b.addEventListener("click", async () => {
        const hasil = await Store.hapusKategori(b.dataset.hapusKategori);
        if (!hasil.ok) {
          toast(hasil.pesan, "galat");
          return;
        }
        toast("Kategori dihapus.");
        gambar();
      });
    });
    akar.querySelectorAll("[data-hapus-lokasi]").forEach((b) => {
      b.addEventListener("click", async () => {
        const hasil = await Store.hapusLokasi(b.dataset.hapusLokasi);
        if (!hasil.ok) {
          toast(hasil.pesan, "galat");
          return;
        }
        toast("Lokasi dihapus.");
        gambar();
      });
    });

    document.querySelector("#formKategori").addEventListener("submit", async (e) => {
      e.preventDefault();
      const nama = document.querySelector("#namaKategori");
      const contoh = document.querySelector("#contohKategori");
      const galat = document.querySelector("#galatKategoriBaru");
      if (nama.value.trim().length < 3) {
        galat.textContent = "Nama kategori minimal 3 karakter.";
        galat.classList.add("tampil");
        nama.setAttribute("aria-invalid", "true");
        nama.focus();
        return;
      }
      const hasil = await Store.tambahKategori(nama.value, contoh.value);
      if (!hasil.ok) {
        galat.textContent = hasil.pesan;
        galat.classList.add("tampil");
        nama.setAttribute("aria-invalid", "true");
        nama.focus();
        return;
      }
      toast("Kategori ditambahkan.");
      gambar();
    });

    document.querySelector("#formLokasi").addEventListener("submit", async (e) => {
      e.preventDefault();
      const nama = document.querySelector("#namaLokasi");
      const galat = document.querySelector("#galatLokasiBaru");
      if (nama.value.trim().length < 3) {
        galat.textContent = "Nama lokasi minimal 3 karakter.";
        galat.classList.add("tampil");
        nama.setAttribute("aria-invalid", "true");
        nama.focus();
        return;
      }
      const hasil = await Store.tambahLokasi(nama.value);
      if (!hasil.ok) {
        galat.textContent = hasil.pesan;
        galat.classList.add("tampil");
        nama.setAttribute("aria-invalid", "true");
        nama.focus();
        return;
      }
      toast("Lokasi ditambahkan.");
      gambar();
    });
  };

  gambar();
}

/* ---------- Router ------------------------------------------------------- */

const judulHalaman = {
  "/": "FasTanggap · Pelaporan Kerusakan Fasilitas Sekolah",
  "/lacak": "Lacak laporan · FasTanggap",
  "/masuk": "Masuk · FasTanggap",
  "/daftar": "Daftar akun · FasTanggap",
  "/atur-sandi": "Buat kata sandi · FasTanggap",
  "/lapor": "Buat laporan · FasTanggap",
  "/laporan": "Laporan saya · FasTanggap",
  "/petugas": "Dasbor petugas · FasTanggap",
  "/petugas/rekap": "Rekap laporan · FasTanggap",
  "/petugas/kategori": "Kategori dan lokasi · FasTanggap",
};

let nomorRute = 0;

async function gambarRute() {
  const mentah = location.hash.replace(/^#/, "") || "/";
  const [jalur, kueri] = mentah.split("?");
  const nomor = ++nomorRute;
  await Store.segarkan(jalur);
  if (nomor !== nomorRute) return; // pengguna sudah pindah halaman lagi
  gambarAksi();
  const bagian = jalur.split("/").filter(Boolean);
  const parameter = new URLSearchParams(kueri || "");
  // Akun baru dari halaman Daftar wajib membuat kata sandi dulu.
  const sesiKini = Store.sesi();
  if (sesiKini && sesiKini.perluSandi && jalur !== "/atur-sandi") {
    location.hash = "#/atur-sandi";
    return;
  }

  if (bagian[0] === "laporan" && bagian[1]) {
    halamanDetail(decodeURIComponent(bagian[1]), parameter.get("baru") === "1");
    document.title = "Detail laporan · FasTanggap";
    tandaiRute("/laporan");
    return;
  }

  switch (jalur) {
    case "/":
      halamanBeranda(parameter);
      break;
    case "/daftar":
      halamanDaftar();
      break;
    case "/atur-sandi":
      halamanAturSandi();
      break;
    case "/lacak":
      halamanLacak();
      break;
    case "/masuk":
      halamanMasuk();
      break;
    case "/lapor": {
      halamanLapor();
      const pilih = document.querySelector("#kategori");
      if (pilih && parameter.get("kategori")) pilih.value = parameter.get("kategori");
      break;
    }
    case "/laporan":
      halamanLaporanSaya();
      break;
    case "/petugas":
      halamanPetugas();
      break;
    case "/petugas/rekap":
      halamanRekap();
      break;
    case "/petugas/kategori":
      halamanKategori();
      break;
    default:
      halamanBeranda();
      document.title = judulHalaman["/"];
      tandaiRute("/");
      return;
  }
  document.title = judulHalaman[jalur] || judulHalaman["/"];
  tandaiRute(jalur);
}

/* Halaman dalam: judul dipindah ke spanduk merah dengan remah navigasi. */
function pasangSpanduk() {
  const bagian = akar.querySelector(".halaman");
  if (!bagian || bagian.querySelector(".spanduk-halaman")) return;
  const kepala = bagian.querySelector(".halaman__kepala");
  if (!kepala) return;
  const label = document.title.split(" · ")[0];
  const spanduk = document.createElement("div");
  spanduk.className = "spanduk-halaman";
  spanduk.innerHTML = `<div class="bungkus"><nav class="remah" aria-label="Lokasi halaman"><a href="#/">Beranda</a><span aria-hidden="true">/</span><span>${esc(label)}</span></nav></div>`;
  spanduk.querySelector(".bungkus").appendChild(kepala);
  bagian.prepend(spanduk);
}
new MutationObserver(pasangSpanduk).observe(akar, { childList: true });

window.addEventListener("hashchange", () => {
  gambarRute();
  window.gulirKe(0, { langsung: true });
});

// Layar pembuka turun ke bawah setelah data siap (minimal tampil sebentar supaya animasinya terlihat).
function tutupPembuka() {
  const el = document.getElementById("layarMuat");
  if (!el) return;
  el.classList.add("selesai");
  el.setAttribute("aria-hidden", "true");
  setTimeout(() => el.remove(), 800);
}

sedangMemuat();
const minimalPembuka = new Promise((r) => setTimeout(r, 1300));
Store.siapkan()
  .catch((galat) => console.warn("[FasTanggap] gagal menyiapkan data", galat))
  .then(() => {
    const g = Store.hasilLink;
    if (g && g.ok) {
      Store.hasilLink = null;
      location.hash = g.pengguna.perluSandi ? "#/atur-sandi" : g.pengguna.peran === "petugas" ? "#/petugas" : "#/laporan";
      setTimeout(() => toast(`Selamat datang, ${g.pengguna.nama}.`), 1400);
    } else if (g && !g.ok && location.hash !== "#/masuk") {
      location.hash = "#/masuk";
    }
    gambarAksi();
    gambarRute();
    return minimalPembuka;
  })
  .then(tutupPembuka);
// Pengaman: jangan pernah terjebak di layar pembuka.
setTimeout(tutupPembuka, 9000);
