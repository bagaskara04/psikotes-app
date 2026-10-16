# 📖 Dokumentasi REST API - PsychoTest HR System

Dokumen ini merupakan spesifikasi kontrak antarmuka API (*API Contract*) antara **Backend** dan **Frontend** untuk aplikasi asesmen psikotes rekrutmen.

---

## 📌 Informasi Umum & Standar Respon

- **Base URL**: `http://localhost:3000/api` (Development) atau `https://domain-anda.com/api` (Production)
- **Format Data**: Semua data dikirim dan diterima dalam format **JSON** (`Content-Type: application/json`).
- **Standar Format Respon**:

#### Respon Sukses (HTTP 200 / 201):
```json
{
  "success": true,
  "message": "Deskripsi pesan sukses (opsional)",
  "data": { ... } // Objek atau array data
}
```

#### Respon Error (HTTP 400 / 404 / 500):
```json
{
  "success": false,
  "error": "Pesan deskripsi kesalahan"
}
```

---

## 🔐 0. Modul Autentikasi Admin (HR Portal)

Modul ini digunakan untuk proses login, cek sesi profil aktif, dan logout tim HR.

### 0.1 Login Admin
Dipanggil dari form login admin (`/login`).

- **Method**: `POST`
- **URL**: `/auth/login`
- **Request Body (JSON)**:
```json
{
  "email": "hr@perusahaan.com",
  "password": "PasswordAdmin123"
}
```
- **Response Success (200 OK)**:
```json
{
  "success": true,
  "message": "Login berhasil",
  "data": {
    "user": {
      "id": "uuid-admin-user",
      "email": "hr@perusahaan.com",
      "full_name": "Recruitment Team",
      "company_name": "PT Maju Bersama",
      "role": "HR Super Admin"
    },
    "access_token": "eyJhbGciOi...",
    "refresh_token": "token-refresh..."
  }
}
```
- **Response Error (401 Unauthorized)**:
```json
{
  "success": false,
  "error": "Email atau password salah"
}
```

---

### 0.2 Cek Profil Admin Aktif (Get Current User)
Dipanggil oleh Frontend saat memuat halaman untuk menampilkan info di pojok kiri bawah sidebar (*Recruitment Team - hr@perusahaan.com*).

- **Method**: `GET`
- **URL**: `/auth/me`
- **Headers**:
  - `Authorization: Bearer <access_token>`
- **Response Success (200 OK)**:
```json
{
  "success": true,
  "data": {
    "id": "uuid-admin-user",
    "email": "hr@perusahaan.com",
    "full_name": "Recruitment Team",
    "company_name": "PT Maju Bersama",
    "role": "HR Super Admin"
  }
}
```

---

### 0.3 Logout Admin
Dipanggil saat HR menekan tombol Keluar / Logout.

- **Method**: `POST`
- **URL**: `/auth/logout`
- **Response Success (200 OK)**:
```json
{
  "success": true,
  "message": "Logout berhasil"
}
```

---

## 🏷️ 1. Modul Bank Soal & Paket Tes (HR Portal)

Modul ini digunakan untuk menampilkan dan mengelola paket tes seperti pada tampilan utama dashboard HR.

### 1.1 Ambil Semua Paket Tes
Menampilkan semua kartu paket tes di dashboard utama (DISC, TPA, Algoritma, dll).

- **Method**: `GET`
- **URL**: `/packages`
- **Response Success (200 OK)**:
```json
{
  "success": true,
  "data": [
    {
      "id": "b3e218c0-84a1-4fc3-982c-0e78c8531101",
      "title": "Tes DISC & Karakter Kerja",
      "category": "Kepribadian",
      "description": "Menilai tipe karakter Dominance, Influence, Steadiness, dan Conscientiousness kandidat.",
      "duration_minutes": 30,
      "question_count": 24,
      "is_active": true,
      "created_at": "2026-10-15T10:00:00.000Z"
    },
    {
      "id": "c4d329d1-95b2-5ad4-093d-1f89d9642202",
      "title": "Tes Logika & Numerik (TPA)",
      "category": "Kognitif",
      "description": "Mengukur penalaran logis, deret angka kuantitatif, dan pemecahan masalah analitis.",
      "duration_minutes": 45,
      "question_count": 40,
      "is_active": true,
      "created_at": "2026-10-15T10:00:00.000Z"
    }
  ]
}
```

---

### 1.2 Buat Paket Tes Baru
Dipanggil saat HR mengklik tombol `+ Buat Paket Tes Baru`.

