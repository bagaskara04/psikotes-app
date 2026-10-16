# Rancangan Sistem Platform Psikotes Rekrutmen Online (PsychoTest HR)

Dokumen ini merupakan spesifikasi teknis dan acuan rancangan fungsional untuk pengembangan aplikasi web psikotes rekrutmen awal kandidat perusahaan menggunakan **Next.js** dan **Supabase**, mengacu pada referensi desain antarmuka *PsychoTest HR - Enterprise Edition*.

---

## 1. Gambaran Umum Sistem

Aplikasi ini bertujuan untuk mengotomatisasi proses asesmen awal (*screening assessment*) bagi kandidat pelamar kerja di perusahaan. Sistem menyediakan dua lingkungan antarmuka utama:

1. **Portal HR / Recruiter (Admin Workspace)**:
   - Manajemen paket tes dan butir pertanyaan (Bank Soal).
   - Pengaturan durasi, bobot nilai, dan passing grade.
   - Pendaftaran kandidat dan pembuatan tautan/token ujian unik.
   - Pemantauan pengerjaan ujian secara *real-time*.
   - Rekapitulasi nilai, psikogram singkat, dan unduh laporan hasil asesmen.

2. **Portal Kandidat (Candidate Test Suite)**:
   - Akses ujian yang simpel dan aman melalui token akses atau *magic link* (tanpa registrasi akun yang membebani kandidat).
   - Petunjuk pengerjaan dan simulasi contoh soal sebelum tes dimulai.
   - Antarmuka pengerjaan tes dengan batas waktu (*countdown timer*) ketat dan sistem *auto-save*.
   - Mekanisme perlindungan integritas tes (*anti-cheat log*: deteksi perpindahan tab atau keluar dari mode layar penuh).

---

## 2. Referensi Industri & Benchmark Fitur

Platform ini mengadopsi standar alur kerja dari platform *talent assessment* global dan lokal:

| Platform | Benchmark Fitur yang Diadopsi |
| :--- | :--- |
| **TestGorilla** | Konsep multi-modul dalam 1 sesi tes (misal: menggabungkan 1 modul kepribadian + 1 modul penalaran kuantitatif sekaligus untuk satu posisi lowongan). |
| **Criteria Corp (HireSelect)** | Laporan interpretasi skor otomatis (grafik kepribadian dan rekomendasi kecocokan kandidat terhadap peran kerja). |
| **Dreamtalent** | Format tes kepribadian berbasis matriks DISC yang ringkas, ramah pengguna, dan cepat dipahami. |
| **HackerRank / Codility** | Timer otomatis per bagian, penguncian jawaban saat waktu habis, dan deteksi kecurangan saat kandidat berpindah jendela (*tab switch detection*). |

---

## 3. Spesifikasi Desain Antarmuka (Berdasarkan Referensi Gambar)

Mengacu pada desain referensi **PsychoTest HR - Enterprise Edition**:

### A. Tema & Tata Letak Visual
- **Sidebar Navigasi (Dark Navy / Slate)**:
  - Background: `#0F172A` (Slate 900) atau `#111827` (Gray 900).
  - Aksen Aktif: `#4F46E5` / `#6366F1` (Indigo / Electric Blue) dengan teks putih kontras.
  - Menu Sidebar:
    - `Dashboard Overview`: Metrik statistik kandidat, tingkat kelulusan, dan tes aktif.
    - `Manajemen Kandidat`: Tabel pelamar, status pengerjaan, skor akhir, dan aksi kirim undangan.
    - `Bank Soal Psikotes`: Manajemen paket tes, durasi, kategori, dan bank pertanyaan (halaman aktif).
  - Profil Pengguna (bawah sidebar): Informasi akun HR / Tim Rekrutmen.
- **Area Konten Utama (Clean Slate / Off-White)**:
  - Background: `#F8FAFC` (Slate 50) dengan kontras elemen kartu putih bersih (`#FFFFFF`).
  - Header Halaman: Judul tebal, deskripsi singkat modul, serta tombol aksi utama `+ Buat Paket Tes Baru` (warna Indigo).

### B. Desain Kartu Paket Tes (Assessment Cards)
Setiap paket tes disajikan dalam bentuk kartu modular dengan elemen:
- **Kategori Badge**:
  - `Kepribadian`: Biru muda / Soft Blue (misal: Tes DISC).
  - `Kognitif`: Ungu lembut / Soft Purple (misal: Tes Logika & Numerik / TPA).
  - `Technical`: Hijau muda / Soft Emerald (misal: Logika Algoritma Dasar).
