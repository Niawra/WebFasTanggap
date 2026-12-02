# FasTanggap

Website, backoffice Laravel, dan sistem pelaporan kerusakan fasilitas sekolah untuk **SMK Telkom Purwokerto**. Siswa dapat mengirim laporan kerusakan fasilitas secara cepat (lengkap dengan foto dan bantuan asisten AI), petugas sarana dapat memeriksa serta menindaklanjuti laporan secara terstruktur, dan status penanganan dapat dipantau secara transparan hingga selesai.

> Dibuat untuk memenuhi tugas **Pemodelan Sistem** (ERD 3NF MK-1, Use Case Diagram & Activity Diagram) serta **Pengembangan Aplikasi Web & Backoffice (PSAS MK-3)**, **Kelas XI PPLG 4 — SMK Telkom Purwokerto**.

---

## Daftar Isi

- [Identitas Kelompok & Pembagian Peran](#identitas-kelompok--pembagian-peran)
- [Deskripsi Aplikasi](#deskripsi-aplikasi)
- [Fitur Utama](#fitur-utama)
- [Rancangan Database (ERD 3NF MK-1) & Kolom Teknis](#rancangan-database-erd-3nf-mk-1--kolom-teknis)
- [Implementasi CRUD, Validasi & Autentikasi Session (Laravel PSAS MK-3)](#implementasi-crud-validasi--autentikasi-session-laravel-psas-mk-3)
- [Teknologi yang Digunakan](#teknologi-yang-digunakan)
- [Struktur Direktori](#struktur-direktori)
- [Prasyarat](#prasyarat)
- [Cara Instalasi dan Menjalankan Aplikasi](#cara-instalasi-dan-menjalankan-aplikasi)
- [Data Contoh & Akun Demo](#data-contoh--akun-demo)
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
- **Mata Pelajaran:** `[Pemodelan Sistem / Proyek Perangkat Lunak (MK-1 & MK-3)]`
- **Sekolah:** SMK Telkom Purwokerto

| No | Nama Lengkap | NIS / Absen | Akun GitHub | Peran Utama | Pembagian Tugas & Tanggung Jawab |
|---|---|---|---|---|---|
| 1 | `[Nama Anggota 1]` | `[NIS / No. Absen]` | `[@username1]` | **Project Lead & Frontend Web** | Menyusun arsitektur aplikasi, mengembangkan antarmuka portal web (`index.html`, `assets/css/`, `assets/js/app.js`), animasi & figur isometrik, serta koordinasi tim. |
| 2 | `[Nama Anggota 2]` | `[NIS / No. Absen]` | `[@username2]` | **Backend AI & Backoffice Laravel** | Mengembangkan server Express (`server/`), integrasi TanggapAI (`/api/chat`, `/api/verifikasi-laporan`), serta pengembangan backoffice CRUD & autentikasi Laravel (`laravel/`). |
| 3 | `[Nama Anggota 3]` | `[NIS / No. Absen]` | `[@username3]` | **Database (Supabase & ERD 3NF) & Notifikasi** | Merancang ERD 3NF, skema database, migrasi & RLS (`supabase/migrasi-*.sql`, `laravel/database/migrations/`), serta integrasi notifikasi WhatsApp (`kabari-wa`). |
| 4 | `[Nama Anggota 4]` | `[NIS / No. Absen]` | `[@username4]` | **Mobile Android, UI/UX & Dokumentasi** | Mengembangkan aplikasi pendamping Android (`android/`), penyusunan sistem desain (`DESIGN.md`), pengujian alur aplikasi, serta penyusunan laporan & `README.md`. |

---

## Deskripsi Aplikasi

**FasTanggap** adalah sistem pelaporan kerusakan fasilitas sekolah yang menjembatani komunikasi antara siswa (pelapor) dan petugas sarana prasarana sekolah.

Aplikasi ini terdiri dari beberapa komponen yang terhubung ke satu database **Supabase (PostgreSQL)** yang sama:
1. **Portal Web (`index.html`, `assets/`):** Antarmuka publik dan pelaporan bagi siswa serta dasbor petugas berbasis SPA.
2. **Backoffice Laravel (`laravel/`, Tugas PSAS MK-3):** Aplikasi web berbasis Laravel dengan login session, middleware proteksi halaman backoffice, serta CRUD penuh untuk data master dan laporan kerusakan.
3. **Backend API & TanggapAI (`server/`):** Server Express.js untuk asisten cerdas **TanggapAI** (membantu membuat draf laporan) dan verifikasi laporan otomatis berbasis AI.
4. **Aplikasi Android (`android/`):** Aplikasi native berbasis Kotlin & Jetpack Compose untuk pelaporan dan klaim tugas petugas secara realtime.
5. **Notifikasi WhatsApp (`supabase/functions/kabari-wa`):** Edge Function opsional untuk mengirim pemberitahuan ke petugas/pelapor melalui OpenWA.

---

## Fitur Utama

### Untuk Siswa / Pelapor
- **Registrasi & Login (`#/daftar`, `#/masuk`, & `/login` Laravel):** Akun siswa berbasis email melalui Supabase Auth.
- **Buat Laporan Kerusakan (`#/lapor` & `/reports/create`):** Mengisi kategori, lokasi, judul, deskripsi, dan lampiran foto.
- **Lacak Laporan Publik (`#/lacak`):** Memantau progres laporan tanpa harus login cukup dengan memasukkan nomor laporan (mis. `FT-2611-001`), tanpa mengekspos identitas pelapor.
- **Riwayat Laporan Saya (`#/laporan`):** Melihat daftar laporan pribadi beserta detail garis waktu (timeline) perubahan status dan chat dengan petugas.
- **Asisten TanggapAI:** Membantu menjawab pertanyaan seputar pelaporan dan membuat draf laporan secara interaktif.

### Untuk Petugas Sarana (Backoffice / Admin)
- **Dasbor Petugas (`#/petugas` & `/dashboard` Laravel):** Melihat ringkasan jumlah laporan, menyaring berdasarkan status (`menunggu_verifikasi`, `diproses`, `selesai`, `ditolak`), dan mengambil/mengklaim tugas.
- **Verifikasi & Tindak Lanjut:** Menetapkan prioritas (`rendah`, `sedang`, `tinggi`), memperbarui status penanganan, dan menulis alasan penolakan/catatan tindak lanjut.
- **Verifikasi Otomatis AI (`/api/verifikasi-laporan`):** Menilai kelayakan laporan yang masuk (`valid`, `ragu`, `asal`) untuk membantu menyaring laporan spam/asal-asalan.
- **CRUD Kategori & Lokasi (`#/petugas/kategori` & `/categories`, `/locations` Laravel):** Menambah, mengubah, dan menghapus daftar kategori kerusakan serta lokasi ruangan/fasilitas.
- **Rekap Laporan (`#/petugas/rekap`):** Melihat ringkasan statistik laporan.

---

## Rancangan Database (ERD 3NF MK-1) & Kolom Teknis

Struktur database mengacu pada hasil normalisasi **3NF dari MK-1** (didokumentasikan juga di `laravel/database/migrations/2026_11_20_*` dan diterapkan di Supabase):

### Tabel Fokus CRUD & Relasinya
1. **`categories`** *(Tabel Fokus 1 — Master Kategori)*
   - Kolom: `id` (UUID, PK), `name` (unique), `is_active` (boolean), `created_at`.
2. **`locations`** *(Tabel Fokus 1b — Master Lokasi)*
   - Kolom: `id` (UUID, PK), `name` (unique), `is_active` (boolean), `created_at`.
3. **`reports`** *(Tabel Fokus 2 — Transaksi Laporan, berelasi via Foreign Key)*
   - Kolom utama: `id` (UUID, PK), `title`, `description`, `photo_path`, `status`, `priority`, `rejection_reason`, `verified_at`, `assigned_at`.
   - Foreign Key:
     - `category_id` → `categories.id`
     - `location_id` → `locations.id`
     - `reporter_id` → `profiles.id`
     - `verified_by` → `profiles.id` (nullable)
     - `assigned_to` → `profiles.id` (nullable)
4. **`report_status_history`** *(Riwayat Perubahan Status Laporan)*
   - Kolom: `id` (UUID, PK), `report_id` → `reports.id` (cascade delete), `old_status`, `new_status`, `changed_by` → `profiles.id`, `note`, `created_at`.
5. **`profiles`** *(Tabel Pengguna untuk Login & Profil)*
   - Kolom: `id` (UUID, PK — merujuk ke `auth.users.id` di Supabase Auth), `full_name`, `role` (`siswa` | `petugas`), `class_name`, `student_number`, `created_at`.

### Penjelasan Kolom Teknis
Sesuai ketentuan tugas, kolom teknis yang ditambahkan di luar atribut bisnis inti ERD MK-1 adalah:
- **`created_at` & `updated_at`:** Kolom timestamp pencatatan waktu pembuatan (`created_at` pada `categories`, `locations`, `profiles`, `reports`, `report_status_history`) dan waktu pembaruan terakhir (`updated_at` pada `reports`).
- **`password`:** Disimpan dalam bentuk **hash** oleh sistem autentikasi (`auth.users` pada Supabase Auth dan tabel `users` bawaan Laravel pada SQLite lokal untuk manajemen session), tidak pernah disimpan sebagai teks biasa di tabel `profiles`.
- **Kolom pendukung fitur lanjutan (Web/Android/AI/WA):**
  - `reports.code` (nomor pelacakan unik `FT-YYMM-NNN`), `reports.is_hidden`, `reports.ai_verdict`, `reports.ai_reason` (untuk fitur pelacakan publik & verifikasi otomatis AI).
  - `profiles.phone` & `profiles.warning_count` (untuk notifikasi WhatsApp OpenWA dan pembatasan spam).

---

## Implementasi CRUD, Validasi & Autentikasi Session (Laravel PSAS MK-3)

Folder `laravel/` mengimplementasikan ketentuan backoffice berbasis Laravel:
- **CRUD Kedua Tabel Fokus:**
  - `CategoryController` & `LocationController` (`laravel/resources/views/master/*`) untuk tampil daftar, tambah, ubah, dan hapus kategori/lokasi.
  - `ReportController` (`laravel/resources/views/reports/*`) untuk tampil daftar, tambah, lihat detail, ubah, dan hapus laporan.
  - **Tampilan Relasi & Dropdown Pilihan:** Daftar laporan menampilkan nama kategori, nama lokasi, dan nama pelapor dari tabel relasinya. Pada formulir tambah/ubah laporan (`reports/form.blade.php`), pemilihan `category_id` dan `location_id` menggunakan **daftar pilihan (`<select>` dropdown)**, bukan mengetik ID secara manual.
  - **Validasi Sisi Server & Konfirmasi Hapus:** Seluruh input divalidasi di sisi server menggunakan `$request->validate(...)` di masing-masing controller (`AuthController`, `ReportController`, `CategoryController`, `LocationController`), dan aksi hapus dilengkapi konfirmasi sebelum penghapusan dijalankan.
- **Autentikasi Session & Proteksi Backoffice:**
  - Login (`POST /login` dengan rate limiter `throttle:5,1`) dan Logout (`POST /logout`) menggunakan **session** Laravel (`$request->session()->regenerate()`, `invalidate()`, `regenerateToken()`), dengan `SupabaseUserProvider` (`laravel/app/Auth/SupabaseUserProvider.php`) dan tabel `sessions` pada SQLite lokal.
  - Seluruh halaman backoffice (`/dashboard`, `/reports/*`) dilindungi middleware `auth`, sedangkan manajemen data master (`/categories/*`, `/locations/*`) dilindungi middleware `auth` + `petugas` (`PastikanPetugas.php` di `laravel/routes/web.php`).

---

## Teknologi yang Digunakan

- **Frontend Web:** HTML5, CSS3, Vanilla JavaScript (ES Modules), Three.js (`three@0.169.0`), Google Fonts (`Poppins` & `Roboto`).
- **Backoffice Web (PSAS MK-3):** PHP / Laravel, Blade Templates, SQLite (session lokal), terhubung ke Supabase REST & Auth API.
- **Backend API:** Node.js (`>= 20`), Express (`^4.21.2`), Helmet, CORS, `express-rate-limit`, `dotenv`.
- **AI Provider (TanggapAI):** Groq (via OpenAI SDK compatibility), Google Gemini (`@google/genai`), dan OpenAI (`openai`).
- **Database, Auth & Storage:** Supabase (PostgreSQL, Row Level Security / RLS, Storage bucket `report-photos`, Realtime, Edge Functions).
- **Aplikasi Mobile (Opsional):** Kotlin, Jetpack Compose, Gradle `9.5`, Android Gradle Plugin `9.3.2`.
- **Deployment:** Vercel (`vercel.json`, `api/index.js`) dan Render (`render.yaml`).

---

## Struktur Direktori

```text
WebFasTanggap/
├── index.html                  # Kerangka utama portal web (SPA hash routing)
├── package.json                # Konfigurasi dependency root (untuk deploy Vercel)
├── vercel.json                 # Konfigurasi routing & serverless function Vercel
├── render.yaml                 # Blueprint deployment untuk Render
├── DEPLOY.md                   # Panduan deploy ke Vercel + Groq
├── DESIGN.md                   # Panduan visual (palet warna, tipografi, komponen)
├── api/
│   └── index.js                # Entry point serverless Vercel yang meneruskan ke server/
├── assets/
│   ├── css/                    # Stylesheet portal web
│   └── js/                     # Logika frontend (config.js, store.js, app.js, tanggap-ai.js, dll.)
├── figure/
│   ├── build.mjs               # Script pembangun figur isometrik
│   ├── triage.html             # Hasil build figur isometrik (dimuat lewat iframe)
│   └── kit/                    # Aset & kit gambar isometrik
├── laravel/                    # Aplikasi Backoffice Laravel (Tugas PSAS MK-3)
│   ├── README.md               # Panduan khusus versi Laravel
│   ├── app/Auth/               # SupabaseUserProvider
│   ├── app/Http/Controllers/   # AuthController, DashboardController, ReportController, CategoryController, LocationController
│   ├── app/Http/Middleware/    # PastikanPetugas
│   ├── app/Models/             # Report, Category, Location, Profile, User, SupabaseModel
│   ├── database/migrations/    # Dokumentasi tabel MK-1 (2026_11_20_*) & tabel session Laravel
│   ├── resources/views/        # Halaman login, dashboard, reports, master, layout
│   └── routes/web.php          # Routing & proteksi middleware auth/guest/petugas
├── server/
│   ├── server.js               # Server Express (menyajikan API & frontend statis)
│   ├── package.json            # Dependency & script backend TanggapAI
│   ├── .env.example            # Template variabel lingkungan backend
│   ├── prompts/                # System prompt & pembentuk draf laporan AI
│   ├── routes/                 # Endpoint health, chat, dan verifikasi-laporan
│   ├── services/               # Integrasi Supabase & abstraksi provider AI
│   └── test_*.mjs              # Kumpulan skrip pengujian backend
├── supabase/
│   ├── migrasi-*.sql           # Skrip migrasi SQL Supabase (website, akun, aplikasi, chat, verifikasi, dll.)
│   ├── README-WA.md            # Panduan setup notifikasi WhatsApp via OpenWA
│   └── functions/kabari-wa/    # Supabase Edge Function untuk notifikasi WhatsApp
└── android/
    ├── README.md               # Panduan aplikasi Android FasTanggap
    └── app/                    # Source code Kotlin / Jetpack Compose
```

---

## Prasyarat

1. **Git** untuk meng-clone repository.
2. **Node.js `>= 20`** & **npm** (untuk menjalankan backend TanggapAI dan membangun figur).
3. **PHP & Composer** (untuk menjalankan aplikasi backoffice di folder `laravel/`).
4. **Python 3** (opsional, jika hanya ingin menjalankan frontend statis tanpa backend Node.js).
5. **Akun Supabase** dan **API Key AI** (disarankan **Groq API Key** gratis dari [console.groq.com](https://console.groq.com/), atau Gemini / OpenAI API Key).
6. **Android Studio** (opsional, untuk membuka dan menjalankan proyek di folder `android/`).

---

## Cara Instalasi dan Menjalankan Aplikasi

### 1. Clone Repository

```bash
git clone https://github.com/Niawra/WebFasTanggap.git
cd WebFasTanggap
```

### 2. Konfigurasi Database Supabase

Jika menggunakan project Supabase baru/sendiri:
1. Buka dashboard **Supabase** → masuk ke menu **SQL Editor**.
2. Jalankan skrip SQL di folder `supabase/` (`migrasi-website.sql`, `migrasi-akun.sql`, `migrasi-aplikasi.sql`, `migrasi-chat.sql`, `migrasi-verifikasi.sql`, dan migrasi pendukung lainnya sesuai kebutuhan).
3. Perbarui `url` dan `anonKey` pada file `assets/js/config.js` dengan kredensial project Supabase Anda.

### 3. Menjalankan Backoffice Laravel (`laravel/`)

```bash
cd laravel
composer install
cp .env.example .env       # Di Windows PowerShell/CMD: copy .env.example .env
php artisan key:generate
php artisan migrate        # Membuat tabel session lokal (SQLite)
php artisan serve
```

Isi `SUPABASE_URL` dan `SUPABASE_ANON_KEY` pada `laravel/.env` sesuai nilai di `assets/js/config.js`, lalu buka `http://localhost:8000` dan masuk menggunakan akun petugas/admin demo.

### 4. Menjalankan Backend TanggapAI + Portal Web (`server/`)

Server Express di folder `server/` melayani endpoint API (`/api/*`) sekaligus menyajikan website statis (`index.html`, `assets/`, `figure/`).

```bash
cd server
npm install
cp .env.example .env       # Di Windows PowerShell/CMD: copy .env.example .env
```

Buka `server/.env` dan isi variabel berikut:

```env
PORT=5001
NODE_ENV=development
AI_PROVIDER=groq
GROQ_API_KEY=isi_api_key_groq_anda
GROQ_MODEL=openai/gpt-oss-120b
SUPABASE_URL=https://gaxykcqqhsdigeviqosl.supabase.co
SUPABASE_ANON_KEY=isi_anon_key_supabase_anda
```

Jalankan server:

```bash
npm run dev    # Mode development (auto-reload)
# atau
npm start      # Mode standar
```

Buka di browser:
- **Portal Web:** `http://localhost:5001`
- **Cek Kesehatan API:** `http://localhost:5001/api/health`

### 5. Alternatif: Menjalankan Portal Web Statis Saja (Tanpa Backend AI)

```bash
python -m http.server 8000
```

Lalu buka `http://localhost:8000`. *(Fitur chatbot TanggapAI dan verifikasi AI membutuhkan `server/` agar aktif.)*

### 6. (Opsional) Membangun Figur Isometrik & Menjalankan Android

- **Figur Isometrik:** `cd figure && node build.mjs`
- **Android:** Buka folder `android/` di **Android Studio**, tunggu Gradle sync selesai, lalu klik **Run ▶** (lihat [android/README.md](android/README.md)).

---

## Data Contoh & Akun Demo

- **Akun Admin / Petugas Demo:** `petugas@fastanggap.test` (diaktifkan sebagai role `petugas` melalui `supabase/migrasi-akun.sql`; kata sandi akun uji lokal disimpan di `akun-uji.local.md` yang tidak di-commit ke git).
- **Akun Siswa:** Dapat didaftarkan langsung lewat halaman `#/daftar` pada portal web.
- **Data Contoh:**
  - Aplikasi Laravel dan portal web terhubung ke database Supabase yang sudah berisi data kategori, lokasi, dan laporan contoh.
  - Pada dasbor petugas di portal web tersedia tombol **Muat 5 laporan contoh (demo)** untuk mengisi data uji tambahan.
  - Catatan: `laravel/database/seeders/DatabaseSeeder.php` dibiarkan kosong karena data utama bersumber langsung dari Supabase agar sinkron dengan aplikasi web dan Android. *(Jika untuk keperluan evaluasi lokal/offline dibutuhkan berkas `.sql` atau seeder terpisah berisi minimal 10 baris per tabel fokus, dapat ditambahkan ke `DatabaseSeeder.php` atau file `.sql` di `supabase/`.)*

---

## Pengujian (Testing)

Untuk menjalankan seluruh rangkaian pengujian backend:

```bash
cd server
npm test
```

---

## Endpoint API Backend

| Method | Endpoint | Deskripsi |
|---|---|---|
| `GET` | `/api/health` | Memeriksa status kesehatan server, uptime, dan daftar provider AI aktif. |
| `POST` | `/api/chat` | Endpoint chatbot **TanggapAI** (rate limiter: 20 pesan/15 menit untuk tamu, 100 pesan/15 menit untuk pengguna login). |
| `POST` | `/api/verifikasi-laporan` | Meminta AI menilai kelayakan laporan baru (`valid`, `ragu`, `asal`) berdasarkan token pengguna Supabase. |

---

## Alur Penggunaan & Pemetaan UML

### Alur Utama Aplikasi
1. **Siswa** masuk (`#/masuk`) atau mendaftar (`#/daftar`), lalu membuka **Buat laporan** (`#/lapor`), memilih kategori & lokasi, mengisi judul/deskripsi, serta mengunggah foto (opsional).
2. Sistem menyimpan laporan dengan status **Menunggu verifikasi** (`menunggu_verifikasi`) dan menerbitkan kode unik seperti `FT-2611-001`. Backend juga dapat menjalankan verifikasi AI awal.
3. Siapa saja dapat membuka **Lacak laporan** (`#/lacak`) tanpa login menggunakan kode laporan untuk memantau progresnya.
4. **Petugas** masuk ke dasbor (`#/petugas` atau backoffice Laravel `/dashboard`), menyaring laporan menurut status, dan menekan **Periksa** / mengambil tugas.
5. Petugas memperbarui status menjadi **Diproses**, **Selesai**, atau **Ditolak**, menentukan prioritas, dan mengisi catatan tindak lanjut.
6. Setiap perubahan tercatat di riwayat laporan (`report_status_history`) dan dapat langsung dibaca oleh pelapor.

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
- **Backoffice Laravel (Detail):** Lihat [laravel/README.md](laravel/README.md).
- **Notifikasi WhatsApp (OpenWA):** Lihat panduan instalasi Docker, Cloudflare Tunnel, dan Edge Function di [supabase/README-WA.md](supabase/README-WA.md).
- **Panduan Visual & UI:** Lihat token warna, tipografi, dan prinsip desain di [DESIGN.md](DESIGN.md).

---

## Batasan & Catatan

- **Mode Demo Autentikasi:** Pada `supabase/migrasi-akun.sql`, konfirmasi email dimatikan menggunakan trigger `auto_confirm_email` agar mudah diuji saat presentasi/tugas. Hapus trigger tersebut sebelum digunakan di lingkungan produksi sebenarnya.
- **Koneksi Internet:** Aplikasi membutuhkan koneksi internet untuk memuat database/autentikasi Supabase, font Google, library Three.js dari CDN, serta panggilan API TanggapAI.
- **Keamanan Kredensial:** Jangan pernah melakukan commit file `server/.env`, `laravel/.env`, API Key AI, atau kredensial akun uji pribadi ke repository publik.
