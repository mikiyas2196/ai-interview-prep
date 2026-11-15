const { DatabaseSync } = require('node:sqlite');
const path = require('path');
const fs = require('fs');

const dbPath = path.join(__dirname, 'database.sqlite');
const db = new DatabaseSync(dbPath);

// Enable WAL mode and foreign keys for high performance
db.exec('PRAGMA foreign_keys = ON;');

// Create Tables
db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS profiles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  professional_headline TEXT,
  location TEXT,
  phone TEXT,
  profile_photo_url TEXT,
  career_goal TEXT,
  target_roles TEXT DEFAULT '[]',
  professional_summary TEXT,
  languages TEXT DEFAULT '["English"]',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS skills (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  category TEXT DEFAULT 'technical',
  proficiency_level TEXT DEFAULT 'intermediate',
  years_of_experience INTEGER DEFAULT 2,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS educations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  institution TEXT NOT NULL,
  degree TEXT NOT NULL,
  field_of_study TEXT,
  start_date TEXT,
  end_date TEXT,
  is_current INTEGER DEFAULT 0,
  description TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS experiences (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  company TEXT NOT NULL,
  title TEXT NOT NULL,
  location TEXT,
  type TEXT DEFAULT 'full-time',
  start_date TEXT,
  end_date TEXT,
  is_current INTEGER DEFAULT 0,
  description TEXT,
  technologies TEXT DEFAULT '[]',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS projects (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  role TEXT,
  technologies TEXT DEFAULT '[]',
  url TEXT,
  key_achievements TEXT DEFAULT '[]',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS certifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  issuing_organization TEXT,
  issue_date TEXT,
  credential_id TEXT,
  credential_url TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS user_settings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER UNIQUE NOT NULL,
  memory_enabled INTEGER DEFAULT 1,
  voice_enabled INTEGER DEFAULT 1,
  immediate_feedback INTEGER DEFAULT 1,
  preferred_ai_model TEXT DEFAULT 'gemini-3.1-flash-lite',
  preferred_language TEXT DEFAULT 'en',
  dark_mode INTEGER DEFAULT 1,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS resumes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  file_name TEXT NOT NULL,
  file_path TEXT NOT NULL,
  file_type TEXT NOT NULL,
  extracted_text TEXT,
  status TEXT DEFAULT 'uploaded',
  parsed_data TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS job_postings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  job_title TEXT NOT NULL,
  company TEXT,
  location TEXT,
  raw_description TEXT NOT NULL,
  status TEXT DEFAULT 'pending',
  experience_level TEXT,
  education_requirements TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS job_requirements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  job_posting_id INTEGER UNIQUE NOT NULL,
  required_skills TEXT DEFAULT '[]',
  preferred_skills TEXT DEFAULT '[]',
  responsibilities TEXT DEFAULT '[]',
  technical_requirements TEXT DEFAULT '[]',
  soft_skills TEXT DEFAULT '[]',
  key_topics TEXT DEFAULT '[]',
  FOREIGN KEY (job_posting_id) REFERENCES job_postings(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS preparation_plans (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  job_posting_id INTEGER,
  title TEXT NOT NULL,
  overall_summary TEXT,
  status TEXT DEFAULT 'active',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS preparation_plan_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  preparation_plan_id INTEGER NOT NULL,
  day_number INTEGER NOT NULL,
  title TEXT NOT NULL,
  focus_area TEXT NOT NULL,
  description TEXT,
  recommended_tasks TEXT DEFAULT '[]',
  target_skills TEXT DEFAULT '[]',
  is_completed INTEGER DEFAULT 0,
  FOREIGN KEY (preparation_plan_id) REFERENCES preparation_plans(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS interview_sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  job_posting_id INTEGER,
  title TEXT NOT NULL,
  mode TEXT DEFAULT 'mock',
  category TEXT DEFAULT 'Technical',
  difficulty TEXT DEFAULT 'intermediate',
  status TEXT DEFAULT 'in_progress',
  overall_score REAL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS interview_questions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  interview_session_id INTEGER NOT NULL,
  question_number INTEGER NOT NULL,
  category TEXT NOT NULL,
  question_text TEXT NOT NULL,
  context_note TEXT,
  ideal_answer_points TEXT DEFAULT '[]',
  difficulty TEXT DEFAULT 'intermediate',
  FOREIGN KEY (interview_session_id) REFERENCES interview_sessions(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS interview_answers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  interview_question_id INTEGER UNIQUE NOT NULL,
  answer_text TEXT NOT NULL,
  follow_up_question TEXT,
  follow_up_answer TEXT,
  audio_url TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (interview_question_id) REFERENCES interview_questions(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS answer_evaluations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  interview_answer_id INTEGER UNIQUE NOT NULL,
  overall_score REAL DEFAULT 0,
  technical_accuracy REAL DEFAULT 0,
  clarity_structure REAL DEFAULT 0,
  relevance REAL DEFAULT 0,
  conciseness REAL DEFAULT 0,
  star_format_score REAL DEFAULT 0,
  strengths TEXT DEFAULT '[]',
  weaknesses TEXT DEFAULT '[]',
  coaching_feedback TEXT,
  recommended_practice TEXT DEFAULT '[]',
  memory_candidates TEXT DEFAULT '[]',
  FOREIGN KEY (interview_answer_id) REFERENCES interview_answers(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS interview_reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  interview_session_id INTEGER UNIQUE NOT NULL,
  overall_score REAL DEFAULT 0,
  readiness_percentage REAL DEFAULT 0,
  summary TEXT,
  strengths TEXT DEFAULT '[]',
  weaknesses TEXT DEFAULT '[]',
  recommended_next_steps TEXT DEFAULT '[]',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (interview_session_id) REFERENCES interview_sessions(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS candidate_memories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  source_interview_session_id INTEGER,
  type TEXT DEFAULT 'interview_memory',
  topic TEXT NOT NULL,
  description TEXT NOT NULL,
  sentiment TEXT DEFAULT 'strength',
  confidence REAL DEFAULT 0.85,
  is_active INTEGER DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS stories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  title TEXT NOT NULL,
  situation TEXT NOT NULL,
  task TEXT NOT NULL,
  action TEXT NOT NULL,
  result TEXT NOT NULL,
  skills TEXT DEFAULT '[]',
  category TEXT DEFAULT 'general',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS built_cvs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  template_id TEXT DEFAULT 'modern_executive',
  title TEXT DEFAULT 'My Professional CV',
  cv_data TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
`);

function parseJsonSafe(val, fallback = null) {
  if (!val) return fallback;
  if (typeof val !== 'string') return val;
  try {
    return JSON.parse(val);
  } catch {
    return fallback;
  }
}

function getUserWithRelations(userId) {
  const user = db.prepare('SELECT id, name, email, created_at FROM users WHERE id = ?').get(userId);
  if (!user) return null;

  const profile = db.prepare('SELECT * FROM profiles WHERE user_id = ?').get(userId);
  if (profile) {
    profile.target_roles = parseJsonSafe(profile.target_roles, []);
    profile.languages = parseJsonSafe(profile.languages, ['English']);
  }

  const skills = db.prepare('SELECT * FROM skills WHERE user_id = ? ORDER BY id DESC').all(userId);
  const educations = db.prepare('SELECT * FROM educations WHERE user_id = ? ORDER BY id DESC').all(userId).map(e => ({
    ...e,
    is_current: Boolean(e.is_current),
  }));
  const experiences = db.prepare('SELECT * FROM experiences WHERE user_id = ? ORDER BY id DESC').all(userId).map(e => ({
    ...e,
    is_current: Boolean(e.is_current),
    technologies: parseJsonSafe(e.technologies, []),
  }));
  const projects = db.prepare('SELECT * FROM projects WHERE user_id = ? ORDER BY id DESC').all(userId).map(p => ({
    ...p,
    technologies: parseJsonSafe(p.technologies, []),
    key_achievements: parseJsonSafe(p.key_achievements, []),
  }));
  const certifications = db.prepare('SELECT * FROM certifications WHERE user_id = ? ORDER BY id DESC').all(userId);
  
  let settings = db.prepare('SELECT * FROM user_settings WHERE user_id = ?').get(userId);
  if (!settings) {
    db.prepare('INSERT INTO user_settings (user_id) VALUES (?)').run(userId);
    settings = db.prepare('SELECT * FROM user_settings WHERE user_id = ?').get(userId);
  }
  if (settings) {
    settings.memory_enabled = Boolean(settings.memory_enabled);
    settings.voice_enabled = Boolean(settings.voice_enabled);
    settings.immediate_feedback = Boolean(settings.immediate_feedback);
    settings.dark_mode = Boolean(settings.dark_mode);
  }

  return {
    ...user,
    profile: profile || null,
    skills,
    educations,
    experiences,
    projects,
    certifications,
    settings,
  };
}

module.exports = {
  db,
  parseJsonSafe,
  getUserWithRelations,
};