- **Label Durasi**: Tertera jelas di pojok kanan atas kartu (contoh: `30 Menit`, `45 Menit`, `60 Menit`).
- **Judul & Deskripsi**: Penjelasan kompetensi yang diukur oleh paket tes tersebut.
- **Kotak Info Soal**: Menampilkan jumlah butir pertanyaan (contoh: *Jumlah Soal: 24 Pertanyaan*).
- **Tombol Aksi**: Tombol sekunder `Kelola Soal` untuk masuk ke halaman detail butir pertanyaan dan konfigurasi kunci jawaban.

---

## 4. Modul Tes yang Didukung

1. **Tes Kepribadian (DISC / Karakter Kerja)**:
   - Format: Kandidat memilih pernyataan yang "Paling Menggambarkan Diri" (*Most*) dan "Paling Tidak Menggambarkan Diri" (*Least*).
   - Output: Grafik profil kepribadian Dominance (D), Influence (I), Steadiness (S), dan Conscientiousness (C).
2. **Tes Kognitif & Logika (TPA - Tes Potensi Akademik)**:
   - Format: Pilihan ganda (A, B, C, D, E) untuk deret angka, analogi verbal, dan silogisme penalaran logis.
   - Output: Skor numerik (0–100) dan persentase akurasi per sub-tes.
3. **Tes Penilaian Situasional / Logika Algoritma (Technical/SJT)**:
   - Format: Studi kasus situasional atau logika alur proses dengan pilihan ganda berbasis bobot nilai.

---

## 5. Arsitektur Teknologi (Tech Stack)

```
┌─────────────────────────────────────────────────────────────┐
│                       Next.js (App Router)                  │
│                                                             │
│  [HR Portal Pages]                   [Candidate Suite]      │
│  /dashboard                          /exam/[token]          │
│  /tests (Bank Soal)                  /exam/[token]/start    │
│  /candidates                         /exam/[token]/result   │
│                                                             │
│  UI: Tailwind CSS + shadcn/ui + Lucide Icons + Recharts     │
└──────────────────────────────┬──────────────────────────────┘
                               │
            API / Supabase Client SDK (Server & Client)
                               │
┌──────────────────────────────▼──────────────────────────────┐
│                      Supabase Platform                      │
├─────────────────────────────────────────────────────────────┤
│ • PostgreSQL Database  : Data relasional soal, opsi, nilai │
│ • Supabase Auth        : Autentikasi HR & admin             │
│ • Supabase Storage     : Berkas lampiran & gambar soal      │
│ • Supabase Realtime    : Monitor live status ujian kandidat │
│ • Row Level Security   : Isolasi akses data per institusi   │
└─────────────────────────────────────────────────────────────┘
```

- **Frontend & Backend API**: **Next.js (App Router)**
  - Server Components untuk pemuatan data yang cepat dan aman.
  - Server Actions / Route Handlers untuk proses submit jawaban dan kalkulasi skor otomatis.
- **Komponen UI**: **Tailwind CSS** + **shadcn/ui** (Dialog, Card, Button, Input, Badge, Table) + **Lucide React** untuk ikonografi.
- **Database & Backend Services**: **Supabase**
  - PostgreSQL dengan fungsi penghitungan skor otomatis (*stored procedures* / triggers opsional).
  - Row Level Security (RLS) untuk keamanan data kandidat dan bank soal.
  - Realtime Channel untuk melihat daftar kandidat yang sedang online mengerjakan tes.

---

## 6. Rancangan Skema Database (Supabase / PostgreSQL)

Berikut adalah struktur tabel inti yang direncanakan:

