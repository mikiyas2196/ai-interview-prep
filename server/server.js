const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const bcrypt = require('bcryptjs');
const AdmZip = require('adm-zip');
const pdfParse = require('pdf-parse');
const dotenv = require('dotenv');

dotenv.config();

const { db, parseJsonSafe, getUserWithRelations } = require('./db');
const { generateToken, authenticateToken } = require('./auth');
const ai = require('./aiService');

const app = express();
const PORT = process.env.PORT || 8000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Storage for resume uploads
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
    cb(null, unique);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 15 * 1024 * 1024 }, // 15MB
});

// Helper: Extract text from uploaded document (docx, pdf, txt)
async function extractDocumentText(filePath, originalName) {
  const ext = path.extname(originalName).toLowerCase();
  let text = '';

  try {
    if (ext === '.docx') {
      const zip = new AdmZip(filePath);
      const docXmlEntry = zip.getEntry('word/document.xml');
      if (docXmlEntry) {
        const xml = docXmlEntry.getData().toString('utf8');
        // Replace paragraph and break tags with spaces/newlines, then strip remaining XML
        text = xml
          .replace(/<\/w:p>/g, '\n')
          .replace(/<w:tab\/>/g, ' ')
          .replace(/<[^>]+>/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();
      }
    } else if (ext === '.pdf') {
      const dataBuffer = fs.readFileSync(filePath);
      const pdfData = await pdfParse(dataBuffer);
      text = pdfData.text || '';
    } else if (ext === '.txt') {
      text = fs.readFileSync(filePath, 'utf8');
    }
  } catch (err) {
    console.error('Document text extraction error:', err);
  }

  return `Original File Name: ${originalName}\n\n${text.trim()}`;
}

/* ==========================================================================
   1. AUTHENTICATION ROUTES
   ========================================================================== */

app.post('/api/auth/register', (req, res) => {
  const { name, email, password, password_confirmation } = req.body;

  if (!name || !email || !password) {
    return res.status(422).json({ message: 'Name, email, and password are required.' });
  }

  if (password.length < 8) {
    return res.status(422).json({ message: 'Password must be at least 8 characters.' });
  }

  if (password_confirmation && password !== password_confirmation) {
    return res.status(422).json({ message: 'Password confirmation does not match.' });
  }

  try {
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) {
      return res.status(422).json({ message: 'An account with this email already exists.' });
    }

    const hashedPassword = bcrypt.hashSync(password, 10);
    const result = db.prepare('INSERT INTO users (name, email, password) VALUES (?, ?, ?)').run(name, email, hashedPassword);
    const userId = Number(result.lastInsertRowid);

    // Create default profile
    db.prepare('INSERT INTO profiles (user_id, full_name, professional_headline) VALUES (?, ?, ?)').run(
      userId,
      name,
      'Candidate'
    );

    // Create default settings
    db.prepare('INSERT INTO user_settings (user_id) VALUES (?)').run(userId);

    const user = getUserWithRelations(userId);
    const token = generateToken(user);

    return res.status(201).json({
      message: 'Account registered successfully!',
      token,
      user,
    });
  } catch (err) {
    console.error('Registration error:', err);
    return res.status(500).json({ message: 'Registration failed: ' + err.message });
  }
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(422).json({ message: 'Email and password are required.' });
  }

  try {
    const userRow = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (!userRow || !bcrypt.compareSync(password, userRow.password)) {
      return res.status(422).json({ message: 'Invalid email or password.' });
    }

    const user = getUserWithRelations(userRow.id);
    const token = generateToken(user);

    return res.json({
      message: 'Logged in successfully!',
      token,
      user,
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ message: 'Login failed: ' + err.message });
  }
});

app.get('/api/auth/me', authenticateToken, (req, res) => {
  return res.json({ user: req.user });
});

app.post('/api/auth/logout', authenticateToken, (req, res) => {
  return res.json({ message: 'Logged out successfully.' });
});

/* ==========================================================================
   2. PROFILE & DETAIL ROUTES
   ========================================================================== */

app.get('/api/profile', authenticateToken, (req, res) => {
  return res.json({ data: req.user.profile, user: req.user });
});

app.put('/api/profile', authenticateToken, (req, res) => {
  const {
    full_name,
    professional_headline,
    location,
    phone,
    career_goal,
    professional_summary,
    target_roles,
    languages,
  } = req.body;

  try {
    const rolesJson = JSON.stringify(Array.isArray(target_roles) ? target_roles : (target_roles ? [target_roles] : []));
    const langsJson = JSON.stringify(Array.isArray(languages) ? languages : ['English']);

    db.prepare(`
      INSERT INTO profiles (user_id, full_name, professional_headline, location, phone, career_goal, professional_summary, target_roles, languages)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(user_id) DO UPDATE SET
        full_name = excluded.full_name,
        professional_headline = excluded.professional_headline,
        location = excluded.location,
        phone = excluded.phone,
        career_goal = excluded.career_goal,
        professional_summary = excluded.professional_summary,
        target_roles = excluded.target_roles,
        languages = excluded.languages
    `).run(
      req.user.id,
      full_name || req.user.name,
      professional_headline || null,
      location || null,
      phone || null,
      career_goal || null,
      professional_summary || null,
      rolesJson,
      langsJson
    );

    if (full_name) {
      db.prepare('UPDATE users SET name = ? WHERE id = ?').run(full_name, req.user.id);
    }

    const updatedUser = getUserWithRelations(req.user.id);
    return res.json({ message: 'Profile updated successfully!', user: updatedUser });
  } catch (err) {
    console.error('Profile update error:', err);
    return res.status(500).json({ message: 'Failed to update profile: ' + err.message });
  }
});

// Skills
app.post('/api/profile/skills', authenticateToken, (req, res) => {
  const { name, category, proficiency_level, years_of_experience } = req.body;
  if (!name) return res.status(422).json({ message: 'Skill name is required.' });

  try {
    const existing = db.prepare('SELECT id FROM skills WHERE user_id = ? AND LOWER(name) = LOWER(?)').get(req.user.id, name.trim());
    if (existing) {
      db.prepare('UPDATE skills SET category = ?, proficiency_level = ?, years_of_experience = ? WHERE id = ?')
        .run(category || 'technical', proficiency_level || 'intermediate', years_of_experience || 2, existing.id);
    } else {
      db.prepare('INSERT INTO skills (user_id, name, category, proficiency_level, years_of_experience) VALUES (?, ?, ?, ?, ?)')
        .run(req.user.id, name.trim(), category || 'technical', proficiency_level || 'intermediate', years_of_experience || 2);
    }
    return res.json({ message: 'Skill saved successfully!', user: getUserWithRelations(req.user.id) });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to save skill.' });
  }
});

