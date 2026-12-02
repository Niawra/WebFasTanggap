# FasTanggap

Website dan sistem pelaporan kerusakan fasilitas sekolah untuk **SMK Telkom Purwokerto**. Siswa dapat mengirim laporan kerusakan fasilitas secara cepat (lengkap dengan foto dan bantuan asisten AI), petugas sarana dapat memeriksa serta menindaklanjuti laporan secara terstruktur, dan status penanganan dapat dipantau secara transparan hingga selesai.

> Dibuat untuk memenuhi tugas **Pemodelan Sistem** (Use Case Diagram & Activity Diagram) dan pengembangan aplikasi, **Kelas XI PPLG 4 — SMK Telkom Purwokerto**.

---

## Daftar Isi

- [Identitas Kelompok & Pembagian Peran](#identitas-kelompok--pembagian-peran)
- [Deskripsi Aplikasi](#deskripsi-aplikasi)
- [Fitur Utama](#fitur-utama)
- [Teknologi yang Digunakan](#teknologi-yang-digunakan)
- [Struktur Direktori](#struktur-direktori)
- [Prasyarat](#prasyarat)
- [Cara Instalasi dan Menjalankan Aplikasi](#cara-instalasi-dan-menjalankan-aplikasi)
- [Pengujian (Testing)](#pengujian-testing)
- [Endpoint API Backend](#endpoint-api-backend)
- [Alur Penggunaan & Pemetaan UML](#alur-penggunaan--pemetaan-uml)
- [Deployment & Panduan Tambahan](#deployment--panduan-tambahan)
- [Batasan & Catatan](#batasan--catatan)

---

## Identitas Kelompok & Pembagian Peran

> **Catatan Template:** Silakan ganti data dummy di bawah ini (`[Nama Anggota ...]`, `[NIS]`, `@username`, dan pembagian peran) sesuai identitas kelompok masing-masing.

- **Nama Kelompok:** `[Nama Kelompok / Tim FasTanggap]`
- **Kelas:** `[XI PPLG 4]`
- **Mata Pelajaran:** `[Pemodelan Sistem / Proyek Perangkat Lunak]`
- **Sekolah:** SMK Telkom Purwokerto

| No | Nama Lengkap | NIS / Absen | Akun GitHub | Peran Utama | Pembagian Tugas & Tanggung Jawab |
|---|---|---|---|---|---|
| 1 | `[Nama Anggota 1]` | `[NIS / No. Absen]` | `[@username1]` | **Project Lead & Frontend Web** | Menyusun arsitektur aplikasi, mengembangkan antarmuka portal web (`index.html`, `assets/css/`, `assets/js/app.js`), animasi & figur isometrik, serta koordinasi tim. |
| 2 | `[Nama Anggota 2]` | `[NIS / No. Absen]` | `[@username2]` | **Backend & Integrasi AI (TanggapAI)** | Mengembangkan server Express (`server/`), endpoint `/api/chat` & `/api/verifikasi-laporan`, integrasi provider AI (Groq/Gemini/OpenAI), serta rate limiting & keamanan API. |
| 3 | `[Nama Anggota 3]` | `[NIS / No. Absen]` | `[@username3]` | **Database (Supabase) & Notifikasi** | Merancang skema database & RLS (`supabase/migrasi-*.sql`), manajemen autentikasi & storage foto, serta integrasi notifikasi WhatsApp (`kabari-wa`). |
| 4 | `[Nama Anggota 4]` | `[NIS / No. Absen]` | `[@username4]` | **Mobile Android, UI/UX & Dokumentasi** | Mengembangkan aplikasi pendamping Android (`android/`), penyusunan sistem desain (`DESIGN.md`), pengujian alur aplikasi, serta penyusunan laporan & `README.md`. |

---

## Deskripsi Aplikasi

**FasTanggap** adalah sistem pelaporan kerusakan fasilitas sekolah yang menjembatani komunikasi antara siswa (pelapor) dan petugas sarana prasarana sekolah.

Aplikasi ini dirancang agar siswa dapat melaporkan kerusakan fasilitas (seperti meja, kursi, proyektor, AC, jaringan, atau sanitasi) langsung dari browser maupun perangkat mobile dengan kode pelacakan unik (format `FT-YYMM-NNN`). Di sisi lain, petugas memiliki dasbor khusus untuk memverifikasi laporan, menentukan prioritas, memperbarui status penanganan, menambahkan catatan tindak lanjut, serta melihat rekap data.

Selain portal web utama, repositori ini juga dilengkapi:
1. **TanggapAI (Asisten Cerdas):** Chatbot berbasis AI untuk membantu siswa menyusun draf laporan serta melakukan verifikasi awal laporan secara otomatis.
2. **Aplikasi Android (`android/`):** Aplikasi native berbasis Kotlin & Jetpack Compose yang terhubung ke database Supabase yang sama.
3. **Notifikasi WhatsApp (`supabase/functions/kabari-wa`):** Edge Function opsional untuk mengirim pemberitahuan ke petugas/pelapor melalui OpenWA.

---

## Fitur Utama

### Untuk Siswa / Pelapor
- **Registrasi & Login (`#/daftar`, `#/masuk`):** Akun siswa berbasis email melalui Supabase Auth.
- **Buat Laporan Kerusakan (`#/lapor`):** Mengisi kategori, lokasi, judul, deskripsi, dan lampiran foto (foto otomatis diperkecil di browser hingga maks. `1000 px` sebelum diunggah).
- **Lacak Laporan Publik (`#/lacak`):** Memantau progres laporan tanpa harus login cukup dengan memasukkan nomor laporan (mis. `FT-2611-001`), tanpa mengekspos identitas pelapor.
- **Riwayat Laporan Saya (`#/laporan`):** Melihat daftar laporan pribadi beserta detail garis waktu (timeline) perubahan status dan chat dengan petugas.
- **Asisten TanggapAI:** Membantu menjawab pertanyaan seputar pelaporan dan membuat draf laporan secara interaktif.

### Untuk Petugas Sarana
- **Dasbor Petugas (`#/petugas`):** Melihat seluruh laporan masuk, menyaring berdasarkan status (`Menunggu verifikasi`, `Diproses`, `Selesai`, `Ditolak`), dan mengambil/mengklaim tugas.
- **Verifikasi & Tindak Lanjut:** Menetapkan prioritas, memperbarui status penanganan, dan menulis catatan tindak lanjut (minimal 5 karakter).
- **Verifikasi Otomatis AI (`/api/verifikasi-laporan`):** Menilai kelayakan laporan yang masuk (`valid`, `ragu`, `asal`) untuk membantu menyaring laporan spam/asal-asalan.
- **Kelola Kategori & Lokasi (`#/petugas/kategori`):** Menambah atau mengelola daftar kategori kerusakan dan lokasi ruangan/fasilitas.
- **Rekap Laporan (`#/petugas/rekap`):** Melihat ringkasan statistik laporan.
- **Data Demo:** Tersedia tombol **Muat 5 laporan contoh (demo)** di dasbor petugas untuk keperluan uji coba cepat.

---

## Teknologi yang Digunakan

- **Frontend Web:** HTML5, CSS3, Vanilla JavaScript (ES Modules), Three.js (`three@0.169.0`), Google Fonts (`Poppins` & `Roboto`).
- **Backend API:** Node.js (`>= 20`), Express (`^4.21.2`), Helmet, CORS, `express-rate-limit`, `dotenv`.
- **AI Provider (TanggapAI):** Groq (via OpenAI SDK compatibility), Google Gemini (`@google/genai`), dan OpenAI (`openai`).
- **Database, Auth & Storage:** Supabase (PostgreSQL, Row Level Security / RLS, Storage bucket `report-photos`, Realtime, Edge Functions).
- **Aplikasi Mobile (Opsional):** Kotlin, Jetpack Compose, Gradle `9.5`, Android Gradle Plugin `9.3.2`.
- **Deployment:** Vercel (`vercel.json`, `api/index.js`) dan Render (`render.yaml`).

---

## Struktur Direktori

```text
WebFasTanggap/
├── index.html                  # Kerangka utama halaman web (SPA hash routing)
├── package.json                # Konfigurasi dependency root (untuk deploy Vercel)
├── vercel.json                 # Konfigurasi routing & serverless function Vercel
├── render.yaml                 # Blueprint deployment untuk Render
├── DEPLOY.md                   # Panduan deploy ke Vercel + Groq
├── DESIGN.md                   # Panduan visual (palet warna, tipografi, komponen)
├── api/
│   └── index.js                # Entry point serverless Vercel yang meneruskan ke server/
├── assets/
│   ├── css/                    # Stylesheet (style.css, portal.css, tanggap-ai.css, auth.css, dll.)
│   └── js/                     # Logika frontend (config.js, store.js, app.js, tanggap-ai.js, dll.)
├── figure/
│   ├── build.mjs               # Script pembangun figur isometrik
│   ├── triage.html             # Hasil build figur isometrik (dimuat lewat iframe)
│   └── kit/                    # Aset & kit gambar isometrik
├── server/
│   ├── server.js               # Server Express (menyajikan API & frontend statis)
│   ├── package.json            # Dependency & script backend TanggapAI
│   ├── .env.example            # Template variabel lingkungan backend
│   ├── prompts/                # System prompt & pembentuk draf laporan AI
│   ├── routes/                 # Endpoint health, chat, dan verifikasi-laporan
│   ├── services/               # Integrasi Supabase & abstraksi provider AI
│   └── test_*.mjs              # Kumpulan skrip pengujian backend
├── supabase/
│   ├── migrasi-website.sql     # Kode laporan FT-YYMM-NNN, fungsi lacak_laporan() & ringkasan_publik()
│   ├── migrasi-akun.sql        # Trigger auto_confirm_email (mode demo) & setup akun petugas
│   ├── migrasi-aplikasi.sql    # Kolom WhatsApp, fungsi ambil_tugas(), & dukungan realtime
│   ├── migrasi-chat.sql        # Tabel report_messages & policy RLS chat laporan
│   ├── migrasi-verifikasi.sql  # Kolom verifikasi AI & tabel report_warnings
│   ├── README-WA.md            # Panduan setup notifikasi WhatsApp via OpenWA
│   └── functions/kabari-wa/    # Supabase Edge Function untuk notifikasi WhatsApp
└── android/
    ├── README.md               # Panduan aplikasi Android FasTanggap
    └── app/                    # Source code Kotlin / Jetpack Compose
```

---

## Prasyarat

Sebelum melakukan instalasi, pastikan perangkat Anda memiliki:

1. **Git** untuk meng-clone repository.
2. **Node.js versi 20 atau lebih baru** beserta **npm** (wajib untuk menjalankan backend TanggapAI dan membangun figur).
3. **Python 3** (opsional, hanya jika ingin menjalankan frontend statis secara terpisah tanpa backend Node.js).
4. **Akun Supabase** dan **API Key AI** (disarankan **Groq API Key** gratis dari [console.groq.com](https://console.groq.com/), atau Gemini / OpenAI API Key).
5. **Android Studio** (opsional, hanya jika ingin membuka dan menjalankan proyek di folder `android/`).

---

## Cara Instalasi dan Menjalankan Aplikasi

### 1. Clone Repository

```bash
git clone <url-repository-anda>
cd WebFasTanggap
```

### 2. Konfigurasi Database Supabase

Jika Anda menggunakan project Supabase baru/sendiri:
1. Buka dashboard **Supabase** → masuk ke menu **SQL Editor**.
2. Jalankan skrip SQL di folder `supabase/` secara berurutan sesuai kebutuhan:
   - `supabase/migrasi-website.sql`
   - `supabase/migrasi-akun.sql`
   - `supabase/migrasi-aplikasi.sql`
   - `supabase/migrasi-chat.sql`
   - `supabase/migrasi-verifikasi.sql`
3. Perbarui `url` dan `anonKey` pada file `assets/js/config.js` dengan kredensial project Supabase Anda.

> Jika Anda menggunakan database demo yang sudah terpasang di `assets/js/config.js`, pastikan `SUPABASE_URL` dan `SUPABASE_ANON_KEY` pada file `.env` backend sesuai.

### 3. Instalasi & Menjalankan Backend + Website (Mode Lengkap)

Server Express di folder `server/` sudah dikonfigurasi untuk melayani endpoint API (`/api/*`) sekaligus menyajikan file website statis (`index.html`, `assets/`, `figure/`).

1. Masuk ke folder `server` dan pasang dependency:

   ```bash
   cd server
   npm install
   ```

2. Buat file `.env` dari template `.env.example`:

   - **Windows (PowerShell / CMD):**
     ```powershell
     copy .env.example .env
     ```
   - **macOS / Linux / Git Bash:**
     ```bash
     cp .env.example .env
     ```

3. Buka `server/.env` dan isi minimal variabel berikut:

   ```env
   PORT=5001
   NODE_ENV=development
   AI_PROVIDER=groq
   GROQ_API_KEY=isi_api_key_groq_anda
   GROQ_MODEL=openai/gpt-oss-120b
   SUPABASE_URL=https://gaxykcqqhsdigeviqosl.supabase.co
   SUPABASE_ANON_KEY=isi_anon_key_supabase_anda
   ```

   > Anda juga dapat mengganti `AI_PROVIDER` ke `gemini` atau `openai` dengan mengisi `GEMINI_API_KEY` atau `OPENAI_API_KEY`.

4. Jalankan server:

   ```bash
   # Mode development (auto-reload saat file berubah)
   npm run dev

   # Atau mode standar
   npm start
   ```

5. Buka browser dan akses:
   - **Aplikasi Web:** `http://localhost:5001`
   - **Cek Kesehatan Server:** `http://localhost:5001/api/health`

### 4. Alternatif: Menjalankan Frontend Statis Saja (Tanpa Backend AI)

Jika Anda hanya ingin menguji tampilan website dan fitur pelaporan Supabase tanpa menjalankan server Node.js/TanggapAI, jalankan server statis dari folder root repository:

```bash
python -m http.server 8000
```

Lalu buka `http://localhost:8000` di browser.  
*(Catatan: Fitur chatbot TanggapAI dan verifikasi laporan AI membutuhkan backend `server/` agar aktif.)*

### 5. (Opsional) Membangun Ulang Figur Isometrik

Jika Anda mengubah aset pada folder `figure/`:

```bash
cd figure
node build.mjs
```

### 6. (Opsional) Menjalankan Aplikasi Android

1. Buka **Android Studio** → pilih **Open** → arahkan ke folder `android/`.
2. Tunggu proses Gradle sync selesai.
3. Pilih emulator atau perangkat Android, lalu klik **Run ▶**.
4. Detail lebih lanjut tersedia di [android/README.md](android/README.md).

---

## Pengujian (Testing)

Untuk menjalankan seluruh rangkaian pengujian backend (`test_ai_abstraction.mjs`, `test_chat_route.mjs`, `test_health.mjs`, `test_rate_limit.mjs`, `test_supabase_auth.mjs`, dll.):

```bash
cd server
npm test
```

---

## Endpoint API Backend

| Method | Endpoint | Deskripsi |
|---|---|---|
| `GET` | `/api/health` | Memeriksa status kesehatan server, uptime, dan daftar provider AI aktif. |
| `POST` | `/api/chat` | Endpoint chatbot **TanggapAI** (dilengkapi rate limiter: 20 pesan/15 menit untuk tamu, 100 pesan/15 menit untuk pengguna login). |
| `POST` | `/api/verifikasi-laporan` | Meminta AI menilai kelayakan laporan baru (`valid`, `ragu`, `asal`) berdasarkan token pengguna Supabase. |

---

## Alur Penggunaan & Pemetaan UML

### Alur Utama Aplikasi
1. **Siswa** masuk (`#/masuk`) atau mendaftar (`#/daftar`), lalu membuka **Buat laporan** (`#/lapor`), memilih kategori & lokasi, mengisi judul/deskripsi, serta mengunggah foto (opsional).
2. Sistem menyimpan laporan dengan status **Menunggu verifikasi** dan menerbitkan kode unik seperti `FT-2611-001`. Backend juga dapat menjalankan verifikasi AI awal.
3. Siapa saja dapat membuka **Lacak laporan** (`#/lacak`) tanpa login menggunakan kode laporan untuk memantau progresnya.
4. **Petugas** membuka dasbor (`#/petugas`), menyaring laporan menurut status, dan menekan **Periksa** / mengambil tugas.
5. Petugas memperbarui status menjadi **Diproses**, **Selesai**, atau **Ditolak**, menentukan prioritas, dan mengisi catatan tindak lanjut.
6. Setiap perubahan tercatat di riwayat laporan dan dapat langsung dibaca oleh pelapor.

### Pemetaan Use Case Diagram ke Website

| Use Case di Dokumen UML | Implementasi di Website |
|---|---|
| Login | `#/masuk` (satu formulir untuk siswa dan petugas) |
| Mengajukan Laporan Kerusakan | `#/lapor` |
| Melampirkan Foto *(extend, opsional)* | Kolom unggah di formulir (gambar diperkecil ke maks. `1000 px`) |
| Melihat Riwayat Laporan | `#/laporan` |
| Melihat Status Laporan | `#/lacak` dan halaman detail laporan |
| Melihat Daftar Laporan | `#/petugas` |
| Memverifikasi Laporan | Tombol **Periksa** di dasbor petugas |
| Memperbarui Status Penanganan | Formulir tindak lanjut di dalam dialog pemeriksaan |
| Menambahkan Catatan Tindak Lanjut | Kolom catatan (wajib diisi minimal 5 karakter) |
| Mengelola Kategori dan Lokasi | `#/petugas/kategori` |
| Melihat Rekap Laporan | `#/petugas/rekap` |

**Activity Diagram** divisualisasikan secara interaktif sebagai figur isometrik pada bagian **Bagaimana satu laporan bergerak** di halaman beranda: kartu laporan melewati gerbang pemeriksaan, berhenti di dial prioritas, lalu mendapat cap selesai (atau disisihkan ke bak jika ditolak).

---

## Deployment & Panduan Tambahan

- **Deploy ke Vercel + Groq:** Lihat panduan lengkap di [DEPLOY.md](DEPLOY.md).
- **Notifikasi WhatsApp (OpenWA):** Lihat panduan instalasi Docker, Cloudflare Tunnel, dan Edge Function di [supabase/README-WA.md](supabase/README-WA.md).
- **Panduan Visual & UI:** Lihat token warna, tipografi, dan prinsip desain di [DESIGN.md](DESIGN.md).

---

## Batasan & Catatan

- **Mode Demo Autentikasi:** Pada `supabase/migrasi-akun.sql`, konfirmasi email dimatikan menggunakan trigger `auto_confirm_email` agar mudah diuji saat presentasi/tugas. Hapus trigger tersebut sebelum digunakan di lingkungan produksi sebenarnya.
- **Koneksi Internet:** Aplikasi membutuhkan koneksi internet untuk memuat database/autentikasi Supabase, font Google, library Three.js dari CDN, serta panggilan API TanggapAI.
- **Keamanan Kredensial:** Jangan pernah melakukan commit file `server/.env`, API Key AI, atau kredensial akun uji pribadi ke repository publik.