```sql
-- 1. Profil Tim HR / Admin
CREATE TABLE hr_profiles (
  id UUID REFERENCES auth.users PRIMARY KEY,
  full_name TEXT NOT NULL,
  company_name TEXT NOT NULL,
  email TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Paket Tes (Test Packages)
CREATE TABLE test_packages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('Kepribadian', 'Kognitif', 'Technical', 'Lainnya')),
  description TEXT,
  duration_minutes INT NOT NULL DEFAULT 30,
  is_active BOOLEAN DEFAULT TRUE,
  created_by UUID REFERENCES hr_profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Butir Pertanyaan (Questions)
CREATE TABLE questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  package_id UUID REFERENCES test_packages(id) ON DELETE CASCADE,
  question_order INT NOT NULL,
  question_text TEXT NOT NULL,
  image_url TEXT,
  question_type TEXT NOT NULL CHECK (question_type IN ('multiple_choice', 'disc_matrix', 'scale_likert')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Opsi Pilihan Jawaban (Question Options)
CREATE TABLE question_options (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id UUID REFERENCES questions(id) ON DELETE CASCADE,
  option_label TEXT NOT NULL, -- Contoh: 'A', 'B', 'C', atau pernyataan DISC
  option_text TEXT NOT NULL,
  score_weight INT DEFAULT 0, -- Nilai jika opsi ini benar (untuk tes kognitif)
  disc_category TEXT -- 'D', 'I', 'S', 'C' jika tipe soal adalah DISC
);

-- 5. Data Kandidat (Candidates)
CREATE TABLE candidates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone_number TEXT,
  target_position TEXT NOT NULL,
  access_token TEXT UNIQUE NOT NULL, -- Token unik untuk link ujian (misal: UUID atau random string)
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Sesi Asesmen Kandidat (Candidate Test Sessions)
CREATE TABLE candidate_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  candidate_id UUID REFERENCES candidates(id) ON DELETE CASCADE,
  package_id UUID REFERENCES test_packages(id),
  status TEXT NOT NULL DEFAULT 'invited' CHECK (status IN ('invited', 'in_progress', 'completed', 'expired')),
  tab_switch_count INT DEFAULT 0,
  started_at TIMESTAMPTZ,
  submitted_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  total_score NUMERIC(5,2),
  result_summary JSONB -- Menyimpan interpretasi hasil (misal: grafik DISC, TPA level)
);

-- 7. Jawaban Kandidat (Candidate Answers)
CREATE TABLE candidate_answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES candidate_sessions(id) ON DELETE CASCADE,
  question_id UUID REFERENCES questions(id),
  selected_option_id UUID REFERENCES question_options(id),
  selected_disc_most TEXT,  -- Khusus format tes DISC (Most)
  selected_disc_least TEXT, -- Khusus format tes DISC (Least)
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

---

## 7. Fitur Kunci & Keamanan Integritas Tes

1. **Akses Token Bebas Hambatan**:
   Kandidat menerima tautan unik seperti `https://perusahaan.com/exam/[access_token]`. Kandidat cukup memvalidasi identitas (Nama & Email) sebelum tes dimulai tanpa harus mendaftar akun baru.
2. **Sinkronisasi Timer di Server**:
   Waktu mulai (`started_at`) dan batas akhir (`expires_at`) dicatat di server Supabase agar kandidat tidak dapat memanipulasi waktu melalui jam lokal komputer mereka.
3. **Mekanisme Auto-Save & Auto-Submit**:
   Setiap kali kandidat mengklik jawaban, jawaban langsung tersimpan di latar belakang (*debounced/optimistic update*). Jika waktu habis, sistem otomatis menutup sesi dan mengunci jawaban.
4. **Deteksi Perpindahan Tab / Jendela (*Proctoring Ringan*)**:
   Menggunakan API browser `visibilitychange` dan `window.onblur` untuk menghitung berapa kali kandidat membuka tab baru atau aplikasi lain selama tes berlangsung. Total pelanggaran dicatat di laporan HR.
5. **Kalkulasi Skor Otomatis**:
   - Untuk Kognitif: Perhitungan skor persentase benar terhadap total butir soal.
   - Untuk DISC: Kalkulasi bobot Most/Least yang dikonversi menjadi grafik pola kepribadian.

---

<!-- ## 8. Rencana Implementasi Bertahap (Roadmap)

### Fase 1: Fondasi UI & Bank Soal (MVP Tampilan)
- [ ] Inisialisasi proyek Next.js dengan Tailwind CSS dan shadcn/ui.
- [ ] Pembuatan Layout Sidebar navigasi bertema gelap (*Dark Navy*) dan Header.
- [ ] Pembuatan halaman **Bank Soal Psikotes** sesuai referensi gambar (Cards, Badges, Button `+ Buat Paket Tes Baru`).
- [ ] Modal dialog untuk menambah atau mengedit paket tes.

### Fase 2: Integrasi Supabase & Manajemen Bank Soal
- [ ] Setup koneksi Supabase client & environment variables.
- [ ] Menjalankan skema migrasi tabel `test_packages`, `questions`, dan `question_options`.
- [ ] Implementasi operasi CRUD untuk paket soal dan butir pertanyaan.

### Fase 3: Portal Kandidat & Pengerjaan Tes
- [ ] Halaman antarmuka pengerjaan tes kandidat (`/exam/[token]`).
- [ ] Komponen Timer hitung mundur, navigasi nomor soal, dan tombol ragu-ragu/lanjut.
- [ ] Integrasi perekaman jawaban kandidat ke Supabase.

### Fase 4: Manajemen Kandidat, Scoring, & Dashboard HR
- [ ] Halaman tabel Manajemen Kandidat (daftar pelamar, generate token/link).
- [ ] Engine kalkulasi skor otomatis untuk tes kognitif dan grafik kepribadian.
- [ ] Ekspor hasil tes kandidat ke format PDF / ringkasan HR. -->