app.delete('/api/profile/skills/:id', authenticateToken, (req, res) => {
  db.prepare('DELETE FROM skills WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
  return res.json({ message: 'Skill deleted.', user: getUserWithRelations(req.user.id) });
});

// Education
app.post('/api/profile/education', authenticateToken, (req, res) => {
  const { institution, degree, field_of_study, start_date, end_date, is_current, description } = req.body;
  if (!institution || !degree) return res.status(422).json({ message: 'Institution and degree are required.' });

  try {
    db.prepare(`
      INSERT INTO educations (user_id, institution, degree, field_of_study, start_date, end_date, is_current, description)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      req.user.id,
      institution,
      degree,
      field_of_study || null,
      start_date || null,
      end_date || null,
      is_current ? 1 : 0,
      description || null
    );
    return res.json({ message: 'Education added successfully!', user: getUserWithRelations(req.user.id) });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to add education.' });
  }
});

app.delete('/api/profile/education/:id', authenticateToken, (req, res) => {
  db.prepare('DELETE FROM educations WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
  return res.json({ message: 'Education deleted.', user: getUserWithRelations(req.user.id) });
});

// Experience
app.post('/api/profile/experience', authenticateToken, (req, res) => {
  const { company, title, location, type, start_date, end_date, is_current, description, technologies } = req.body;
  if (!company || !title) return res.status(422).json({ message: 'Company and title are required.' });

  try {
    const techJson = JSON.stringify(Array.isArray(technologies) ? technologies : []);
    db.prepare(`
      INSERT INTO experiences (user_id, company, title, location, type, start_date, end_date, is_current, description, technologies)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      req.user.id,
      company,
      title,
      location || null,
      type || 'full-time',
      start_date || null,
      end_date || null,
      is_current ? 1 : 0,
      description || null,
      techJson
    );
    return res.json({ message: 'Experience added successfully!', user: getUserWithRelations(req.user.id) });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to add experience.' });
  }
});

app.delete('/api/profile/experience/:id', authenticateToken, (req, res) => {
  db.prepare('DELETE FROM experiences WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
  return res.json({ message: 'Experience deleted.', user: getUserWithRelations(req.user.id) });
});

// Projects
app.post('/api/profile/projects', authenticateToken, (req, res) => {
  const { title, description, role, technologies, url, key_achievements } = req.body;
  if (!title) return res.status(422).json({ message: 'Project title is required.' });

  try {
    const techJson = JSON.stringify(Array.isArray(technologies) ? technologies : []);
    const achJson = JSON.stringify(Array.isArray(key_achievements) ? key_achievements : []);
    db.prepare(`
      INSERT INTO projects (user_id, title, description, role, technologies, url, key_achievements)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      req.user.id,
      title,
      description || null,
      role || null,
      techJson,
      url || null,
      achJson
    );
    return res.json({ message: 'Project added successfully!', user: getUserWithRelations(req.user.id) });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to add project.' });
  }
});

app.delete('/api/profile/projects/:id', authenticateToken, (req, res) => {
  db.prepare('DELETE FROM projects WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
  return res.json({ message: 'Project deleted.', user: getUserWithRelations(req.user.id) });
});

// Settings
app.get('/api/settings', authenticateToken, (req, res) => {
  return res.json({ data: req.user.settings });
});

app.put('/api/settings', authenticateToken, (req, res) => {
  const { memory_enabled, voice_enabled, immediate_feedback, preferred_ai_model, preferred_language, dark_mode } = req.body;

  db.prepare(`
    UPDATE user_settings SET
      memory_enabled = COALESCE(?, memory_enabled),
      voice_enabled = COALESCE(?, voice_enabled),
      immediate_feedback = COALESCE(?, immediate_feedback),
      preferred_ai_model = COALESCE(?, preferred_ai_model),
      preferred_language = COALESCE(?, preferred_language),
      dark_mode = COALESCE(?, dark_mode)
    WHERE user_id = ?
  `).run(
    memory_enabled !== undefined ? (memory_enabled ? 1 : 0) : null,
    voice_enabled !== undefined ? (voice_enabled ? 1 : 0) : null,
    immediate_feedback !== undefined ? (immediate_feedback ? 1 : 0) : null,
    preferred_ai_model || null,
    preferred_language || null,
    dark_mode !== undefined ? (dark_mode ? 1 : 0) : null,
    req.user.id
  );

  return res.json({ message: 'Settings updated.', user: getUserWithRelations(req.user.id) });
});

/* ==========================================================================
   3. RESUME UPLOAD & AI EXTRACTION
   ========================================================================== */

app.get('/api/resumes', authenticateToken, (req, res) => {
  const resumes = db.prepare('SELECT * FROM resumes WHERE user_id = ? ORDER BY id DESC').all(req.user.id).map(r => ({
    ...r,
    parsed_data: parseJsonSafe(r.parsed_data),
  }));
  return res.json({ data: resumes });
});

// Helper: Apply parsed data directly to candidate profile
function applyParsedDataToUser(userId, parsedData) {
  if (!parsedData || typeof parsedData !== 'object') return;

  const fullName = parsedData.full_name || parsedData.name || null;
  const headline = parsedData.professional_headline || parsedData.headline || parsedData.title || null;
  const summary = parsedData.professional_summary || parsedData.summary || null;
  const location = parsedData.location || parsedData.city || null;
  const phone = parsedData.phone || parsedData.phone_number || null;

  const targetRoles = Array.isArray(parsedData.target_roles)
    ? parsedData.target_roles
    : (parsedData.target_roles ? [parsedData.target_roles] : (headline ? [headline] : []));
  const languages = Array.isArray(parsedData.languages) && parsedData.languages.length > 0
    ? parsedData.languages
    : ['English'];

  db.prepare(`
    INSERT INTO profiles (user_id, full_name, professional_headline, location, phone, professional_summary, target_roles, languages)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(user_id) DO UPDATE SET
      full_name = COALESCE(excluded.full_name, profiles.full_name),
      professional_headline = COALESCE(excluded.professional_headline, profiles.professional_headline),
      location = COALESCE(excluded.location, profiles.location),
      phone = COALESCE(excluded.phone, profiles.phone),
      professional_summary = COALESCE(excluded.professional_summary, profiles.professional_summary),
      target_roles = COALESCE(excluded.target_roles, profiles.target_roles),
      languages = COALESCE(excluded.languages, profiles.languages)
  `).run(
    userId,
    fullName || 'Candidate',
    headline,
    location,
    phone,
    summary,
    JSON.stringify(targetRoles),
    JSON.stringify(languages)
  );

  if (fullName) {
    db.prepare('UPDATE users SET name = ? WHERE id = ?').run(fullName, userId);
  }

  // Populate Skills
  if (Array.isArray(parsedData.skills)) {
    for (const skill of parsedData.skills) {
      const name = typeof skill === 'string' ? skill.trim() : (skill.name || skill.skill || '').trim();
      if (!name) continue;

      const category = skill.category || 'technical';
      const level = skill.proficiency_level || skill.level || 'intermediate';
      const yrs = skill.years_of_experience || skill.years || 2;

      const existing = db.prepare('SELECT id FROM skills WHERE user_id = ? AND LOWER(name) = LOWER(?)').get(userId, name);
      if (!existing) {
        db.prepare('INSERT INTO skills (user_id, name, category, proficiency_level, years_of_experience) VALUES (?, ?, ?, ?, ?)')
          .run(userId, name, category, level, yrs);
      }
    }
  }

  // Populate Experiences
  const experiences = parsedData.experiences || parsedData.experience || [];
  if (Array.isArray(experiences)) {
    for (const exp of experiences) {
      const company = (exp.company || exp.employer || 'Enterprise').trim();
      const title = (exp.title || exp.position || headline || 'Developer').trim();

      const existing = db.prepare('SELECT id FROM experiences WHERE user_id = ? AND company = ? AND title = ?').get(userId, company, title);
      if (!existing) {
        db.prepare(`
          INSERT INTO experiences (user_id, company, title, location, type, start_date, end_date, is_current, description, technologies)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
          userId,
          company,
          title,
          exp.location || 'Remote',
          exp.type || 'full-time',
          exp.start_date || '2022-01',
          exp.end_date || null,
          exp.is_current ? 1 : (exp.end_date ? 0 : 1),
          exp.description || 'Executed technical projects and systems engineering.',
          JSON.stringify(Array.isArray(exp.technologies) ? exp.technologies : [])
        );
      }
    }
  }

  // Populate Educations
  const educations = parsedData.educations || parsedData.education || [];
  if (Array.isArray(educations)) {
    for (const edu of educations) {
      const inst = (edu.institution || edu.school || edu.university || 'University').trim();
      const degree = (edu.degree || edu.qualification || 'Degree').trim();

      const existing = db.prepare('SELECT id FROM educations WHERE user_id = ? AND institution = ? AND degree = ?').get(userId, inst, degree);
      if (!existing) {
        db.prepare(`
          INSERT INTO educations (user_id, institution, degree, field_of_study, start_date, end_date, is_current, description)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
          userId,
          inst,
          degree,
          edu.field_of_study || edu.field || 'Information Technology',
          edu.start_date || '2019-09',
          edu.end_date || '2023-06',
          edu.is_current ? 1 : 0,
          edu.description || 'Completed curriculum with honors.'
        );
      }
    }
  }

  // Populate Projects
  const projects = parsedData.projects || [];
  if (Array.isArray(projects)) {
    for (const proj of projects) {
      const title = (proj.title || proj.name || '').trim();
      if (!title) continue;

      const existing = db.prepare('SELECT id FROM projects WHERE user_id = ? AND title = ?').get(userId, title);
      if (!existing) {
        db.prepare(`
          INSERT INTO projects (user_id, title, description, role, technologies, url, key_achievements)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `).run(
          userId,
          title,
          proj.description || 'Application development project.',
          proj.role || 'Developer',
          JSON.stringify(Array.isArray(proj.technologies) ? proj.technologies : []),
          proj.url || null,
          JSON.stringify(Array.isArray(proj.key_achievements) ? proj.key_achievements : [])
        );
      }
    }
  }

  // Populate Certifications
  const certs = parsedData.certifications || [];
  if (Array.isArray(certs)) {
    for (const cert of certs) {
      const name = typeof cert === 'string' ? cert.trim() : (cert.name || cert.title || '').trim();
      if (!name) continue;

      const existing = db.prepare('SELECT id FROM certifications WHERE user_id = ? AND name = ?').get(userId, name);
      if (!existing) {
        db.prepare(`
          INSERT INTO certifications (user_id, name, issuing_organization, issue_date, credential_id, credential_url)
          VALUES (?, ?, ?, ?, ?, ?)
        `).run(
          userId,
          name,
          cert.issuing_organization || cert.issuer || 'Certification Authority',
          cert.issue_date || '2023-01-01',
          cert.credential_id || null,
          cert.credential_url || null
        );
      }
    }
  }
}

app.post('/api/resumes/upload', authenticateToken, upload.single('resume'), async (req, res) => {
  if (!req.file) {
    return res.status(422).json({ message: 'Resume file is required.' });
  }

  try {
    const extractedText = await extractDocumentText(req.file.path, req.file.originalname);
    const parsedData = await ai.extractResume(extractedText);

    const insertResult = db.prepare(`
      INSERT INTO resumes (user_id, file_name, file_path, file_type, extracted_text, status, parsed_data)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      req.user.id,
      req.file.originalname,
      req.file.path,
      path.extname(req.file.originalname).replace('.', ''),
      extractedText,
      'analyzed',
      JSON.stringify(parsedData)
    );

    const resumeRecord = {
      id: Number(insertResult.lastInsertRowid),
      file_name: req.file.originalname,
      status: 'analyzed',
      parsed_data: parsedData,
    };

    return res.status(201).json({
      message: 'Resume uploaded and analyzed successfully',
      data: resumeRecord,
    });
  } catch (err) {
    console.error('Resume upload error:', err);
    return res.status(500).json({ message: 'Failed to process resume: ' + err.message });
  }
});

app.post('/api/resumes/upload-and-apply', authenticateToken, upload.single('resume'), async (req, res) => {
  if (!req.file) {
    return res.status(422).json({ message: 'Resume file is required.' });
  }

  try {
    const extractedText = await extractDocumentText(req.file.path, req.file.originalname);
    console.log(`[AI AutoFill] Parsing resume for user #${req.user.id}...`);

    const parsedData = await ai.extractResume(extractedText);
    console.log(`[AI AutoFill] AI extraction completed. Applying details to profile...`);

    // Insert resume record
    db.prepare(`
      INSERT INTO resumes (user_id, file_name, file_path, file_type, extracted_text, status, parsed_data)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      req.user.id,
      req.file.originalname,
      req.file.path,
      path.extname(req.file.originalname).replace('.', ''),
      extractedText,
      'analyzed',
      JSON.stringify(parsedData)
    );

    // Apply extracted details directly to candidate profile
    applyParsedDataToUser(req.user.id, parsedData);

    const updatedUser = getUserWithRelations(req.user.id);
    return res.json({
      message: 'Candidate profile populated with extracted CV details successfully!',
      user: updatedUser,
      parsed_data: parsedData,
    });
  } catch (err) {
    console.error('Resume upload-and-apply error:', err);
    return res.status(500).json({ message: 'Failed to extract and apply CV: ' + err.message });
  }
});

app.post('/api/resumes/:id/apply', authenticateToken, (req, res) => {
  try {
    const resume = db.prepare('SELECT * FROM resumes WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
    if (!resume) return res.status(404).json({ message: 'Resume not found.' });

    const parsedData = parseJsonSafe(resume.parsed_data);
    applyParsedDataToUser(req.user.id, parsedData);

    const updatedUser = getUserWithRelations(req.user.id);
    return res.json({
      message: 'Candidate profile populated with extracted CV details successfully!',
      user: updatedUser,
      parsed_data: parsedData,
    });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to apply resume to profile: ' + err.message });
  }
});

/* ==========================================================================
   4. JOB VACANCIES & SKILL GAP ANALYSIS
   ========================================================================== */

app.get('/api/jobs', authenticateToken, (req, res) => {
  const jobs = db.prepare('SELECT * FROM job_postings WHERE user_id = ? ORDER BY id DESC').all(req.user.id).map(j => {
    const reqs = db.prepare('SELECT * FROM job_requirements WHERE job_posting_id = ?').get(j.id);
    if (reqs) {
      reqs.required_skills = parseJsonSafe(reqs.required_skills, []);
      reqs.preferred_skills = parseJsonSafe(reqs.preferred_skills, []);
      reqs.responsibilities = parseJsonSafe(reqs.responsibilities, []);
      reqs.technical_requirements = parseJsonSafe(reqs.technical_requirements, []);
      reqs.soft_skills = parseJsonSafe(reqs.soft_skills, []);
      reqs.key_topics = parseJsonSafe(reqs.key_topics, []);
    }
    return {
      ...j,
      requirements: reqs || null,
    };
  });

  return res.json({ data: jobs });
});

app.post('/api/jobs', authenticateToken, async (req, res) => {
  const { job_title, raw_description, company, location } = req.body;
  if (!raw_description) {
    return res.status(422).json({ message: 'The raw description field is required.' });
  }

  try {
    console.log(`[Job Analysis] Analyzing job vacancy with AI...`);
    const analysis = await ai.analyzeJobVacancy(raw_description);

    const title = job_title || analysis.job_title || 'Software Professional';
    const comp = company || analysis.company || 'Enterprise';
    const loc = location || analysis.location || 'Remote';

    const insertResult = db.prepare(`
      INSERT INTO job_postings (user_id, job_title, company, location, raw_description, status, experience_level, education_requirements)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      req.user.id,
      title,
      comp,
      loc,
      raw_description,
      'analyzed',
      analysis.experience_level || 'Mid-Level',
      analysis.education_requirements || "Bachelor's Degree"
    );

    const jobId = Number(insertResult.lastInsertRowid);

    db.prepare(`
      INSERT INTO job_requirements (job_posting_id, required_skills, preferred_skills, responsibilities, technical_requirements, soft_skills, key_topics)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      jobId,
      JSON.stringify(analysis.required_skills || []),
      JSON.stringify(analysis.preferred_skills || []),
      JSON.stringify(analysis.responsibilities || []),
      JSON.stringify(analysis.technical_requirements || []),
      JSON.stringify(analysis.soft_skills || []),
      JSON.stringify(analysis.key_topics || [])
    );

    const gap = ai.calculateSkillGap(req.user.skills || [], analysis.required_skills || []);

    const createdJob = {
      id: jobId,
      user_id: req.user.id,
      job_title: title,
      company: comp,
      location: loc,
      raw_description,
      status: 'analyzed',
      experience_level: analysis.experience_level,
      education_requirements: analysis.education_requirements,
      requirements: analysis,
    };

    return res.status(201).json({
      message: 'Job vacancy created and analyzed successfully!',
      data: createdJob,
      gap,
    });
  } catch (err) {
    console.error('Job creation error:', err);
    return res.status(500).json({ message: 'Failed to analyze job: ' + err.message });
  }
});

app.get('/api/jobs/:id', authenticateToken, (req, res) => {
  const job = db.prepare('SELECT * FROM job_postings WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!job) return res.status(404).json({ message: 'Job posting not found.' });

  const reqs = db.prepare('SELECT * FROM job_requirements WHERE job_posting_id = ?').get(job.id);
  if (reqs) {
    reqs.required_skills = parseJsonSafe(reqs.required_skills, []);
    reqs.preferred_skills = parseJsonSafe(reqs.preferred_skills, []);
    reqs.responsibilities = parseJsonSafe(reqs.responsibilities, []);
    reqs.technical_requirements = parseJsonSafe(reqs.technical_requirements, []);
    reqs.soft_skills = parseJsonSafe(reqs.soft_skills, []);
    reqs.key_topics = parseJsonSafe(reqs.key_topics, []);
  }

  const gap = ai.calculateSkillGap(req.user.skills || [], reqs?.required_skills || []);
  return res.json({ data: { ...job, requirements: reqs }, gap });
});

app.delete('/api/jobs/:id', authenticateToken, (req, res) => {
  db.prepare('DELETE FROM job_postings WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
  return res.json({ message: 'Job posting deleted.' });
});

/* ==========================================================================
   5. MOCK INTERVIEWS & QUESTION GENERATION ENGINE
   ========================================================================== */

function checkUserEligibility(user) {
  const hasProfile = Boolean(
    user.profile &&
    (user.profile.full_name || user.profile.professional_headline || user.profile.professional_summary) ||
    (user.skills && user.skills.length > 0)
  );

  const jobCount = db.prepare('SELECT COUNT(*) as cnt FROM job_postings WHERE user_id = ?').get(user.id).cnt;
  const hasTargetJob = jobCount > 0 || (user.profile && user.profile.target_roles && user.profile.target_roles.length > 0);

  const canStart = hasProfile && hasTargetJob;
  const missing = [];
  if (!hasProfile) missing.push('Candidate Profile');
  if (!hasTargetJob) missing.push('Target Job Vacancy');

  const message = canStart
    ? 'User is eligible for AI interview question generation.'
    : `Candidate Profile and Target Job Required: You must complete your Candidate Profile and insert a Target Job before getting interview questions. Missing: ${missing.join(' and ')}.`;

  return { can_start: canStart, has_profile: hasProfile, has_target_job: hasTargetJob, message };
}

app.get('/api/interviews/eligibility', authenticateToken, (req, res) => {
  const eligibility = checkUserEligibility(req.user);
  return res.json(eligibility);
});

app.get('/api/interviews', authenticateToken, (req, res) => {
  const sessions = db.prepare('SELECT * FROM interview_sessions WHERE user_id = ? ORDER BY id DESC').all(req.user.id).map(s => {
    const questions = db.prepare('SELECT * FROM interview_questions WHERE interview_session_id = ? ORDER BY question_number ASC').all(s.id).map(q => {
      const answer = db.prepare('SELECT * FROM interview_answers WHERE interview_question_id = ?').get(q.id);
      let evaluation = null;
      if (answer) {
        evaluation = db.prepare('SELECT * FROM answer_evaluations WHERE interview_answer_id = ?').get(answer.id);
        if (evaluation) {
          evaluation.strengths = parseJsonSafe(evaluation.strengths, []);
          evaluation.weaknesses = parseJsonSafe(evaluation.weaknesses, []);
          evaluation.recommended_practice = parseJsonSafe(evaluation.recommended_practice, []);
        }
      }
      return {
        ...q,
        ideal_answer_points: parseJsonSafe(q.ideal_answer_points, []),
        answer: answer ? { ...answer, evaluation } : null,
      };
    });

    const jobPosting = s.job_posting_id ? db.prepare('SELECT * FROM job_postings WHERE id = ?').get(s.job_posting_id) : null;
    const report = db.prepare('SELECT * FROM interview_reports WHERE interview_session_id = ?').get(s.id);
    if (report) {
      report.strengths = parseJsonSafe(report.strengths, []);
      report.weaknesses = parseJsonSafe(report.weaknesses, []);
      report.recommended_next_steps = parseJsonSafe(report.recommended_next_steps, []);
    }

    return {
      ...s,
      questions,
      job_posting: jobPosting || null,
      report: report || null,
    };
  });

  return res.json({ data: sessions });
});

app.post('/api/interviews/start', authenticateToken, async (req, res) => {
  const eligibility = checkUserEligibility(req.user);
  if (!eligibility.can_start) {
    return res.status(422).json({
      message: eligibility.message,
      has_profile: eligibility.has_profile,
      has_target_job: eligibility.has_target_job,
      error_code: 'PROFILE_OR_JOB_REQUIRED',
    });
  }

  const { job_posting_id, category = 'Technical', mode = 'mock', difficulty = 'intermediate' } = req.body;

  try {
    let jobPosting = null;
    if (job_posting_id) {
      jobPosting = db.prepare('SELECT * FROM job_postings WHERE id = ? AND user_id = ?').get(job_posting_id, req.user.id);
    } else {
      jobPosting = db.prepare('SELECT * FROM job_postings WHERE user_id = ? ORDER BY id DESC').get(req.user.id);
    }

    const jobTitle = jobPosting?.job_title || req.user.profile?.target_roles?.[0] || req.user.profile?.professional_headline || 'Software Engineer';
    const candidateSkills = (req.user.skills || []).map(s => s.name);

    // Get past asked questions to avoid duplication
    const pastQuestions = db.prepare(`
      SELECT q.question_text FROM interview_questions q
      JOIN interview_sessions s ON q.interview_session_id = s.id
      WHERE s.user_id = ?
    `).all(req.user.id).map(r => r.question_text);

    console.log(`[Interview AI] Generating tailored interview questions for "${jobTitle}"...`);
    const questionsData = await ai.generateInterviewQuestions({
      jobTitle,
      category,
      difficulty,
      skills: candidateSkills,
      candidateProfile: req.user.profile || {},
      previousQuestions: pastQuestions,
      count: 10,
    });

    const sessionTitle = `${category} ${mode} Session (${jobTitle})`;
    const insertSession = db.prepare(`
      INSERT INTO interview_sessions (user_id, job_posting_id, title, mode, category, difficulty, status)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      req.user.id,
      jobPosting?.id || null,
      sessionTitle,
      mode,
      category,
      difficulty,
      'in_progress'
    );

    const sessionId = Number(insertSession.lastInsertRowid);

    const questions = [];
    for (let i = 0; i < questionsData.length; i++) {
      const q = questionsData[i];
      const insertQ = db.prepare(`
        INSERT INTO interview_questions (interview_session_id, question_number, category, question_text, context_note, ideal_answer_points, difficulty)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(
        sessionId,
        i + 1,
        q.category || category,
        q.question_text,
        q.context_note || '',
        JSON.stringify(q.ideal_answer_points || []),
        q.difficulty || difficulty
      );

      questions.push({
        id: Number(insertQ.lastInsertRowid),
        interview_session_id: sessionId,
        question_number: i + 1,
        category: q.category || category,
        question_text: q.question_text,
        context_note: q.context_note || '',
        ideal_answer_points: q.ideal_answer_points || [],
        difficulty: q.difficulty || difficulty,
      });
    }

    const sessionObj = {
      id: sessionId,
      user_id: req.user.id,
      job_posting_id: jobPosting?.id || null,
      title: sessionTitle,
      mode,
      category,
      difficulty,
      status: 'in_progress',
      questions,
      job_posting: jobPosting || null,
    };

    return res.status(201).json({
      message: 'Interview session created successfully!',
      data: sessionObj,
    });
  } catch (err) {
    console.error('Interview start error:', err);
    return res.status(500).json({ message: 'Failed to start interview: ' + err.message });
  }
});

app.get('/api/interviews/:id', authenticateToken, (req, res) => {
  const session = db.prepare('SELECT * FROM interview_sessions WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!session) return res.status(404).json({ message: 'Session not found.' });

  const questions = db.prepare('SELECT * FROM interview_questions WHERE interview_session_id = ? ORDER BY question_number ASC').all(session.id).map(q => {
    const answer = db.prepare('SELECT * FROM interview_answers WHERE interview_question_id = ?').get(q.id);
    let evaluation = null;
    if (answer) {
      evaluation = db.prepare('SELECT * FROM answer_evaluations WHERE interview_answer_id = ?').get(answer.id);
      if (evaluation) {
        evaluation.strengths = parseJsonSafe(evaluation.strengths, []);
        evaluation.weaknesses = parseJsonSafe(evaluation.weaknesses, []);
        evaluation.recommended_practice = parseJsonSafe(evaluation.recommended_practice, []);
      }
    }
    return {
      ...q,
      ideal_answer_points: parseJsonSafe(q.ideal_answer_points, []),
      answer: answer ? { ...answer, evaluation } : null,
    };
  });

  const jobPosting = session.job_posting_id ? db.prepare('SELECT * FROM job_postings WHERE id = ?').get(session.job_posting_id) : null;
  const report = db.prepare('SELECT * FROM interview_reports WHERE interview_session_id = ?').get(session.id);
  if (report) {
    report.strengths = parseJsonSafe(report.strengths, []);
    report.weaknesses = parseJsonSafe(report.weaknesses, []);
    report.recommended_next_steps = parseJsonSafe(report.recommended_next_steps, []);
  }

  return res.json({ data: { ...session, questions, job_posting: jobPosting || null, report: report || null } });
});

app.post('/api/interviews/:sessionId/questions/:questionId/answer', authenticateToken, async (req, res) => {
  const { answer_text } = req.body;
  if (!answer_text) return res.status(422).json({ message: 'Answer text is required.' });

  try {
    const question = db.prepare(`
      SELECT q.* FROM interview_questions q
      JOIN interview_sessions s ON q.interview_session_id = s.id
      WHERE q.id = ? AND s.id = ? AND s.user_id = ?
    `).get(req.params.questionId, req.params.sessionId, req.user.id);

    if (!question) return res.status(404).json({ message: 'Question not found.' });

    console.log(`[Evaluation AI] Scoring answer for Q#${question.question_number}...`);
    const evalResult = await ai.evaluateAnswer({
      questionText: question.question_text,
      answerText: answer_text,
      category: question.category,
      difficulty: question.difficulty,
    });

    const followUp = await ai.generateFollowUp({
      questionText: question.question_text,
      answerText: answer_text,
    });

    const followUpQ = followUp.is_needed ? followUp.follow_up_question : null;

    db.prepare(`
      INSERT INTO interview_answers (interview_question_id, answer_text, follow_up_question)
      VALUES (?, ?, ?)
      ON CONFLICT(interview_question_id) DO UPDATE SET
        answer_text = excluded.answer_text,
        follow_up_question = excluded.follow_up_question
    `).run(question.id, answer_text, followUpQ);

    const answer = db.prepare('SELECT * FROM interview_answers WHERE interview_question_id = ?').get(question.id);

    db.prepare(`
      INSERT INTO answer_evaluations (interview_answer_id, overall_score, technical_accuracy, clarity_structure, relevance, conciseness, star_format_score, strengths, weaknesses, coaching_feedback, recommended_practice, memory_candidates)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(interview_answer_id) DO UPDATE SET
        overall_score = excluded.overall_score,
        technical_accuracy = excluded.technical_accuracy,
        clarity_structure = excluded.clarity_structure,
        relevance = excluded.relevance,
        conciseness = excluded.conciseness,
        star_format_score = excluded.star_format_score,
        strengths = excluded.strengths,
        weaknesses = excluded.weaknesses,
        coaching_feedback = excluded.coaching_feedback,
        recommended_practice = excluded.recommended_practice,
        memory_candidates = excluded.memory_candidates
    `).run(
      answer.id,
      evalResult.overall_score || 80,
      evalResult.technical_accuracy || 80,
      evalResult.clarity_structure || 80,
      evalResult.relevance || 80,
      evalResult.conciseness || 80,
      evalResult.star_format_score || 80,
      JSON.stringify(evalResult.strengths || []),
      JSON.stringify(evalResult.weaknesses || []),
      evalResult.coaching_feedback || 'Well structured response.',
      JSON.stringify(evalResult.recommended_practice || []),
      JSON.stringify(evalResult.memory_candidates || [])
    );

    // Auto-record memory if enabled
    if (req.user.settings?.memory_enabled && Array.isArray(evalResult.memory_candidates)) {
      for (const m of evalResult.memory_candidates) {
        if (m.topic && m.description) {
          db.prepare(`
            INSERT INTO candidate_memories (user_id, source_interview_session_id, type, topic, description, sentiment)
            VALUES (?, ?, ?, ?, ?, ?)
          `).run(req.user.id, Number(req.params.sessionId), 'interview_memory', m.topic, m.description, m.sentiment || 'strength');
        }
      }
    }

    const evaluation = db.prepare('SELECT * FROM answer_evaluations WHERE interview_answer_id = ?').get(answer.id);
    if (evaluation) {
      evaluation.strengths = parseJsonSafe(evaluation.strengths, []);
      evaluation.weaknesses = parseJsonSafe(evaluation.weaknesses, []);
      evaluation.recommended_practice = parseJsonSafe(evaluation.recommended_practice, []);
    }

    return res.json({
      message: 'Answer evaluated successfully!',
      answer: { ...answer, evaluation },
    });
  } catch (err) {
    console.error('Answer evaluation error:', err);
    return res.status(500).json({ message: 'Failed to evaluate answer: ' + err.message });
  }
});

app.post('/api/interviews/:sessionId/questions/:questionId/follow-up', authenticateToken, (req, res) => {
  const { follow_up_answer } = req.body;
  db.prepare('UPDATE interview_answers SET follow_up_answer = ? WHERE interview_question_id = ?').run(follow_up_answer, req.params.questionId);
  return res.json({ message: 'Follow-up answer submitted.' });
});

app.post('/api/interviews/:id/complete', authenticateToken, (req, res) => {
  try {
    const session = db.prepare('SELECT * FROM interview_sessions WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
    if (!session) return res.status(404).json({ message: 'Session not found.' });

    // Aggregate scores from answer_evaluations
    const scores = db.prepare(`
      SELECT ae.overall_score, ae.technical_accuracy, ae.strengths, ae.weaknesses
      FROM answer_evaluations ae
      JOIN interview_answers ia ON ae.interview_answer_id = ia.id
      JOIN interview_questions iq ON ia.interview_question_id = iq.id
      WHERE iq.interview_session_id = ?
    `).all(session.id);

    let avgScore = 82;
    let strengths = ['Solid technical fundamentals', 'Effective problem breakdown'];
    let weaknesses = ['Quantify impact with more measurable metrics'];

    if (scores.length > 0) {
      const sum = scores.reduce((acc, s) => acc + (s.overall_score || 0), 0);
      avgScore = Math.round(sum / scores.length);
      const allStr = scores.flatMap(s => parseJsonSafe(s.strengths, []));
      const allWeak = scores.flatMap(s => parseJsonSafe(s.weaknesses, []));
      if (allStr.length) strengths = [...new Set(allStr)].slice(0, 4);
      if (allWeak.length) weaknesses = [...new Set(allWeak)].slice(0, 4);
    }

    const readinessPct = Math.min(100, Math.max(50, avgScore));

    db.prepare(`
      INSERT INTO interview_reports (interview_session_id, overall_score, readiness_percentage, summary, strengths, weaknesses, recommended_next_steps)
      VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(interview_session_id) DO UPDATE SET
        overall_score = excluded.overall_score,
        readiness_percentage = excluded.readiness_percentage,
        summary = excluded.summary,
        strengths = excluded.strengths,
        weaknesses = excluded.weaknesses,
        recommended_next_steps = excluded.recommended_next_steps
    `).run(
      session.id,
      avgScore,
      readinessPct,
      `Candidate completed the ${session.category} mock session with an overall readiness score of ${readinessPct}%.`,
      JSON.stringify(strengths),
      JSON.stringify(weaknesses),
      JSON.stringify(['Focus on system design trade-offs', 'Practice high-pressure STAR behavioral responses'])
    );

    db.prepare('UPDATE interview_sessions SET status = ?, overall_score = ? WHERE id = ?').run('completed', avgScore, session.id);

    const report = db.prepare('SELECT * FROM interview_reports WHERE interview_session_id = ?').get(session.id);
    if (report) {
      report.strengths = parseJsonSafe(report.strengths, []);
      report.weaknesses = parseJsonSafe(report.weaknesses, []);
      report.recommended_next_steps = parseJsonSafe(report.recommended_next_steps, []);
    }

    return res.json({
      message: 'Session completed successfully!',
      session: { ...session, status: 'completed', overall_score: avgScore },
      report,
    });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to complete session: ' + err.message });
  }
});

app.get('/api/interviews/:id/report', authenticateToken, (req, res) => {
  const report = db.prepare(`
    SELECT r.* FROM interview_reports r
    JOIN interview_sessions s ON r.interview_session_id = s.id
    WHERE r.interview_session_id = ? AND s.user_id = ?
  `).get(req.params.id, req.user.id);

  if (!report) return res.status(404).json({ message: 'Report not found.' });

  report.strengths = parseJsonSafe(report.strengths, []);
  report.weaknesses = parseJsonSafe(report.weaknesses, []);
  report.recommended_next_steps = parseJsonSafe(report.recommended_next_steps, []);

  return res.json({ data: report });
});

app.post('/api/interviews/chat', authenticateToken, async (req, res) => {
  const { message, history } = req.body;
  if (!message) return res.status(422).json({ message: 'Message is required.' });

  try {
    const reply = await ai.chatWithAI({
      message,
      history: history || [],
      userProfile: req.user,
    });
    return res.json({ message: reply });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to chat with AI: ' + err.message });
  }
});

/* ==========================================================================
   6. PREPARATION PLANS
   ========================================================================== */

app.get('/api/plans/current', authenticateToken, (req, res) => {
  const plan = db.prepare('SELECT * FROM preparation_plans WHERE user_id = ? AND status = ? ORDER BY id DESC').get(req.user.id, 'active');
  if (!plan) return res.json({ data: null });

  const items = db.prepare('SELECT * FROM preparation_plan_items WHERE preparation_plan_id = ? ORDER BY day_number ASC').all(plan.id).map(i => ({
    ...i,
    is_completed: Boolean(i.is_completed),
    recommended_tasks: parseJsonSafe(i.recommended_tasks, []),
    target_skills: parseJsonSafe(i.target_skills, []),
  }));

  return res.json({ data: { ...plan, items } });
});

app.post('/api/plans/generate', authenticateToken, async (req, res) => {
  const { job_posting_id } = req.body;

  try {
    const jobPosting = job_posting_id
      ? db.prepare('SELECT * FROM job_postings WHERE id = ? AND user_id = ?').get(job_posting_id, req.user.id)
      : db.prepare('SELECT * FROM job_postings WHERE user_id = ? ORDER BY id DESC').get(req.user.id);

    const jobTitle = jobPosting?.job_title || req.user.profile?.target_roles?.[0] || 'Software Engineer';
    const skills = (req.user.skills || []).map(s => s.name);

    console.log(`[Plan AI] Generating 7-day interview plan for ${jobTitle}...`);
    const planData = await ai.generatePlan({ jobTitle, skills, missingSkills: ['System Design', 'Cloud Architecture'] });

    // Archive previous plans
    db.prepare('UPDATE preparation_plans SET status = ? WHERE user_id = ?').run('archived', req.user.id);

    const insertPlan = db.prepare(`
      INSERT INTO preparation_plans (user_id, job_posting_id, title, overall_summary, status)
      VALUES (?, ?, ?, ?, ?)
    `).run(
      req.user.id,
      jobPosting?.id || null,
      planData.title || `7-Day Readiness Plan for ${jobTitle}`,
      planData.overall_summary || 'Targeted preparation plan',
      'active'
    );

    const planId = Number(insertPlan.lastInsertRowid);
    const items = [];

    const rawItems = planData.items && Array.isArray(planData.items) && planData.items.length > 0
      ? planData.items
      : [
          { day_number: 1, title: 'Core Fundamentals & DSA', focus_area: 'Data Structures', description: 'Review arrays, hash maps, and recursion.', recommended_tasks: ['Solve 3 LeetCode problems'], target_skills: ['Problem Solving'] },
          { day_number: 2, title: 'API Design & Backend Patterns', focus_area: 'System Design', description: 'Design idempotent REST endpoints.', recommended_tasks: ['Diagram microservice architecture'], target_skills: ['REST APIs'] },
          { day_number: 3, title: 'Database Optimization & SQL', focus_area: 'Databases', description: 'Index tuning and query performance.', recommended_tasks: ['Explain EXPLAIN plans'], target_skills: ['SQL'] },
          { day_number: 4, title: 'Frontend Architecture & State', focus_area: 'Frontend', description: 'Component lifecycles and caching.', recommended_tasks: ['Build custom hooks'], target_skills: ['React'] },
          { day_number: 5, title: 'Security & Auth Best Practices', focus_area: 'Security', description: 'OWASP Top 10 prevention.', recommended_tasks: ['Audit JWT token refresh flow'], target_skills: ['Security'] },
          { day_number: 6, title: 'STAR Behavioral Framework', focus_area: 'Behavioral', description: 'Prepare leadership and conflict stories.', recommended_tasks: ['Draft 4 STAR stories'], target_skills: ['Communication'] },
          { day_number: 7, title: 'Full Mock Interview Simulation', focus_area: 'Simulation', description: 'Complete a timed mock interview.', recommended_tasks: ['Review evaluation report'], target_skills: ['Confidence'] },
        ];

    for (const item of rawItems) {
      const insertItem = db.prepare(`
        INSERT INTO preparation_plan_items (preparation_plan_id, day_number, title, focus_area, description, recommended_tasks, target_skills, is_completed)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        planId,
        item.day_number,
        item.title,
        item.focus_area || 'General',
        item.description || '',
        JSON.stringify(item.recommended_tasks || []),
        JSON.stringify(item.target_skills || []),
        0
      );

      items.push({
        id: Number(insertItem.lastInsertRowid),
        preparation_plan_id: planId,
        day_number: item.day_number,
        title: item.title,
        focus_area: item.focus_area,
        description: item.description,
        recommended_tasks: item.recommended_tasks || [],
        target_skills: item.target_skills || [],
        is_completed: false,
      });
    }

    return res.status(201).json({
      message: 'Preparation plan generated successfully!',
      data: {
        id: planId,
        user_id: req.user.id,
        title: planData.title,
        overall_summary: planData.overall_summary,
        status: 'active',
        items,
      },
    });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to generate plan: ' + err.message });
  }
});

app.put('/api/plans/items/:itemId/toggle', authenticateToken, (req, res) => {
  const item = db.prepare(`
    SELECT i.* FROM preparation_plan_items i
    JOIN preparation_plans p ON i.preparation_plan_id = p.id
    WHERE i.id = ? AND p.user_id = ?
  `).get(req.params.itemId, req.user.id);

  if (!item) return res.status(404).json({ message: 'Plan item not found.' });

  const newStatus = item.is_completed ? 0 : 1;
  db.prepare('UPDATE preparation_plan_items SET is_completed = ? WHERE id = ?').run(newStatus, item.id);

  return res.json({ message: 'Item updated.', is_completed: Boolean(newStatus) });
});

/* ==========================================================================
   7. CANDIDATE AI MEMORY PRIVACY & MANAGEMENT
   ========================================================================== */

app.get('/api/memories', authenticateToken, (req, res) => {
  const memories = db.prepare('SELECT * FROM candidate_memories WHERE user_id = ? ORDER BY id DESC').all(req.user.id).map(m => ({
    ...m,
    is_active: Boolean(m.is_active),
  }));
  return res.json({ data: memories });
});

app.put('/api/memories/:id', authenticateToken, (req, res) => {
  const { is_active, description } = req.body;
  db.prepare(`
    UPDATE candidate_memories SET
      is_active = COALESCE(?, is_active),
      description = COALESCE(?, description)
    WHERE id = ? AND user_id = ?
  `).run(
    is_active !== undefined ? (is_active ? 1 : 0) : null,
    description || null,
    req.params.id,
    req.user.id
  );
  return res.json({ message: 'Memory updated.' });
});

app.delete('/api/memories/:id', authenticateToken, (req, res) => {
  db.prepare('DELETE FROM candidate_memories WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
  return res.json({ message: 'Memory removed.' });
});

app.post('/api/memories/clear', authenticateToken, (req, res) => {
  db.prepare('DELETE FROM candidate_memories WHERE user_id = ?').run(req.user.id);
  return res.json({ message: 'All candidate memories cleared.' });
});

/* ==========================================================================
   8. STORY BANK (STAR METHOD)
   ========================================================================== */

app.get('/api/stories', authenticateToken, (req, res) => {
  const stories = db.prepare('SELECT * FROM stories WHERE user_id = ? ORDER BY id DESC').all(req.user.id).map(s => ({
    ...s,
    skills: parseJsonSafe(s.skills, []),
  }));
  return res.json({ data: stories });
});

app.post('/api/stories', authenticateToken, (req, res) => {
  const { title, situation, task, action, result, skills, category } = req.body;
  if (!title || !situation || !task || !action || !result) {
    return res.status(422).json({ message: 'All STAR components (situation, task, action, result) are required.' });
  }

  const insert = db.prepare(`
    INSERT INTO stories (user_id, title, situation, task, action, result, skills, category)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    req.user.id,
    title,
    situation,
    task,
    action,
    result,
    JSON.stringify(Array.isArray(skills) ? skills : []),
    category || 'general'
  );

  return res.status(201).json({
    message: 'Story created successfully!',
    data: {
      id: Number(insert.lastInsertRowid),
      user_id: req.user.id,
      title,
      situation,
      task,
      action,
      result,
      skills: Array.isArray(skills) ? skills : [],
      category: category || 'general',
    },
  });
});

app.get('/api/stories/:id', authenticateToken, (req, res) => {
  const story = db.prepare('SELECT * FROM stories WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!story) return res.status(404).json({ message: 'Story not found.' });
  return res.json({ data: { ...story, skills: parseJsonSafe(story.skills, []) } });
});

app.delete('/api/stories/:id', authenticateToken, (req, res) => {
  db.prepare('DELETE FROM stories WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
  return res.json({ message: 'Story deleted.' });
});

/* ==========================================================================
   9. DASHBOARD ANALYTICS & PROGRESS
   ========================================================================== */

app.get('/api/progress/overview', authenticateToken, (req, res) => {
  const totalSessions = db.prepare('SELECT COUNT(*) as cnt FROM interview_sessions WHERE user_id = ?').get(req.user.id).cnt;
  const completedSessions = db.prepare('SELECT COUNT(*) as cnt FROM interview_sessions WHERE user_id = ? AND status = ?').get(req.user.id, 'completed').cnt;
  
  const avgScoreRow = db.prepare('SELECT AVG(overall_score) as avg_score FROM interview_sessions WHERE user_id = ? AND overall_score IS NOT NULL').get(req.user.id);
  const avgScore = (completedSessions > 0 && avgScoreRow.avg_score) ? Math.round(avgScoreRow.avg_score) : 0;

  const totalQuestionsRow = db.prepare(`
    SELECT COUNT(*) as cnt FROM interview_answers ia
    JOIN interview_questions iq ON ia.interview_question_id = iq.id
    JOIN interview_sessions s ON iq.interview_session_id = s.id
    WHERE s.user_id = ?
  `).get(req.user.id);
  const totalQuestions = totalQuestionsRow ? totalQuestionsRow.cnt : 0;

  const totalSkills = db.prepare('SELECT COUNT(*) as cnt FROM skills WHERE user_id = ?').get(req.user.id).cnt;
  const totalStories = db.prepare('SELECT COUNT(*) as cnt FROM stories WHERE user_id = ?').get(req.user.id).cnt;

  const recentSessions = db.prepare('SELECT * FROM interview_sessions WHERE user_id = ? ORDER BY id DESC LIMIT 5').all(req.user.id);

  // Compute category scores dynamically from evaluated answers if any exist
  let categoryScores = [];

  if (completedSessions > 0 || totalQuestions > 0) {
    const evals = db.prepare(`
      SELECT ae.overall_score, ae.technical_accuracy, s.category as session_category
      FROM answer_evaluations ae
      JOIN interview_answers ia ON ae.interview_answer_id = ia.id
      JOIN interview_questions iq ON ia.interview_question_id = iq.id
      JOIN interview_sessions s ON iq.interview_session_id = s.id
      WHERE s.user_id = ?
    `).all(req.user.id);

    if (evals.length > 0) {
      const avgTech = Math.round(evals.reduce((a, e) => a + (e.technical_accuracy || e.overall_score || 0), 0) / evals.length);
      const avgOverall = Math.round(evals.reduce((a, e) => a + (e.overall_score || 0), 0) / evals.length);
      categoryScores = [
        { category: 'Technical', score: avgTech },
        { category: 'Behavioral STAR', score: Math.round(avgOverall * 0.95) },
        { category: 'Communication', score: Math.round(avgOverall * 0.92) },
        { category: 'Problem Solving', score: Math.round(avgOverall * 0.98) },
      ];
    }
  }

  // Active Target Job for user
  const targetJob = db.prepare('SELECT * FROM job_postings WHERE user_id = ? ORDER BY id DESC LIMIT 1').get(req.user.id);
  if (targetJob) {
    const reqs = db.prepare('SELECT * FROM job_requirements WHERE job_posting_id = ?').get(targetJob.id);
    if (reqs) {
      reqs.required_skills = parseJsonSafe(reqs.required_skills, []);
    }
    targetJob.requirements = reqs;
  }

  // Recent memories
  const recentMemories = db.prepare('SELECT * FROM candidate_memories WHERE user_id = ? AND is_active = 1 ORDER BY id DESC LIMIT 5').all(req.user.id);

  return res.json({
    data: {
      total_sessions: totalSessions,
      completed_sessions: completedSessions,
      total_questions_answered: totalQuestions,
      average_score: avgScore,
      readiness_percentage: completedSessions > 0 ? Math.min(100, Math.max(0, avgScore)) : 0,
      category_scores: categoryScores,
      total_skills: totalSkills,
      total_stories: totalStories,
      recent_sessions: recentSessions,
      target_job: targetJob || null,
      memory_insights: {
        recent_memories: recentMemories,
        strengths: recentMemories.filter(m => m.sentiment === 'strength').map(m => m.topic),
        weaknesses: recentMemories.filter(m => m.sentiment === 'weakness' || m.sentiment === 'gap').map(m => m.topic),
      },
    },
  });
});

/* ==========================================================================
   10. AI CV BUILDER ROUTES
   ========================================================================== */

app.post('/api/cv-builder/questions', authenticateToken, async (req, res) => {
  const { target_role } = req.body;
  const user = req.user;

  try {
    const role = target_role || user.profile?.target_roles?.[0] || user.profile?.professional_headline || 'Software Professional';
    console.log(`[CV Builder] Generating CV questions for role: "${role}"...`);

    const result = await ai.generateCvQuestions({
      targetRole: role,
      userContext: user,
    });

    // Compute prefilled answers from existing user profile if available
    const prefilled = {
      full_name: user.profile?.full_name || user.name || '',
      headline: user.profile?.professional_headline || role,
      email: user.email || '',
      phone: user.profile?.phone || '',
      location: user.profile?.location || '',
      website: '',
      summary: user.profile?.professional_summary || '',
      technical_skills: (user.skills || []).map(s => s.name).join(', '),
      soft_skills: 'Problem Solving, Team Collaboration, Strategic Planning',
      experience_details: (user.experiences || []).map(e => `Company: ${e.company}\nTitle: ${e.title}\nDates: ${e.start_date || ''} - ${e.end_date || 'Present'}\nDetails: ${e.description || ''}`).join('\n\n'),
      education_details: (user.educations || []).map(ed => `Institution: ${ed.institution}\nDegree: ${ed.degree} (${ed.field_of_study || ''})\nDates: ${ed.start_date || ''} - ${ed.end_date || ''}\nDetails: ${ed.description || ''}`).join('\n\n'),
      project_details: (user.projects || []).map(p => `Project: ${p.title}\nRole: ${p.role || 'Developer'}\nTech Stack: ${(p.technologies || []).join(', ')}\nDetails: ${p.description || ''}`).join('\n\n'),
      certifications_list: (user.certifications || []).map(c => `${c.name} (${c.issuing_organization || ''})`).join(', '),
      languages_list: (user.profile?.languages || ['English']).join(', '),
    };

    return res.json({
      target_role: role,
      categories: result.categories || [],
      prefilled,
    });
  } catch (err) {
    console.error('CV questions generation error:', err);
    return res.status(500).json({ message: 'Failed to generate CV questions: ' + err.message });
  }
});

app.post('/api/cv-builder/enhance-section', authenticateToken, async (req, res) => {
  const { section_type, raw_input, target_role } = req.body;
  if (!raw_input) return res.status(422).json({ message: 'Raw input is required.' });

  try {
    const role = target_role || req.user.profile?.target_roles?.[0] || 'Software Professional';
    const result = await ai.enhanceCvSection({
      sectionType: section_type || 'experience',
      rawInput: raw_input,
      targetRole: role,
    });
    return res.json(result);
  } catch (err) {
    console.error('CV enhance section error:', err);
    return res.status(500).json({ message: 'Failed to enhance section: ' + err.message });
  }
});

app.post('/api/cv-builder/build', authenticateToken, async (req, res) => {
  const { answers, target_role, template_id } = req.body;
  if (!answers || typeof answers !== 'object') {
    return res.status(422).json({ message: 'Answers object is required.' });
  }

  try {
    const role = target_role || req.user.profile?.target_roles?.[0] || 'Software Professional';
    console.log(`[CV Builder] Synthesizing full CV for "${role}" with template "${template_id || 'modern_executive'}"...`);
    
    const cvData = await ai.synthesizeCv({
      answers,
      targetRole: role,
    });

    return res.json({
      message: 'CV built successfully!',
      template_id: template_id || 'modern_executive',
      cv_data: cvData,
    });
  } catch (err) {
    console.error('CV build error:', err);
    return res.status(500).json({ message: 'Failed to build CV: ' + err.message });
  }
});

app.get('/api/cv-builder/saved', authenticateToken, (req, res) => {
  const list = db.prepare('SELECT * FROM built_cvs WHERE user_id = ? ORDER BY id DESC').all(req.user.id).map(c => ({
    ...c,
    cv_data: parseJsonSafe(c.cv_data),
  }));
  return res.json({ data: list });
});

app.post('/api/cv-builder/save', authenticateToken, (req, res) => {
  const { title, template_id, cv_data } = req.body;
  if (!cv_data) return res.status(422).json({ message: 'CV data is required.' });

  try {
    const insert = db.prepare(`
      INSERT INTO built_cvs (user_id, template_id, title, cv_data, updated_at)
      VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
    `).run(
      req.user.id,
      template_id || 'modern_executive',
      title || 'My Professional CV',
      JSON.stringify(cv_data)
    );

    return res.status(201).json({
      message: 'CV saved successfully!',
      id: Number(insert.lastInsertRowid),
    });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to save CV: ' + err.message });
  }
});

app.delete('/api/cv-builder/saved/:id', authenticateToken, (req, res) => {
  db.prepare('DELETE FROM built_cvs WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
  return res.json({ message: 'CV deleted successfully.' });
});

// Root & Health check
app.get('/', (req, res) => {
  return res.json({ name: 'AI Powered Interview Preparation API', status: 'healthy', version: '2.0.0' });
});

// Start Server
app.listen(PORT, '0.0.0.0', () => {
  console.log(`\x1b[32m[Node Backend] Server running on http://127.0.0.1:${PORT}\x1b[0m`);
});