- **Method**: `POST`
- **URL**: `/packages`
- **Request Body (JSON)**:
```json
{
  "title": "Tes Penalaran Spasial",
  "category": "Kognitif",
  "description": "Mengukur kemampuan visualisasi bentuk 3 dimensi dan pola ruang.",
  "duration_minutes": 40
}
```
- **Response Success (201 Created)**:
```json
{
  "success": true,
  "message": "Paket tes berhasil dibuat",
  "data": {
    "id": "e5f430e2-06c3-6be5-1a4e-2a90ea753303",
    "title": "Tes Penalaran Spasial",
    "category": "Kognitif",
    "description": "Mengukur kemampuan visualisasi bentuk 3 dimensi dan pola ruang.",
    "duration_minutes": 40,
    "question_count": 0,
    "is_active": true
  }
}
```

---

### 1.3 Ambil Detail Paket Tes & Butir Pertanyaan
Dipanggil saat HR mengklik tombol `Kelola Soal` pada salah satu kartu.

- **Method**: `GET`
- **URL**: `/packages/:id`
- **Response Success (200 OK)**:
```json
{
  "success": true,
  "data": {
    "id": "b3e218c0-84a1-4fc3-982c-0e78c8531101",
    "title": "Tes DISC & Karakter Kerja",
    "category": "Kepribadian",
    "duration_minutes": 30,
    "description": "Menilai tipe karakter kandidat.",
    "questions": [
      {
        "id": "q1-uuid",
        "question_order": 1,
        "question_text": "Pilih satu karakteristik yang PALING dan PALING TIDAK menggambarkan diri Anda:",
        "question_type": "disc_matrix",
        "image_url": null,
        "options": [
          { "id": "opt-1", "option_label": "A", "option_text": "Mudah bergaul dan optimis", "disc_category": "I" },
          { "id": "opt-2", "option_label": "B", "option_text": "Tegas, menyukai tantangan", "disc_category": "D" },
          { "id": "opt-3", "option_label": "C", "option_text": "Sabar, pendengar yang baik", "disc_category": "S" },
          { "id": "opt-4", "option_label": "D", "option_text": "Teliti, taat pada prosedur", "disc_category": "C" }
        ]
      }
    ]
  }
}
```

---

### 1.4 Tambah Butir Soal Baru ke Paket Tes
- **Method**: `POST`
- **URL**: `/packages/:id/questions`
- **Request Body (JSON)**:
```json
{
  "question_order": 2,
  "question_text": "Lanjutan dari deret angka berikut: 2, 4, 8, 16, ... adalah?",
  "question_type": "multiple_choice",
  "image_url": null,
  "options": [
    { "option_label": "A", "option_text": "24", "score_weight": 0 },
    { "option_label": "B", "option_text": "32", "score_weight": 1 },
    { "option_label": "C", "option_text": "30", "score_weight": 0 },
    { "option_label": "D", "option_text": "64", "score_weight": 0 }
  ]
}
```
- **Response Success (201 Created)**:
```json
{
  "success": true,
  "message": "Soal berhasil ditambahkan"
}
```

---

## 👥 2. Modul Manajemen Kandidat (HR Portal)

### 2.1 Ambil Semua Data Kandidat
Menampilkan daftar pelamar di menu `Manajemen Kandidat`.

- **Method**: `GET`
- **URL**: `/candidates`
- **Response Success (200 OK)**:
```json
{
  "success": true,
  "data": [
    {
      "id": "cand-01",
      "full_name": "Ahmad Fauzi",
      "email": "ahmad.fauzi@gmail.com",
      "target_position": "Frontend Developer",
      "access_token": "a1b2c3d4-token-unik",
      "exam_link": "http://localhost:3000/exam/a1b2c3d4-token-unik",
      "session_status": "completed",
      "total_score": 88.5,
      "tab_switch_count": 1,
      "created_at": "2026-10-15T08:00:00.000Z"
    }
  ]
}
```

---

### 2.2 Daftarkan Kandidat Baru & Generate Token Ujian
Dipanggil saat HR mengundang pelamar baru.

- **Method**: `POST`
- **URL**: `/candidates`
- **Request Body (JSON)**:
```json
{
  "full_name": "Budi Santoso",
  "email": "budi.santoso@gmail.com",
  "phone_number": "08123456789",
  "target_position": "Backend Engineer",
  "package_id": "b3e218c0-84a1-4fc3-982c-0e78c8531101"
}
```
- **Response Success (201 Created)**:
```json
{
  "success": true,
  "message": "Kandidat berhasil didaftarkan",
  "data": {
    "candidate_id": "cand-02",
    "access_token": "token-acak-kandidat-baru",
    "exam_url": "http://localhost:3000/exam/token-acak-kandidat-baru"
  }
}
```

