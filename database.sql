-- WARNING: This schema is for context only and is not meant to be run.
-- Table order and constraints may not be valid for execution.

CREATE TABLE public.test_packages (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  title text NOT NULL,
  category text NOT NULL CHECK (category = ANY (ARRAY['Kepribadian'::text, 'Kognitif'::text, 'Technical'::text, 'Lainnya'::text])),
  description text,
  duration_minutes integer NOT NULL DEFAULT 30,
  question_count integer NOT NULL DEFAULT 0,
  is_active boolean DEFAULT true,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT test_packages_pkey PRIMARY KEY (id)
);
CREATE TABLE public.questions (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  package_id uuid,
  question_order integer NOT NULL,
  question_text text NOT NULL,
  image_url text,
  question_type text NOT NULL DEFAULT 'multiple_choice'::text,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT questions_pkey PRIMARY KEY (id),
  CONSTRAINT questions_package_id_fkey FOREIGN KEY (package_id) REFERENCES public.test_packages(id)
);
CREATE TABLE public.question_options (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  question_id uuid,
  option_label text NOT NULL,
  option_text text NOT NULL,
  score_weight integer DEFAULT 0,
  disc_category text,
  CONSTRAINT question_options_pkey PRIMARY KEY (id),
  CONSTRAINT question_options_question_id_fkey FOREIGN KEY (question_id) REFERENCES public.questions(id)
);
CREATE TABLE public.candidates (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  full_name text NOT NULL,
  email text NOT NULL,
  phone_number text,
  target_position text NOT NULL,
  access_token text DEFAULT gen_random_uuid() UNIQUE,
  created_at timestamp with time zone DEFAULT now(),
  hiring_stage text DEFAULT 'invited'::text,
  hr_notes text DEFAULT ''::text,
  stage_updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT candidates_pkey PRIMARY KEY (id)
);
CREATE TABLE public.candidate_sessions (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  candidate_id uuid,
  package_id uuid,
  status text NOT NULL DEFAULT 'invited'::text CHECK (status = ANY (ARRAY['invited'::text, 'in_progress'::text, 'completed'::text, 'expired'::text])),
  tab_switch_count integer DEFAULT 0,
  started_at timestamp with time zone,
  submitted_at timestamp with time zone,
  expires_at timestamp with time zone,
  total_score numeric,
  result_summary jsonb,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT candidate_sessions_pkey PRIMARY KEY (id),
  CONSTRAINT candidate_sessions_candidate_id_fkey FOREIGN KEY (candidate_id) REFERENCES public.candidates(id),
  CONSTRAINT candidate_sessions_package_id_fkey FOREIGN KEY (package_id) REFERENCES public.test_packages(id)
);
CREATE TABLE public.candidate_answers (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  session_id uuid,
  question_id uuid,
  selected_option_id uuid,
  selected_disc_most text,
  selected_disc_least text,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT candidate_answers_pkey PRIMARY KEY (id),
  CONSTRAINT candidate_answers_session_id_fkey FOREIGN KEY (session_id) REFERENCES public.candidate_sessions(id),
  CONSTRAINT candidate_answers_question_id_fkey FOREIGN KEY (question_id) REFERENCES public.questions(id),
  CONSTRAINT candidate_answers_selected_option_id_fkey FOREIGN KEY (selected_option_id) REFERENCES public.question_options(id)
);
CREATE TABLE public.admin_profiles (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  full_name text NOT NULL DEFAULT 'Recruitment Team'::text,
  company_name text NOT NULL DEFAULT 'PT. Green Energi Utama'::text,
  role text NOT NULL DEFAULT 'HR Admin'::text,
  created_at timestamp with time zone DEFAULT now(),
  phone_number text,
  updated_at timestamp with time zone DEFAULT now(),
  email text UNIQUE,
  password text,
  CONSTRAINT admin_profiles_pkey PRIMARY KEY (id)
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