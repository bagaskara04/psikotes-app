# Psikotes-App

**Psikotes-App** adalah aplikasi berbasis web yang dikembangkan untuk membantu perusahaan dalam melaksanakan proses seleksi dan penilaian calon karyawan melalui tes psikologi dan kemampuan dasar secara digital.

Aplikasi ini dirancang untuk mempermudah pengelolaan peserta, penyusunan paket soal, pelaksanaan tes, serta proses evaluasi hasil psikotes oleh tim Human Resources Development (HRD).

Dengan sistem yang terintegrasi, proses administrasi dan penilaian kandidat dapat dilakukan secara lebih terstruktur, efisien, dan terpusat.

## 🚀 Fitur Utama

### 1. Manajemen Kandidat
- Menambahkan dan mengelola data kandidat.
- Mengatur posisi atau jabatan yang dilamar.
- Mengelola data kandidat berdasarkan kebutuhan rekrutmen.
- Menghapus data kandidat dengan konfirmasi.
- Mengelola dan mengimpor data kandidat.

### 2. Manajemen Paket dan Soal
- Membuat dan mengelola paket psikotes.
- Menambahkan, mengubah, dan menghapus soal.
- Mendukung berbagai jenis soal, termasuk pilihan ganda dan DISC.
- Mengatur pilihan jawaban, kunci jawaban, skor, dan urutan soal.
- Mendukung penggunaan gambar pada soal.
- Mengimpor soal dan melakukan pratinjau sebelum digunakan.

### 3. Pelaksanaan Psikotes
Aplikasi menyediakan beberapa jenis tes yang dapat digunakan dalam proses seleksi kandidat, seperti:

- **Tes Numerik** — Mengukur kemampuan kandidat dalam memahami dan mengolah angka.
- **Tes Logika** — Mengukur kemampuan berpikir logis dan analitis.
- **Tes Kepribadian (DISC)** — Membantu mengidentifikasi kecenderungan karakter dan perilaku kandidat.

*Catatan: Bisa menambahkan paket tes sesuai dengan ketentuan.*

### 4. Evaluasi dan Hasil Tes
- Menampilkan hasil pengerjaan tes kandidat.
- Meninjau jawaban kandidat.
- Menampilkan hasil penilaian dalam bentuk laporan psikogram.
- Menyediakan informasi hasil evaluasi untuk membantu HRD dalam proses penilaian kandidat.
- Mendukung pencetakan laporan hasil psikotes.

### 5. Dashboard dan Manajemen Admin
- Dashboard dengan ringkasan statistik.
- Manajemen akun administrator.
- Pengelolaan profil administrator.
- Pengaturan hak akses administrator dan superadmin.
- Manajemen kriteria dan pemeringkatan kandidat.
- Fitur ekspor jawaban kandidat.

## 👥 Hak Akses Pengguna

Aplikasi memiliki dua kelompok pengguna utama:

| Pengguna | Deskripsi |
|---|---|
| Kandidat | Mengakses dan mengerjakan tes psikotes. |
| Admin / HRD | Mengelola kandidat, paket tes, soal, hasil tes, dan proses evaluasi. |
| Superadmin | Memiliki akses administratif tambahan untuk mengelola akun dan administrator. |

## 🛠️ Teknologi yang Digunakan

Aplikasi ini dikembangkan menggunakan beberapa teknologi berikut:

| Teknologi | Kegunaan |
|---|---|
| Next.js | Framework pengembangan aplikasi web. |
| React | Membangun antarmuka pengguna. |
| TypeScript | Menambahkan sistem tipe pada JavaScript. |
| Supabase | Backend, autentikasi, dan database. |
| Tailwind CSS | Styling dan desain antarmuka. |
| Lucide React | Ikon pada antarmuka aplikasi. |

## ⚙️ Instalasi dan Menjalankan Project

### 1. Clone Repository

```bash
git clone https://github.com/bagaskara04/psikotes-app.git
```

### 2. Masuk ke Direktori Project

```bash
cd psikotes-app
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Konfigurasi Environment Variables

Buat file `.env.local` pada direktori utama project dan sesuaikan konfigurasi Supabase dengan project yang digunakan.

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

Sesuaikan nama variabel dan konfigurasi lainnya dengan implementasi pada source code.

### 5. Jalankan Development Server

```bash
npm run dev
```

Buka browser dan akses:

```text
http://localhost:3000
```

## 📁 Struktur Project

Project ini menggunakan struktur aplikasi Next.js. Struktur direktori secara umum mengikuti pembagian halaman, komponen, API, dan konfigurasi backend.

```text
psikotes-app/
├── app/
│   ├── api/
│   ├── admin/
│   └── ...
├── components/
├── public/
├── lib/
├── ...
├── .env.local
├── next.config.ts
├── package.json
└── README.md
```

*Catatan: Struktur di atas merupakan gambaran umum. Sesuaikan dengan struktur direktori aktual project.*