---

## ✍️ 3. Modul Portal Ujian Kandidat (Candidate Suite)

Modul ini dikonsumsi oleh layar pengerjaan ujian kandidat.

### 3.1 Verifikasi Token Akses Ujian
Dipanggil pertama kali saat kandidat membuka link `http://domain.com/exam/:token`.

- **Method**: `GET`
- **URL**: `/exam/verify?token=:token`
- **Response Success (200 OK)**:
```json
{
  "success": true,
  "data": {
    "candidate": {
      "name": "Ahmad Fauzi",
      "email": "ahmad.fauzi@gmail.com",
      "target_position": "Frontend Developer"
    },
    "test_package": {
      "id": "b3e218c0-84a1-4fc3-982c-0e78c8531101",
      "title": "Tes Logika & Numerik (TPA)",
      "duration_minutes": 45,
      "total_questions": 40
    },
    "session": {
      "status": "invited", // "invited" | "in_progress" | "completed"
      "started_at": null,
      "expires_at": null
    }
  }
}
```

---

### 3.2 Mulai Ujian (Mengunci Timer di Server)
Dipanggil saat kandidat menekan tombol **"Mulai Tes Sekarang"**.

- **Method**: `POST`
- **URL**: `/exam/start`
- **Request Body (JSON)**:
```json
{
  "token": "a1b2c3d4-token-unik"
}
```
- **Response Success (200 OK)**:
```json
{
  "success": true,
  "message": "Ujian dimulai",
  "data": {
    "session_id": "sess-uuid",
    "status": "in_progress",
    "started_at": "2026-10-16T10:15:00.000Z",
    "expires_at": "2026-10-16T11:00:00.000Z", // Waktu deadline server
    "remaining_seconds": 2700,
    "questions": [
      // Daftar seluruh pertanyaan tanpa kunci jawaban
    ]
  }
}
```

---

### 3.3 Auto-Save Jawaban Kandidat (Per Soal)
Dipanggil di latar belakang setiap kali kandidat memilih salah satu opsi jawaban (A/B/C/D atau Most/Least).

- **Method**: `POST`
- **URL**: `/exam/answer`
- **Request Body (JSON)**:
```json
{
  "token": "a1b2c3d4-token-unik",
  "question_id": "q1-uuid",
  "selected_option_id": "opt-2-uuid",
  "selected_disc_most": null,   // Hanya diisi jika tipe DISC
  "selected_disc_least": null   // Hanya diisi jika tipe DISC
}
```
- **Response Success (200 OK)**:
```json
{
  "success": true,
  "message": "Jawaban tersimpan"
}
```

---

### 3.4 Perekam Anti-Cheat (Deteksi Pindah Tab / Window Blur)
Dipanggil saat browser mendeteksi kandidat membuka tab lain atau membuka aplikasi lain.

- **Method**: `POST`
- **URL**: `/exam/tab-switch`
- **Request Body (JSON)**:
```json
{
  "token": "a1b2c3d4-token-unik"
}
```
- **Response Success (200 OK)**:
```json
{
  "success": true,
  "message": "Peringatan dicatat",
  "current_violations": 2
}
```

---

### 3.5 Selesaikan & Submit Ujian (Auto-Scoring)
Dipanggil saat kandidat menekan tombol **"Submit Jawaban"** atau saat **Timer Habis (Auto-submit)**.

- **Method**: `POST`
- **URL**: `/exam/finish`
- **Request Body (JSON)**:
```json
{
  "token": "a1b2c3d4-token-unik"
}
```
- **Response Success (200 OK)**:
```json
{
  "success": true,
  "message": "Ujian berhasil diselesaikan dan dinilai",
  "data": {
    "status": "completed",
    "submitted_at": "2026-10-16T10:55:00.000Z"
  }
}
```

---

## 💻 Contoh Penggunaan di Frontend (Fetch API)

Teman Frontend Anda cukup menggunakan fungsi bawaan `fetch()` seperti contoh berikut:

```typescript
// Contoh mengambil data paket tes untuk komponen Card:
async function getPackages() {
  const res = await fetch('/api/packages');
  const result = await res.json();
  if (result.success) {
    console.log("Daftar paket:", result.data);
    return result.data;
  }
  throw new Error(result.error);
}

// Contoh membuat paket tes baru dari modal form:
async function createNewPackage(formData) {
  const res = await fetch('/api/packages', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(formData),
  });
  return await res.json();
}
```
