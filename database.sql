-- 1. Tabel Paket Tes (Sesuai Kartu pada Gambar Referensi)
CREATE TABLE IF NOT EXISTS test_packages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('Kepribadian', 'Kognitif', 'Technical', 'Lainnya')),
  description TEXT,
  duration_minutes INT NOT NULL DEFAULT 30,
  question_count INT NOT NULL DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Tabel Butir Pertanyaan
CREATE TABLE IF NOT EXISTS questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  package_id UUID REFERENCES test_packages(id) ON DELETE CASCADE,
  question_order INT NOT NULL,
  question_text TEXT NOT NULL,
  image_url TEXT,
  question_type TEXT NOT NULL DEFAULT 'multiple_choice',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Tabel Opsi Pilihan Jawaban
CREATE TABLE IF NOT EXISTS question_options (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id UUID REFERENCES questions(id) ON DELETE CASCADE,
  option_label TEXT NOT NULL,
  option_text TEXT NOT NULL,
  score_weight INT DEFAULT 0,
  disc_category TEXT
);

-- 4. Tabel Data Kandidat (Pelamar)
CREATE TABLE IF NOT EXISTS candidates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone_number TEXT,
  target_position TEXT NOT NULL,
  access_token TEXT UNIQUE DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Tabel Sesi Ujian Kandidat
CREATE TABLE IF NOT EXISTS candidate_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  candidate_id UUID REFERENCES candidates(id) ON DELETE CASCADE,
  package_id UUID REFERENCES test_packages(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'invited' CHECK (status IN ('invited', 'in_progress', 'completed', 'expired')),
  tab_switch_count INT DEFAULT 0,
  started_at TIMESTAMPTZ,
  submitted_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  total_score NUMERIC(5,2),
  result_summary JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Tabel Jawaban Kandidat
CREATE TABLE IF NOT EXISTS candidate_answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES candidate_sessions(id) ON DELETE CASCADE,
  question_id UUID REFERENCES questions(id) ON DELETE CASCADE,
  selected_option_id UUID REFERENCES question_options(id),
  selected_disc_most TEXT,
  selected_disc_least TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS admin_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT 'Admin User',
  company_name TEXT DEFAULT 'Perusahaan',
  phone_number TEXT,
  role TEXT NOT NULL DEFAULT 'admin' CHECK (role IN ('superadmin', 'admin')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Masukkan Data Awal (Dummy) Persis Seperti di Gambar Referensi Anda!
INSERT INTO test_packages (title, category, description, duration_minutes, question_count) VALUES
(
  'Tes DISC & Karakter Kerja', 
  'Kepribadian', 
  'Menilai tipe karakter Dominance, Influence, Steadiness, dan Conscientiousness kandidat.', 
  30, 
  24
),
(
  'Tes Logika & Numerik (TPA)', 
  'Kognitif', 
  'Mengukur penalaran logis, deret angka kuantitatif, dan pemecahan masalah analitis.', 
  45, 
  40
),
(
  'Logika Algoritma Dasar', 
  'Technical', 
  'Evaluasi pemahaman dasar algoritma logika struktur kode dan alur berpikir kandidat teknis.', 
  60, 
  15
);