-- Supabase (PostgreSQL) Schema for AI Powered CV Builder & Interview Preparation Platform
-- Run this in your Supabase Dashboard -> SQL Editor

CREATE TABLE IF NOT EXISTS users (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS profiles (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  professional_headline TEXT,
  location TEXT,
  phone TEXT,
  profile_photo_url TEXT,
  career_goal TEXT,
  target_roles JSONB DEFAULT '[]'::jsonb,
  professional_summary TEXT,
  languages JSONB DEFAULT '["English"]'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS skills (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  category TEXT DEFAULT 'technical',
  proficiency_level TEXT DEFAULT 'intermediate',
  years_of_experience INTEGER DEFAULT 2,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS educations (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  institution TEXT NOT NULL,
  degree TEXT NOT NULL,
  field_of_study TEXT,
  start_date TEXT,
  end_date TEXT,
  is_current BOOLEAN DEFAULT FALSE,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS experiences (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  company TEXT NOT NULL,
  title TEXT NOT NULL,
  location TEXT,
  type TEXT DEFAULT 'full-time',
  start_date TEXT,
  end_date TEXT,
  is_current BOOLEAN DEFAULT FALSE,
  description TEXT,
  technologies JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS projects (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  role TEXT,
  technologies JSONB DEFAULT '[]'::jsonb,
  url TEXT,
  key_achievements JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS certifications (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  issuing_organization TEXT,
  issue_date TEXT,
  credential_id TEXT,
  credential_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_settings (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  memory_enabled BOOLEAN DEFAULT TRUE,
  voice_enabled BOOLEAN DEFAULT TRUE,
  immediate_feedback BOOLEAN DEFAULT TRUE,
  preferred_ai_model TEXT DEFAULT 'gemini-3.1-flash-lite',
  preferred_language TEXT DEFAULT 'en',
  dark_mode BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS resumes (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  file_path TEXT NOT NULL,
  file_type TEXT NOT NULL,
  extracted_text TEXT,
  status TEXT DEFAULT 'uploaded',
  parsed_data JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS job_postings (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  job_title TEXT NOT NULL,
  company TEXT,
  location TEXT,
  raw_description TEXT NOT NULL,
  status TEXT DEFAULT 'pending',
  experience_level TEXT,
  education_requirements TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS job_requirements (
  id BIGSERIAL PRIMARY KEY,
  job_posting_id BIGINT UNIQUE NOT NULL REFERENCES job_postings(id) ON DELETE CASCADE,
  required_skills JSONB DEFAULT '[]'::jsonb,
  preferred_skills JSONB DEFAULT '[]'::jsonb,
  responsibilities JSONB DEFAULT '[]'::jsonb,
  technical_requirements JSONB DEFAULT '[]'::jsonb,
  soft_skills JSONB DEFAULT '[]'::jsonb,
  key_topics JSONB DEFAULT '[]'::jsonb
);

CREATE TABLE IF NOT EXISTS preparation_plans (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  job_posting_id BIGINT REFERENCES job_postings(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  overall_summary TEXT,
  status TEXT DEFAULT 'active',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS preparation_plan_items (
  id BIGSERIAL PRIMARY KEY,
  preparation_plan_id BIGINT NOT NULL REFERENCES preparation_plans(id) ON DELETE CASCADE,
  day_number INTEGER NOT NULL,
  title TEXT NOT NULL,
  focus_area TEXT NOT NULL,
  description TEXT,
  recommended_tasks JSONB DEFAULT '[]'::jsonb,
  target_skills JSONB DEFAULT '[]'::jsonb,
  is_completed BOOLEAN DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS interview_sessions (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  job_posting_id BIGINT REFERENCES job_postings(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  mode TEXT DEFAULT 'mock',
  category TEXT DEFAULT 'Technical',
  difficulty TEXT DEFAULT 'intermediate',
  status TEXT DEFAULT 'in_progress',
  overall_score DOUBLE PRECISION,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS interview_questions (
  id BIGSERIAL PRIMARY KEY,
  interview_session_id BIGINT NOT NULL REFERENCES interview_sessions(id) ON DELETE CASCADE,
  question_number INTEGER NOT NULL,
  category TEXT NOT NULL,
  question_text TEXT NOT NULL,
  context_note TEXT,
  ideal_answer_points JSONB DEFAULT '[]'::jsonb,
  difficulty TEXT DEFAULT 'intermediate'
);

CREATE TABLE IF NOT EXISTS interview_answers (
  id BIGSERIAL PRIMARY KEY,
  interview_question_id BIGINT UNIQUE NOT NULL REFERENCES interview_questions(id) ON DELETE CASCADE,
  answer_text TEXT NOT NULL,
  follow_up_question TEXT,
  follow_up_answer TEXT,
  audio_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS answer_evaluations (
  id BIGSERIAL PRIMARY KEY,
  interview_answer_id BIGINT UNIQUE NOT NULL REFERENCES interview_answers(id) ON DELETE CASCADE,
  overall_score DOUBLE PRECISION DEFAULT 0,
  technical_accuracy DOUBLE PRECISION DEFAULT 0,
  clarity_structure DOUBLE PRECISION DEFAULT 0,
  relevance DOUBLE PRECISION DEFAULT 0,
  conciseness DOUBLE PRECISION DEFAULT 0,
  star_format_score DOUBLE PRECISION DEFAULT 0,
  strengths JSONB DEFAULT '[]'::jsonb,
  weaknesses JSONB DEFAULT '[]'::jsonb,
  coaching_feedback TEXT,
  recommended_practice JSONB DEFAULT '[]'::jsonb,
  memory_candidates JSONB DEFAULT '[]'::jsonb
);

CREATE TABLE IF NOT EXISTS interview_reports (
  id BIGSERIAL PRIMARY KEY,
  interview_session_id BIGINT UNIQUE NOT NULL REFERENCES interview_sessions(id) ON DELETE CASCADE,
  overall_score DOUBLE PRECISION DEFAULT 0,
  readiness_percentage DOUBLE PRECISION DEFAULT 0,
  summary TEXT,
  strengths JSONB DEFAULT '[]'::jsonb,
  weaknesses JSONB DEFAULT '[]'::jsonb,
  recommended_next_steps JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS candidate_memories (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  source_interview_session_id BIGINT REFERENCES interview_sessions(id) ON DELETE SET NULL,
  type TEXT DEFAULT 'interview_memory',
  topic TEXT NOT NULL,
  description TEXT NOT NULL,
  sentiment TEXT DEFAULT 'strength',
  confidence DOUBLE PRECISION DEFAULT 0.85,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS stories (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  situation TEXT NOT NULL,
  task TEXT NOT NULL,
  action TEXT NOT NULL,
  result TEXT NOT NULL,
  skills JSONB DEFAULT '[]'::jsonb,
  tags JSONB DEFAULT '[]'::jsonb,
  category TEXT DEFAULT 'general',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS built_cvs (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  template_id TEXT DEFAULT 'modern_executive',
  title TEXT DEFAULT 'My Professional CV',
  cv_data JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for common user-scoped queries
CREATE INDEX IF NOT EXISTS idx_skills_user_id ON skills(user_id);
CREATE INDEX IF NOT EXISTS idx_educations_user_id ON educations(user_id);
CREATE INDEX IF NOT EXISTS idx_experiences_user_id ON experiences(user_id);
CREATE INDEX IF NOT EXISTS idx_projects_user_id ON projects(user_id);
CREATE INDEX IF NOT EXISTS idx_certifications_user_id ON certifications(user_id);
CREATE INDEX IF NOT EXISTS idx_resumes_user_id ON resumes(user_id);
CREATE INDEX IF NOT EXISTS idx_job_postings_user_id ON job_postings(user_id);
CREATE INDEX IF NOT EXISTS idx_preparation_plans_user_id ON preparation_plans(user_id);
CREATE INDEX IF NOT EXISTS idx_interview_sessions_user_id ON interview_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_candidate_memories_user_id ON candidate_memories(user_id);
CREATE INDEX IF NOT EXISTS idx_stories_user_id ON stories(user_id);
CREATE INDEX IF NOT EXISTS idx_built_cvs_user_id ON built_cvs(user_id);

-- Grant permissions to Supabase API roles
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO service_role;
