const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const bcrypt = require('bcryptjs');
const AdmZip = require('adm-zip');
const pdfParse = require('pdf-parse');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '.env') });

const { supabase, parseJsonSafe, getUserWithRelations } = require('./db');
const { generateToken, authenticateToken } = require('./auth');
const ai = require('./aiService');

const app = express();
const PORT = process.env.PORT || 8000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use((req, res, next) => {
  if (req.body === undefined) req.body = {};
  next();
});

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

app.post('/api/auth/register', async (req, res) => {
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
    const normalizedEmail = email.trim().toLowerCase();
    const { data: existing, error: existErr } = await supabase
      .from('users')
      .select('id')
      .eq('email', normalizedEmail)
      .maybeSingle();

    if (existErr) throw existErr;
    if (existing) {
      return res.status(422).json({ message: 'An account with this email already exists.' });
    }

    const hashedPassword = bcrypt.hashSync(password, 10);
    const { data: createdUser, error: userErr } = await supabase
      .from('users')
      .insert({ name: name.trim(), email: normalizedEmail, password: hashedPassword })
      .select('id')
      .single();

    if (userErr) throw userErr;
    const userId = createdUser.id;

    // Create default profile & settings
    const [profileRes, settingsRes] = await Promise.all([
      supabase.from('profiles').insert({
        user_id: userId,
        full_name: name.trim(),
        professional_headline: null,
      }),
      supabase.from('user_settings').insert({ user_id: userId }),
    ]);

    if (profileRes.error) throw profileRes.error;
    if (settingsRes.error) throw settingsRes.error;

    const user = await getUserWithRelations(userId);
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

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(422).json({ message: 'Email and password are required.' });
  }

  try {
    const normalizedEmail = email.trim().toLowerCase();
    const { data: userRow, error } = await supabase
      .from('users')
      .select('*')
      .eq('email', normalizedEmail)
      .maybeSingle();

    if (error) throw error;
    if (!userRow || !bcrypt.compareSync(password, userRow.password)) {
      return res.status(422).json({ message: 'Invalid email or password.' });
    }

    const user = await getUserWithRelations(userRow.id);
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

app.put('/api/profile', authenticateToken, async (req, res) => {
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
    const rolesArr = Array.isArray(target_roles) ? target_roles : (target_roles ? [target_roles] : []);
    const langsArr = Array.isArray(languages) ? languages : ['English'];

    const { error: profileErr } = await supabase
      .from('profiles')
      .upsert(
        {
          user_id: req.user.id,
          full_name: full_name || req.user.name,
          professional_headline: professional_headline || null,
          location: location || null,
          phone: phone || null,
          career_goal: career_goal || null,
          professional_summary: professional_summary || null,
          target_roles: rolesArr,
          languages: langsArr,
        },
        { onConflict: 'user_id' }
      );

    if (profileErr) throw profileErr;

    if (full_name) {
      const { error: userErr } = await supabase
        .from('users')
        .update({ name: full_name })
        .eq('id', req.user.id);
      if (userErr) throw userErr;
    }

    const updatedUser = await getUserWithRelations(req.user.id);
    return res.json({ message: 'Profile updated successfully!', user: updatedUser });
  } catch (err) {
    console.error('Profile update error:', err);
    return res.status(500).json({ message: 'Failed to update profile: ' + err.message });
  }
});

// Skills
app.post('/api/profile/skills', authenticateToken, async (req, res) => {
  const { name, category, proficiency_level, years_of_experience } = req.body;
  if (!name) return res.status(422).json({ message: 'Skill name is required.' });

  try {
    const { data: existing, error: existErr } = await supabase
      .from('skills')
      .select('id')
      .eq('user_id', req.user.id)
      .ilike('name', name.trim())
      .maybeSingle();

    if (existErr) throw existErr;

    if (existing) {
      const { error: updErr } = await supabase
        .from('skills')
        .update({
          category: category || 'technical',
          proficiency_level: proficiency_level || 'intermediate',
          years_of_experience: years_of_experience || 2,
        })
        .eq('id', existing.id);
      if (updErr) throw updErr;
    } else {
      const { error: insErr } = await supabase.from('skills').insert({
        user_id: req.user.id,
        name: name.trim(),
        category: category || 'technical',
        proficiency_level: proficiency_level || 'intermediate',
        years_of_experience: years_of_experience || 2,
      });
      if (insErr) throw insErr;
    }

    return res.json({ message: 'Skill saved successfully!', user: await getUserWithRelations(req.user.id) });
  } catch (err) {
    console.error('Skill save error:', err);
    return res.status(500).json({ message: 'Failed to save skill.' });
  }
});

app.delete('/api/profile/skills/:id', authenticateToken, async (req, res) => {
  try {
    const { error } = await supabase
      .from('skills')
      .delete()
      .eq('id', req.params.id)
      .eq('user_id', req.user.id);
    if (error) throw error;
    return res.json({ message: 'Skill deleted.', user: await getUserWithRelations(req.user.id) });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to delete skill.' });
  }
});

// Education
app.post('/api/profile/education', authenticateToken, async (req, res) => {
  const { institution, degree, field_of_study, start_date, end_date, is_current, description } = req.body;
  if (!institution || !degree) return res.status(422).json({ message: 'Institution and degree are required.' });

  try {
    const { error } = await supabase.from('educations').insert({
      user_id: req.user.id,
      institution,
      degree,
      field_of_study: field_of_study || null,
      start_date: start_date || null,
      end_date: end_date || null,
      is_current: Boolean(is_current),
      description: description || null,
    });
    if (error) throw error;
    return res.json({ message: 'Education added successfully!', user: await getUserWithRelations(req.user.id) });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to add education.' });
  }
});

app.delete('/api/profile/education/:id', authenticateToken, async (req, res) => {
  try {
    const { error } = await supabase
      .from('educations')
      .delete()
      .eq('id', req.params.id)
      .eq('user_id', req.user.id);
    if (error) throw error;
    return res.json({ message: 'Education deleted.', user: await getUserWithRelations(req.user.id) });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to delete education.' });
  }
});

// Experience
app.post('/api/profile/experience', authenticateToken, async (req, res) => {
  const { company, title, location, type, start_date, end_date, is_current, description, technologies } = req.body;
  if (!company || !title) return res.status(422).json({ message: 'Company and title are required.' });

  try {
    const { error } = await supabase.from('experiences').insert({
      user_id: req.user.id,
      company,
      title,
      location: location || null,
      type: type || 'full-time',
      start_date: start_date || null,
      end_date: end_date || null,
      is_current: Boolean(is_current),
      description: description || null,
      technologies: Array.isArray(technologies) ? technologies : [],
    });
    if (error) throw error;
    return res.json({ message: 'Experience added successfully!', user: await getUserWithRelations(req.user.id) });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to add experience.' });
  }
});

app.delete('/api/profile/experience/:id', authenticateToken, async (req, res) => {
  try {
    const { error } = await supabase
      .from('experiences')
      .delete()
      .eq('id', req.params.id)
      .eq('user_id', req.user.id);
    if (error) throw error;
    return res.json({ message: 'Experience deleted.', user: await getUserWithRelations(req.user.id) });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to delete experience.' });
  }
});

// Projects
app.post('/api/profile/projects', authenticateToken, async (req, res) => {
  const { title, description, role, technologies, url, key_achievements } = req.body;
  if (!title) return res.status(422).json({ message: 'Project title is required.' });

  try {
    const cleanTitle = String(title).replace(/^#{1,6}\s+/gm, '').trim();
    const cleanDescription = description ? String(description).replace(/^#{1,6}\s+/gm, '').trim() : null;
    const { error } = await supabase.from('projects').insert({
      user_id: req.user.id,
      title: cleanTitle,
      description: cleanDescription,
      role: role || null,
      technologies: Array.isArray(technologies) ? technologies : [],
      url: url || null,
      key_achievements: Array.isArray(key_achievements) ? key_achievements : [],
    });
    if (error) throw error;
    return res.json({ message: 'Project added successfully!', user: await getUserWithRelations(req.user.id) });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to add project.' });
  }
});

app.delete('/api/profile/projects/:id', authenticateToken, async (req, res) => {
  try {
    const { error } = await supabase
      .from('projects')
      .delete()
      .eq('id', req.params.id)
      .eq('user_id', req.user.id);
    if (error) throw error;
    return res.json({ message: 'Project deleted.', user: await getUserWithRelations(req.user.id) });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to delete project.' });
  }
});

// Settings
app.get('/api/settings', authenticateToken, (req, res) => {
  return res.json({ data: req.user.settings });
});

app.put('/api/settings', authenticateToken, async (req, res) => {
  const { memory_enabled, voice_enabled, immediate_feedback, preferred_ai_model, preferred_language, dark_mode } = req.body;

  try {
    const updates = {};
    if (memory_enabled !== undefined) updates.memory_enabled = Boolean(memory_enabled);
    if (voice_enabled !== undefined) updates.voice_enabled = Boolean(voice_enabled);
    if (immediate_feedback !== undefined) updates.immediate_feedback = Boolean(immediate_feedback);
    if (preferred_ai_model) updates.preferred_ai_model = preferred_ai_model;
    if (preferred_language) updates.preferred_language = preferred_language;
    if (dark_mode !== undefined) updates.dark_mode = Boolean(dark_mode);

    if (Object.keys(updates).length > 0) {
      const { error } = await supabase
        .from('user_settings')
        .update(updates)
        .eq('user_id', req.user.id);
      if (error) throw error;
    }

    return res.json({ message: 'Settings updated.', user: await getUserWithRelations(req.user.id) });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to update settings.' });
  }
});

/* ==========================================================================
   3. RESUME UPLOAD & AI EXTRACTION
   ========================================================================== */

app.get('/api/resumes', authenticateToken, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('resumes')
      .select('*')
      .eq('user_id', req.user.id)
      .order('id', { ascending: false });
    if (error) throw error;
    const resumes = (data || []).map(r => ({
      ...r,
      parsed_data: parseJsonSafe(r.parsed_data),
    }));
    return res.json({ data: resumes });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to load resumes: ' + err.message });
  }
});

// Helper: Apply parsed data directly to candidate profile
async function applyParsedDataToUser(userId, parsedData, rawAnswers = null) {
  if ((!parsedData || typeof parsedData !== 'object') && (!rawAnswers || typeof rawAnswers !== 'object')) return;

  const data = parsedData || {};
  const answers = rawAnswers || {};
  const personal = data.personal_info || {};

  const fullName = data.full_name || data.name || personal.full_name || personal.name || answers.full_name || null;
  const headline = data.professional_headline || data.headline || personal.headline || data.title || answers.headline || answers.target_role_field || null;
  const summary = data.professional_summary || data.summary || answers.professional_description || answers.summary || null;
  const location = data.location || data.city || personal.location || answers.location || null;

  // Phone: search parsedData, personal_info, answers, or regex extract from contact_details
  let phone = data.phone || data.phone_number || personal.phone || answers.phone || null;
  if (!phone && answers.contact_details) {
    const phoneMatch = answers.contact_details.match(/(?:\+?\d{1,4}[ -]?)?(?:\(?\d{2,4}\)?[ -]?)?\d{3,4}[ -]?\d{3,4}/);
    if (phoneMatch) phone = phoneMatch[0].trim();
  }

  // Target roles
  let targetRoles = [];
  if (Array.isArray(data.target_roles) && data.target_roles.length > 0) {
    targetRoles = data.target_roles;
  } else if (data.target_roles && typeof data.target_roles === 'string' && data.target_roles.trim()) {
    targetRoles = [data.target_roles.trim()];
  } else if (answers.target_role_field && answers.target_role_field.trim()) {
    targetRoles = [answers.target_role_field.trim()];
  } else if (headline) {
    targetRoles = [headline.trim()];
  }

  // Languages
  let languages = [];
  if (Array.isArray(data.languages) && data.languages.length > 0) {
    languages = data.languages.map(l => typeof l === 'string' ? l.trim() : (l.name || l.language || 'English'));
  } else if (answers.languages) {
    languages = answers.languages.split(/[,;\n]+/).map(l => l.trim()).filter(Boolean);
  }
  if (languages.length === 0) {
    languages = ['English'];
  }

  // Career goal
  const careerGoal = data.career_goal || answers.career_goal || (answers.professional_status ? `${answers.professional_status} targeting ${headline || 'growth'}` : (headline ? `Advance as a standout ${headline}` : null));

  const { data: existingProfile } = await supabase
    .from('profiles')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  const profilePayload = {
    user_id: userId,
    full_name: fullName || existingProfile?.full_name || 'Candidate',
    professional_headline: headline || existingProfile?.professional_headline || null,
    location: location || existingProfile?.location || null,
    phone: phone || existingProfile?.phone || null,
    professional_summary: summary || existingProfile?.professional_summary || null,
    career_goal: careerGoal || existingProfile?.career_goal || null,
    target_roles: targetRoles.length > 0 ? targetRoles : (existingProfile?.target_roles || []),
    languages: languages.length > 0 ? languages : (existingProfile?.languages || ['English']),
  };

  const { error: profErr } = await supabase
    .from('profiles')
    .upsert(profilePayload, { onConflict: 'user_id' });
  if (profErr) throw profErr;

  if (fullName && fullName.trim() && fullName.trim() !== 'Candidate') {
    await supabase.from('users').update({ name: fullName.trim() }).eq('id', userId);
  }

  // Fetch existing user records in parallel to avoid duplicates
  const [exSkillsRes, exExpRes, exEduRes, exProjRes, exCertRes] = await Promise.all([
    supabase.from('skills').select('name').eq('user_id', userId),
    supabase.from('experiences').select('company, title').eq('user_id', userId),
    supabase.from('educations').select('institution, degree').eq('user_id', userId),
    supabase.from('projects').select('title').eq('user_id', userId),
    supabase.from('certifications').select('name').eq('user_id', userId),
  ]);

  const existingSkillNames = new Set((exSkillsRes.data || []).map(s => s.name.toLowerCase()));
  const existingExpKeys = new Set((exExpRes.data || []).map(e => `${e.company.toLowerCase()}::${e.title.toLowerCase()}`));
  const existingEduKeys = new Set((exEduRes.data || []).map(e => `${e.institution.toLowerCase()}::${e.degree.toLowerCase()}`));
  const existingProjTitles = new Set((exProjRes.data || []).map(p => p.title.toLowerCase()));
  const existingCertNames = new Set((exCertRes.data || []).map(c => c.name.toLowerCase()));

  // Populate Skills
  const allSkills = [];
  if (Array.isArray(data.skills)) {
    for (const skill of data.skills) {
      if (typeof skill === 'string' && skill.trim()) {
        allSkills.push({ name: skill.trim(), category: 'technical', level: 'intermediate', yrs: 2 });
      } else if (skill && typeof skill === 'object') {
        const name = (skill.name || skill.skill || '').trim();
        if (name) {
          allSkills.push({
            name,
            category: skill.category || 'technical',
            level: skill.proficiency_level || skill.level || 'intermediate',
            yrs: skill.years_of_experience || skill.years || 2,
          });
        }
      }
    }
  } else if (data.skills && typeof data.skills === 'object') {
    const technical = Array.isArray(data.skills.technical) ? data.skills.technical : [];
    const tools = Array.isArray(data.skills.tools) ? data.skills.tools : [];
    const soft = Array.isArray(data.skills.soft) ? data.skills.soft : [];
    const domain = Array.isArray(data.skills.domain) ? data.skills.domain : [];

    for (const s of technical) {
      const name = typeof s === 'string' ? s.trim() : (s.name || '').trim();
      if (name) allSkills.push({ name, category: 'technical', level: 'advanced', yrs: 3 });
    }
    for (const s of tools) {
      const name = typeof s === 'string' ? s.trim() : (s.name || '').trim();
      if (name) allSkills.push({ name, category: 'technical', level: 'intermediate', yrs: 2 });
    }
    for (const s of soft) {
      const name = typeof s === 'string' ? s.trim() : (s.name || '').trim();
      if (name) allSkills.push({ name, category: 'soft', level: 'advanced', yrs: 3 });
    }
    for (const s of domain) {
      const name = typeof s === 'string' ? s.trim() : (s.name || '').trim();
      if (name) allSkills.push({ name, category: 'domain', level: 'intermediate', yrs: 2 });
    }
  }

  if (answers.technical_skills) {
    const rawTech = answers.technical_skills.split(/[,;\n]+/).map(s => s.trim()).filter(Boolean);
    for (const name of rawTech) {
      if (!allSkills.some(s => s.name.toLowerCase() === name.toLowerCase())) {
        allSkills.push({ name, category: 'technical', level: 'advanced', yrs: 3 });
      }
    }
  }
  if (answers.soft_skills) {
    const rawSoft = answers.soft_skills.split(/[,;\n]+/).map(s => s.trim()).filter(Boolean);
    for (const name of rawSoft) {
      if (!allSkills.some(s => s.name.toLowerCase() === name.toLowerCase())) {
        allSkills.push({ name, category: 'soft', level: 'advanced', yrs: 3 });
      }
    }
  }

  const skillsToInsert = [];
  for (const skill of allSkills) {
    if (!skill.name) continue;
    const key = skill.name.toLowerCase();
    if (!existingSkillNames.has(key)) {
      existingSkillNames.add(key);
      skillsToInsert.push({
        user_id: userId,
        name: skill.name,
        category: skill.category || 'technical',
        proficiency_level: skill.level || 'intermediate',
        years_of_experience: skill.yrs || 2,
      });
    }
  }
  if (skillsToInsert.length > 0) {
    await supabase.from('skills').insert(skillsToInsert);
  }

  // Populate Experiences
  const experiences = data.experiences || data.experience || [];
  const expToInsert = [];
  if (Array.isArray(experiences) && experiences.length > 0) {
    for (const exp of experiences) {
      const company = (exp.company || exp.employer || exp.organization || '').trim();
      const title = (exp.title || exp.position || exp.role || '').trim();
      if (!company || !title) continue;
      const key = `${company.toLowerCase()}::${title.toLowerCase()}`;
      if (!existingExpKeys.has(key)) {
        existingExpKeys.add(key);
        let desc = exp.description || '';
        if (Array.isArray(exp.highlights) && exp.highlights.length > 0) {
          const bullets = exp.highlights.map(h => `• ${h}`).join('\n');
          desc = desc ? `${desc}\n\nKey Achievements:\n${bullets}` : bullets;
        }
        const isCurrent = Boolean(exp.is_current) || (exp.end_date ? /present/i.test(String(exp.end_date)) : false);
        expToInsert.push({
          user_id: userId,
          company,
          title,
          location: exp.location || location || null,
          type: exp.type || 'full-time',
          start_date: exp.start_date || null,
          end_date: isCurrent ? null : (exp.end_date || null),
          is_current: isCurrent,
          description: desc || null,
          technologies: Array.isArray(exp.technologies) ? exp.technologies : [],
        });
      }
    }
  }
  if (expToInsert.length > 0) {
    await supabase.from('experiences').insert(expToInsert);
  }

  // Populate Educations
  const educations = data.educations || data.education || [];
  const eduToInsert = [];
  if (Array.isArray(educations) && educations.length > 0) {
    for (const edu of educations) {
      const inst = (edu.institution || edu.school || edu.university || '').trim();
      const degree = (edu.degree || edu.qualification || '').trim();
      if (!inst || !degree) continue;
      const key = `${inst.toLowerCase()}::${degree.toLowerCase()}`;
      if (!existingEduKeys.has(key)) {
        existingEduKeys.add(key);
        let desc = edu.description || edu.details || '';
        if (answers.academic_awards && !desc.includes(answers.academic_awards)) {
          desc = desc ? `${desc}\nAwards: ${answers.academic_awards}` : answers.academic_awards;
        }
        eduToInsert.push({
          user_id: userId,
          institution: inst,
          degree,
          field_of_study: edu.field_of_study || edu.field || null,
          start_date: edu.start_date || null,
          end_date: edu.end_date || null,
          is_current: Boolean(edu.is_current),
          description: desc || null,
        });
      }
    }
  }
  if (eduToInsert.length > 0) {
    await supabase.from('educations').insert(eduToInsert);
  }

  // Populate Projects
  const projects = data.projects || [];
  const projToInsert = [];
  if (Array.isArray(projects) && projects.length > 0) {
    for (const proj of projects) {
      const title = (proj.title || proj.name || '').trim();
      if (!title) continue;
      const key = title.toLowerCase();
      if (!existingProjTitles.has(key)) {
        existingProjTitles.add(key);
        const achievements = Array.isArray(proj.key_achievements) && proj.key_achievements.length > 0
          ? proj.key_achievements
          : (Array.isArray(proj.highlights) ? proj.highlights : []);
        projToInsert.push({
          user_id: userId,
          title,
          description: proj.description || (achievements.length > 0 ? achievements.join('. ') : 'Application development project.'),
          role: proj.role || 'Developer',
          technologies: Array.isArray(proj.technologies) ? proj.technologies : [],
          url: proj.url || null,
          key_achievements: achievements,
        });
      }
    }
  }
  if (projToInsert.length > 0) {
    await supabase.from('projects').insert(projToInsert);
  }

  // Populate Certifications
  const certs = data.certifications || [];
  const certToInsert = [];
  if (Array.isArray(certs) && certs.length > 0) {
    for (const cert of certs) {
      const name = typeof cert === 'string' ? cert.trim() : (cert.name || cert.title || '').trim();
      if (!name) continue;
      const key = name.toLowerCase();
      if (!existingCertNames.has(key)) {
        existingCertNames.add(key);
        certToInsert.push({
          user_id: userId,
          name,
          issuing_organization: cert.issuing_organization || cert.issuer || cert.provider || 'Certification Authority',
          issue_date: cert.issue_date || cert.date || cert.year || '2024',
          credential_id: cert.credential_id || null,
          credential_url: cert.credential_url || null,
        });
      }
    }
  } else if (answers.certifications_training && typeof answers.certifications_training === 'string') {
    const rawCerts = answers.certifications_training.split(/[\n;]+/).map(c => c.trim()).filter(Boolean);
    for (const certStr of rawCerts) {
      const name = certStr.replace(/^[•\-*]\s*/, '').trim();
      if (!name) continue;
      const key = name.toLowerCase();
      if (!existingCertNames.has(key)) {
        existingCertNames.add(key);
        certToInsert.push({
          user_id: userId,
          name,
          issuing_organization: 'Certification Authority',
          issue_date: '2024',
        });
      }
    }
  }
  if (certToInsert.length > 0) {
    await supabase.from('certifications').insert(certToInsert);
  }
}

app.post('/api/resumes/upload', authenticateToken, upload.single('resume'), async (req, res) => {
  if (!req.file) {
    return res.status(422).json({ message: 'Resume file is required.' });
  }

  try {
    const extractedText = await extractDocumentText(req.file.path, req.file.originalname);
    const parsedData = await ai.extractResume(extractedText);

    const { data: inserted, error } = await supabase
      .from('resumes')
      .insert({
        user_id: req.user.id,
        file_name: req.file.originalname,
        file_path: req.file.path,
        file_type: path.extname(req.file.originalname).replace('.', ''),
        extracted_text: extractedText,
        status: 'analyzed',
        parsed_data: parsedData,
      })
      .select('id, file_name, status, parsed_data')
      .single();

    if (error) throw error;

    return res.status(201).json({
      message: 'Resume uploaded and analyzed successfully',
      data: inserted,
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

    const { error } = await supabase.from('resumes').insert({
      user_id: req.user.id,
      file_name: req.file.originalname,
      file_path: req.file.path,
      file_type: path.extname(req.file.originalname).replace('.', ''),
      extracted_text: extractedText,
      status: 'analyzed',
      parsed_data: parsedData,
    });
    if (error) throw error;

    await applyParsedDataToUser(req.user.id, parsedData);
    const updatedUser = await getUserWithRelations(req.user.id);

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

app.post('/api/resumes/:id/apply', authenticateToken, async (req, res) => {
  try {
    const { data: resume, error } = await supabase
      .from('resumes')
      .select('*')
      .eq('id', req.params.id)
      .eq('user_id', req.user.id)
      .maybeSingle();

    if (error) throw error;
    if (!resume) return res.status(404).json({ message: 'Resume not found.' });

    const parsedData = parseJsonSafe(resume.parsed_data);
    await applyParsedDataToUser(req.user.id, parsedData);

    const updatedUser = await getUserWithRelations(req.user.id);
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

app.get('/api/jobs', authenticateToken, async (req, res) => {
  try {
    const { data: jobRows, error } = await supabase
      .from('job_postings')
      .select('*')
      .eq('user_id', req.user.id)
      .order('id', { ascending: false });
    if (error) throw error;

    const jobIds = (jobRows || []).map(j => j.id);
    let reqMap = new Map();
    if (jobIds.length > 0) {
      const { data: reqRows, error: reqErr } = await supabase
        .from('job_requirements')
        .select('*')
        .in('job_posting_id', jobIds);
      if (reqErr) throw reqErr;
      for (const r of reqRows || []) {
        reqMap.set(r.job_posting_id, {
          ...r,
          required_skills: parseJsonSafe(r.required_skills, []),
          preferred_skills: parseJsonSafe(r.preferred_skills, []),
          responsibilities: parseJsonSafe(r.responsibilities, []),
          technical_requirements: parseJsonSafe(r.technical_requirements, []),
          soft_skills: parseJsonSafe(r.soft_skills, []),
          key_topics: parseJsonSafe(r.key_topics, []),
        });
      }
    }

    const jobs = (jobRows || []).map(j => ({
      ...j,
      requirements: reqMap.get(j.id) || null,
    }));

    return res.json({ data: jobs });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to load jobs: ' + err.message });
  }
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

    const { data: createdJobRow, error: jobErr } = await supabase
      .from('job_postings')
      .insert({
        user_id: req.user.id,
        job_title: title,
        company: comp,
        location: loc,
        raw_description,
        status: 'analyzed',
        experience_level: analysis.experience_level || 'Mid-Level',
        education_requirements: analysis.education_requirements || "Bachelor's Degree",
      })
      .select('*')
      .single();

    if (jobErr) throw jobErr;

    const { error: reqErr } = await supabase.from('job_requirements').insert({
      job_posting_id: createdJobRow.id,
      required_skills: analysis.required_skills || [],
      preferred_skills: analysis.preferred_skills || [],
      responsibilities: analysis.responsibilities || [],
      technical_requirements: analysis.technical_requirements || [],
      soft_skills: analysis.soft_skills || [],
      key_topics: analysis.key_topics || [],
    });

    if (reqErr) throw reqErr;

    const gap = ai.calculateSkillGap(req.user.skills || [], analysis.required_skills || []);

    return res.status(201).json({
      message: 'Job vacancy created and analyzed successfully!',
      data: {
        ...createdJobRow,
        requirements: analysis,
      },
      gap,
    });
  } catch (err) {
    console.error('Job creation error:', err);
    return res.status(500).json({ message: 'Failed to analyze job: ' + err.message });
  }
});

app.get('/api/jobs/:id', authenticateToken, async (req, res) => {
  try {
    const { data: job, error } = await supabase
      .from('job_postings')
      .select('*')
      .eq('id', req.params.id)
      .eq('user_id', req.user.id)
      .maybeSingle();

    if (error) throw error;
    if (!job) return res.status(404).json({ message: 'Job posting not found.' });

    const { data: reqs, error: reqErr } = await supabase
      .from('job_requirements')
      .select('*')
      .eq('job_posting_id', job.id)
      .maybeSingle();

    if (reqErr) throw reqErr;

    const parsedReqs = reqs
      ? {
          ...reqs,
          required_skills: parseJsonSafe(reqs.required_skills, []),
          preferred_skills: parseJsonSafe(reqs.preferred_skills, []),
          responsibilities: parseJsonSafe(reqs.responsibilities, []),
          technical_requirements: parseJsonSafe(reqs.technical_requirements, []),
          soft_skills: parseJsonSafe(reqs.soft_skills, []),
          key_topics: parseJsonSafe(reqs.key_topics, []),
        }
      : null;

    const gap = ai.calculateSkillGap(req.user.skills || [], parsedReqs?.required_skills || []);
    return res.json({ data: { ...job, requirements: parsedReqs }, gap });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to load job: ' + err.message });
  }
});

app.delete('/api/jobs/:id', authenticateToken, async (req, res) => {
  try {
    const { error } = await supabase
      .from('job_postings')
      .delete()
      .eq('id', req.params.id)
      .eq('user_id', req.user.id);
    if (error) throw error;
    return res.json({ message: 'Job posting deleted.' });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to delete job: ' + err.message });
  }
});

/* ==========================================================================
   5. MOCK INTERVIEWS & QUESTION GENERATION ENGINE
   ========================================================================== */

async function checkUserEligibility(user) {
  const headline = (user.profile?.professional_headline || '').trim();
  const hasCustomHeadline = Boolean(headline && headline.toLowerCase() !== 'candidate');
  const hasSummary = Boolean((user.profile?.professional_summary || '').trim());
  const hasCareerGoal = Boolean((user.profile?.career_goal || '').trim());
  const hasTargetRoles = Array.isArray(user.profile?.target_roles) && user.profile.target_roles.length > 0;
  const hasDetails =
    (user.skills && user.skills.length > 0) ||
    (user.experiences && user.experiences.length > 0) ||
    (user.educations && user.educations.length > 0) ||
    (user.projects && user.projects.length > 0);

  const hasProfile = Boolean(
    hasCustomHeadline || hasSummary || hasCareerGoal || hasTargetRoles || hasDetails
  );

  const { count, error } = await supabase
    .from('job_postings')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', user.id);

  if (error) throw error;
  const hasTargetJob = (count || 0) > 0;

  const canStart = hasProfile && hasTargetJob;

  const message = canStart
    ? 'User is eligible for AI interview question generation.'
    : !hasTargetJob && !hasProfile
    ? 'Candidate Profile and Target Job Required: Please complete your Candidate Profile and insert a target job vacancy in the Target Jobs section before starting practice or mock interview.'
    : !hasTargetJob
    ? 'Target Job Required: Please insert a target job vacancy in the Target Jobs section before starting practice or mock interview. The AI requires both your Candidate Profile and Target Job description to tailor questions.'
    : 'Candidate Profile Required: Please complete your Candidate Profile before starting practice or mock interview.';

  return { can_start: canStart, has_profile: hasProfile, has_target_job: hasTargetJob, message };
}

async function hydrateInterviewSessions(sessions) {
  if (!sessions || sessions.length === 0) return [];

  const sessionIds = sessions.map(s => s.id);
  const jobIds = [...new Set(sessions.map(s => s.job_posting_id).filter(Boolean))];

  const [questionsRes, reportsRes, jobsRes] = await Promise.all([
    supabase
      .from('interview_questions')
      .select('*')
      .in('interview_session_id', sessionIds)
      .order('question_number', { ascending: true }),
    supabase
      .from('interview_reports')
      .select('*')
      .in('interview_session_id', sessionIds),
    jobIds.length > 0
      ? supabase.from('job_postings').select('*').in('id', jobIds)
      : Promise.resolve({ data: [], error: null }),
  ]);

  if (questionsRes.error) throw questionsRes.error;
  if (reportsRes.error) throw reportsRes.error;
  if (jobsRes.error) throw jobsRes.error;

  const questions = questionsRes.data || [];
  const questionIds = questions.map(q => q.id);

  let answers = [];
  if (questionIds.length > 0) {
    const { data: ansData, error: ansErr } = await supabase
      .from('interview_answers')
      .select('*')
      .in('interview_question_id', questionIds);
    if (ansErr) throw ansErr;
    answers = ansData || [];
  }

  const answerIds = answers.map(a => a.id);
  let evaluations = [];
  if (answerIds.length > 0) {
    const { data: evalData, error: evalErr } = await supabase
      .from('answer_evaluations')
      .select('*')
      .in('interview_answer_id', answerIds);
    if (evalErr) throw evalErr;
    evaluations = evalData || [];
  }

  const evalByAnswerId = new Map();
  for (const ev of evaluations) {
    evalByAnswerId.set(ev.interview_answer_id, {
      ...ev,
      strengths: parseJsonSafe(ev.strengths, []),
      weaknesses: parseJsonSafe(ev.weaknesses, []),
      recommended_practice: parseJsonSafe(ev.recommended_practice, []),
    });
  }

  const answerByQuestionId = new Map();
  for (const ans of answers) {
    answerByQuestionId.set(ans.interview_question_id, {
      ...ans,
      evaluation: evalByAnswerId.get(ans.id) || null,
    });
  }

  const questionsBySessionId = new Map();
  for (const q of questions) {
    const list = questionsBySessionId.get(q.interview_session_id) || [];
    list.push({
      ...q,
      ideal_answer_points: parseJsonSafe(q.ideal_answer_points, []),
      answer: answerByQuestionId.get(q.id) || null,
    });
    questionsBySessionId.set(q.interview_session_id, list);
  }

  const reportBySessionId = new Map();
  for (const r of reportsRes.data || []) {
    reportBySessionId.set(r.interview_session_id, {
      ...r,
      strengths: parseJsonSafe(r.strengths, []),
      weaknesses: parseJsonSafe(r.weaknesses, []),
      recommended_next_steps: parseJsonSafe(r.recommended_next_steps, []),
    });
  }

  const jobById = new Map((jobsRes.data || []).map(j => [j.id, j]));

  return sessions.map(s => ({
    ...s,
    questions: questionsBySessionId.get(s.id) || [],
    job_posting: s.job_posting_id ? (jobById.get(s.job_posting_id) || null) : null,
    report: reportBySessionId.get(s.id) || null,
  }));
}

app.get('/api/interviews/eligibility', authenticateToken, async (req, res) => {
  try {
    const eligibility = await checkUserEligibility(req.user);
    return res.json(eligibility);
  } catch (err) {
    return res.status(500).json({ message: 'Failed to check eligibility: ' + err.message });
  }
});

app.get('/api/interviews', authenticateToken, async (req, res) => {
  try {
    const { data: sessionRows, error } = await supabase
      .from('interview_sessions')
      .select('*')
      .eq('user_id', req.user.id)
      .order('id', { ascending: false });
    if (error) throw error;

    const sessions = await hydrateInterviewSessions(sessionRows || []);
    return res.json({ data: sessions });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to load interviews: ' + err.message });
  }
});

app.post('/api/interviews/start', authenticateToken, async (req, res) => {
  try {
    const eligibility = await checkUserEligibility(req.user);
    if (!eligibility.can_start) {
      return res.status(422).json({
        message: eligibility.message,
        has_profile: eligibility.has_profile,
        has_target_job: eligibility.has_target_job,
        error_code: !eligibility.has_target_job ? 'TARGET_JOB_REQUIRED' : 'PROFILE_REQUIRED',
      });
    }

    const { job_posting_id, category = 'Technical', mode = 'mock', difficulty = 'intermediate' } = req.body;

    let jobPosting = null;
    if (job_posting_id) {
      const { data, error } = await supabase
        .from('job_postings')
        .select('*')
        .eq('id', job_posting_id)
        .eq('user_id', req.user.id)
        .maybeSingle();
      if (error) throw error;
      jobPosting = data;
    } else {
      const { data, error } = await supabase
        .from('job_postings')
        .select('*')
        .eq('user_id', req.user.id)
        .order('id', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      jobPosting = data;
    }

    if (!jobPosting) {
      return res.status(422).json({
        message: 'Target Job Required: Please insert a target job vacancy in the Target Jobs section before starting practice or mock interview.',
        has_profile: eligibility.has_profile,
        has_target_job: false,
        error_code: 'TARGET_JOB_REQUIRED',
      });
    }

    const { data: reqs, error: reqErr } = await supabase
      .from('job_requirements')
      .select('*')
      .eq('job_posting_id', jobPosting.id)
      .maybeSingle();
    if (reqErr) throw reqErr;

    let parsedReqs = null;
    if (reqs) {
      parsedReqs = {
        ...reqs,
        required_skills: parseJsonSafe(reqs.required_skills, []),
        preferred_skills: parseJsonSafe(reqs.preferred_skills, []),
        responsibilities: parseJsonSafe(reqs.responsibilities, []),
        technical_requirements: parseJsonSafe(reqs.technical_requirements, []),
        soft_skills: parseJsonSafe(reqs.soft_skills, []),
        key_topics: parseJsonSafe(reqs.key_topics, []),
      };
    }

    const jobTitle = jobPosting.job_title || 'Software Engineer';
    const candidateSkills = (req.user.skills || []).map(s => s.name);

    // Get past asked questions to avoid duplication
    const { data: userSessions } = await supabase
      .from('interview_sessions')
      .select('id')
      .eq('user_id', req.user.id);
    const userSessionIds = (userSessions || []).map(s => s.id);
    let pastQuestions = [];
    if (userSessionIds.length > 0) {
      const { data: pastQRows } = await supabase
        .from('interview_questions')
        .select('question_text')
        .in('interview_session_id', userSessionIds);
      pastQuestions = (pastQRows || []).map(r => r.question_text);
    }

    console.log(`[Interview AI] Generating tailored interview questions for "${jobTitle}" at "${jobPosting.company || 'Enterprise'}"...`);
    const questionsData = await ai.generateInterviewQuestions({
      jobTitle,
      company: jobPosting.company,
      jobDescription: jobPosting.raw_description,
      jobRequirements: parsedReqs,
      category,
      difficulty,
      skills: candidateSkills,
      candidateProfile: req.user.profile || {},
      previousQuestions: pastQuestions,
      count: 10,
    });

    const sessionTitle = `${category} ${mode} Session (${jobTitle})`;
    const { data: createdSession, error: sessErr } = await supabase
      .from('interview_sessions')
      .insert({
        user_id: req.user.id,
        job_posting_id: jobPosting.id,
        title: sessionTitle,
        mode,
        category,
        difficulty,
        status: 'in_progress',
      })
      .select('*')
      .single();

    if (sessErr) throw sessErr;

    const questionRowsToInsert = questionsData.map((q, i) => ({
      interview_session_id: createdSession.id,
      question_number: i + 1,
      category: q.category || category,
      question_text: q.question_text,
      context_note: q.context_note || '',
      ideal_answer_points: q.ideal_answer_points || [],
      difficulty: q.difficulty || difficulty,
    }));

    const { data: insertedQuestions, error: qInsErr } = await supabase
      .from('interview_questions')
      .insert(questionRowsToInsert)
      .select('*')
      .order('question_number', { ascending: true });

    if (qInsErr) throw qInsErr;

    const questions = (insertedQuestions || []).map(q => ({
      ...q,
      ideal_answer_points: parseJsonSafe(q.ideal_answer_points, []),
    }));

    return res.status(201).json({
      message: 'Interview session created successfully!',
      data: {
        ...createdSession,
        questions,
        job_posting: jobPosting || null,
      },
    });
  } catch (err) {
    console.error('Interview start error:', err);
    return res.status(500).json({ message: 'Failed to start interview: ' + err.message });
  }
});

app.get('/api/interviews/:id', authenticateToken, async (req, res) => {
  try {
    const { data: session, error } = await supabase
      .from('interview_sessions')
      .select('*')
      .eq('id', req.params.id)
      .eq('user_id', req.user.id)
      .maybeSingle();

    if (error) throw error;
    if (!session) return res.status(404).json({ message: 'Session not found.' });

    const [hydrated] = await hydrateInterviewSessions([session]);
    return res.json({ data: hydrated });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to load interview: ' + err.message });
  }
});

app.post('/api/interviews/:sessionId/questions/:questionId/answer', authenticateToken, async (req, res) => {
  const { answer_text } = req.body;
  if (!answer_text) return res.status(422).json({ message: 'Answer text is required.' });

  try {
    const { data: session, error: sessErr } = await supabase
      .from('interview_sessions')
      .select('id')
      .eq('id', req.params.sessionId)
      .eq('user_id', req.user.id)
      .maybeSingle();
    if (sessErr) throw sessErr;
    if (!session) return res.status(404).json({ message: 'Question not found.' });

    const { data: question, error: qErr } = await supabase
      .from('interview_questions')
      .select('*')
      .eq('id', req.params.questionId)
      .eq('interview_session_id', session.id)
      .maybeSingle();
    if (qErr) throw qErr;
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

    const { data: answer, error: ansErr } = await supabase
      .from('interview_answers')
      .upsert(
        {
          interview_question_id: question.id,
          answer_text,
          follow_up_question: followUpQ,
        },
        { onConflict: 'interview_question_id' }
      )
      .select('*')
      .single();
    if (ansErr) throw ansErr;

    const { data: evaluation, error: evalErr } = await supabase
      .from('answer_evaluations')
      .upsert(
        {
          interview_answer_id: answer.id,
          overall_score: evalResult.overall_score || 80,
          technical_accuracy: evalResult.technical_accuracy || 80,
          clarity_structure: evalResult.clarity_structure || 80,
          relevance: evalResult.relevance || 80,
          conciseness: evalResult.conciseness || 80,
          star_format_score: evalResult.star_format_score || 80,
          strengths: evalResult.strengths || [],
          weaknesses: evalResult.weaknesses || [],
          coaching_feedback: evalResult.coaching_feedback || 'Well structured response.',
          recommended_practice: evalResult.recommended_practice || [],
          memory_candidates: evalResult.memory_candidates || [],
        },
        { onConflict: 'interview_answer_id' }
      )
      .select('*')
      .single();
    if (evalErr) throw evalErr;

    // Auto-record memory if enabled
    if (req.user.settings?.memory_enabled && Array.isArray(evalResult.memory_candidates)) {
      const mems = evalResult.memory_candidates
        .filter(m => m.topic && m.description)
        .map(m => ({
          user_id: req.user.id,
          source_interview_session_id: Number(req.params.sessionId),
          type: 'interview_memory',
          topic: m.topic,
          description: m.description,
          sentiment: m.sentiment || 'strength',
        }));
      if (mems.length > 0) {
        await supabase.from('candidate_memories').insert(mems);
      }
    }

    const parsedEval = evaluation
      ? {
          ...evaluation,
          strengths: parseJsonSafe(evaluation.strengths, []),
          weaknesses: parseJsonSafe(evaluation.weaknesses, []),
          recommended_practice: parseJsonSafe(evaluation.recommended_practice, []),
        }
      : null;

    return res.json({
      message: 'Answer evaluated successfully!',
      answer: { ...answer, evaluation: parsedEval },
    });
  } catch (err) {
    console.error('Answer evaluation error:', err);
    return res.status(500).json({ message: 'Failed to evaluate answer: ' + err.message });
  }
});

app.post('/api/interviews/:sessionId/questions/:questionId/follow-up', authenticateToken, async (req, res) => {
  const { follow_up_answer } = req.body;
  try {
    const { data: session } = await supabase
      .from('interview_sessions')
      .select('id')
      .eq('id', req.params.sessionId)
      .eq('user_id', req.user.id)
      .maybeSingle();
    if (!session) return res.status(404).json({ message: 'Session not found.' });

    const { error } = await supabase
      .from('interview_answers')
      .update({ follow_up_answer })
      .eq('interview_question_id', req.params.questionId);
    if (error) throw error;
    return res.json({ message: 'Follow-up answer submitted.' });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to submit follow-up answer: ' + err.message });
  }
});

app.post('/api/interviews/:id/complete', authenticateToken, async (req, res) => {
  try {
    const { data: session, error } = await supabase
      .from('interview_sessions')
      .select('*')
      .eq('id', req.params.id)
      .eq('user_id', req.user.id)
      .maybeSingle();

    if (error) throw error;
    if (!session) return res.status(404).json({ message: 'Session not found.' });

    const [hydrated] = await hydrateInterviewSessions([session]);
    const jobPosting = hydrated.job_posting;

    let reqs = null;
    if (jobPosting) {
      const { data: reqRow } = await supabase
        .from('job_requirements')
        .select('*')
        .eq('job_posting_id', jobPosting.id)
        .maybeSingle();
      if (reqRow) {
        reqs = {
          ...reqRow,
          required_skills: parseJsonSafe(reqRow.required_skills, []),
          preferred_skills: parseJsonSafe(reqRow.preferred_skills, []),
          responsibilities: parseJsonSafe(reqRow.responsibilities, []),
          technical_requirements: parseJsonSafe(reqRow.technical_requirements, []),
          soft_skills: parseJsonSafe(reqRow.soft_skills, []),
          key_topics: parseJsonSafe(reqRow.key_topics, []),
        };
      }
    }

    const questionsWithAnswers = (hydrated.questions || []).map(q => ({
      question_id: q.id,
      question_number: q.question_number,
      category: q.category,
      difficulty: q.difficulty,
      question_text: q.question_text,
      ideal_answer_points: q.ideal_answer_points || [],
      answer_id: q.answer?.id,
      answer_text: q.answer?.answer_text || '',
      follow_up_question: q.answer?.follow_up_question || '',
      follow_up_answer: q.answer?.follow_up_answer || '',
      evaluation: q.answer?.evaluation || null,
    }));

    console.log(`[Interview AI] Generating honest comprehensive evaluation for session #${session.id} (${session.title})...`);
    const aiFeedback = await ai.generateComprehensiveInterviewReport({
      sessionTitle: session.title,
      jobTitle: jobPosting?.job_title || 'Software Professional',
      company: jobPosting?.company || 'Enterprise',
      jobRequirements: reqs,
      category: session.category,
      difficulty: session.difficulty,
      questionsWithAnswers,
    });

    const finalScore = aiFeedback.overall_score || 80;
    const finalReadiness = aiFeedback.readiness_percentage || 75;

    const { data: report, error: repErr } = await supabase
      .from('interview_reports')
      .upsert(
        {
          interview_session_id: session.id,
          overall_score: finalScore,
          readiness_percentage: finalReadiness,
          summary: aiFeedback.summary,
          strengths: aiFeedback.strengths || [],
          weaknesses: aiFeedback.weaknesses || [],
          recommended_next_steps: aiFeedback.recommended_next_steps || [],
        },
        { onConflict: 'interview_session_id' }
      )
      .select('*')
      .single();
    if (repErr) throw repErr;

    const { error: updErr } = await supabase
      .from('interview_sessions')
      .update({ status: 'completed', overall_score: finalScore })
      .eq('id', session.id);
    if (updErr) throw updErr;

    const parsedReport = {
      ...report,
      strengths: parseJsonSafe(report.strengths, []),
      weaknesses: parseJsonSafe(report.weaknesses, []),
      recommended_next_steps: parseJsonSafe(report.recommended_next_steps, []),
    };

    const fullSession = {
      ...session,
      status: 'completed',
      overall_score: finalScore,
      job_posting: jobPosting,
      report: parsedReport,
    };

    return res.json({
      message: 'Session completed and evaluated successfully!',
      session: fullSession,
      report: parsedReport,
      data: parsedReport,
    });
  } catch (err) {
    console.error('Complete session error:', err);
    return res.status(500).json({ message: 'Failed to complete session: ' + err.message });
  }
});

app.get('/api/interviews/:id/report', authenticateToken, async (req, res) => {
  try {
    const { data: session, error } = await supabase
      .from('interview_sessions')
      .select('*')
      .eq('id', req.params.id)
      .eq('user_id', req.user.id)
      .maybeSingle();

    if (error) throw error;
    if (!session) return res.status(404).json({ message: 'Session not found.' });

    const [hydrated] = await hydrateInterviewSessions([session]);
    if (!hydrated.report) return res.status(404).json({ message: 'Report not generated yet.' });

    return res.json({
      data: hydrated.report,
      report: hydrated.report,
      session: {
        ...session,
        job_posting: hydrated.job_posting,
        questions: hydrated.questions,
      },
    });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to load report: ' + err.message });
  }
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

app.get('/api/plans/current', authenticateToken, async (req, res) => {
  try {
    const { data: plan, error } = await supabase
      .from('preparation_plans')
      .select('*')
      .eq('user_id', req.user.id)
      .eq('status', 'active')
      .order('id', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) throw error;
    if (!plan) return res.json({ data: null });

    const { data: rawItems, error: itemsErr } = await supabase
      .from('preparation_plan_items')
      .select('*')
      .eq('preparation_plan_id', plan.id)
      .order('day_number', { ascending: true });

    if (itemsErr) throw itemsErr;

    const items = (rawItems || []).map(i => ({
      ...i,
      is_completed: Boolean(i.is_completed),
      recommended_tasks: parseJsonSafe(i.recommended_tasks, []),
      target_skills: parseJsonSafe(i.target_skills, []),
    }));

    return res.json({ data: { ...plan, items } });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to load plan: ' + err.message });
  }
});

app.post('/api/plans/generate', authenticateToken, async (req, res) => {
  const { job_posting_id } = req.body;

  try {
    let jobPosting = null;
    if (job_posting_id) {
      const { data, error } = await supabase
        .from('job_postings')
        .select('*')
        .eq('id', job_posting_id)
        .eq('user_id', req.user.id)
        .maybeSingle();
      if (error) throw error;
      jobPosting = data;
    } else {
      const { data, error } = await supabase
        .from('job_postings')
        .select('*')
        .eq('user_id', req.user.id)
        .order('id', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      jobPosting = data;
    }

    const jobTitle = jobPosting?.job_title || req.user.profile?.target_roles?.[0] || 'Software Engineer';
    const skills = (req.user.skills || []).map(s => s.name);

    console.log(`[Plan AI] Generating 7-day interview plan for ${jobTitle}...`);
    const planData = await ai.generatePlan({ jobTitle, skills, missingSkills: ['System Design', 'Cloud Architecture'] });

    // Archive previous plans
    await supabase
      .from('preparation_plans')
      .update({ status: 'archived' })
      .eq('user_id', req.user.id);

    const { data: createdPlan, error: planErr } = await supabase
      .from('preparation_plans')
      .insert({
        user_id: req.user.id,
        job_posting_id: jobPosting?.id || null,
        title: planData.title || `7-Day Readiness Plan for ${jobTitle}`,
        overall_summary: planData.overall_summary || 'Targeted preparation plan',
        status: 'active',
      })
      .select('*')
      .single();

    if (planErr) throw planErr;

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

    const itemsToInsert = rawItems.map(item => ({
      preparation_plan_id: createdPlan.id,
      day_number: item.day_number,
      title: item.title,
      focus_area: item.focus_area || 'General',
      description: item.description || '',
      recommended_tasks: item.recommended_tasks || [],
      target_skills: item.target_skills || [],
      is_completed: false,
    }));

    const { data: insertedItems, error: itemsErr } = await supabase
      .from('preparation_plan_items')
      .insert(itemsToInsert)
      .select('*')
      .order('day_number', { ascending: true });

    if (itemsErr) throw itemsErr;

    const items = (insertedItems || []).map(i => ({
      ...i,
      is_completed: Boolean(i.is_completed),
      recommended_tasks: parseJsonSafe(i.recommended_tasks, []),
      target_skills: parseJsonSafe(i.target_skills, []),
    }));

    return res.status(201).json({
      message: 'Preparation plan generated successfully!',
      data: {
        ...createdPlan,
        items,
      },
    });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to generate plan: ' + err.message });
  }
});

app.put('/api/plans/items/:itemId/toggle', authenticateToken, async (req, res) => {
  try {
    const { data: item, error } = await supabase
      .from('preparation_plan_items')
      .select('*')
      .eq('id', req.params.itemId)
      .maybeSingle();

    if (error) throw error;
    if (!item) return res.status(404).json({ message: 'Plan item not found.' });

    const { data: plan } = await supabase
      .from('preparation_plans')
      .select('id')
      .eq('id', item.preparation_plan_id)
      .eq('user_id', req.user.id)
      .maybeSingle();

    if (!plan) return res.status(404).json({ message: 'Plan item not found.' });

    const newStatus = !Boolean(item.is_completed);
    const { error: updErr } = await supabase
      .from('preparation_plan_items')
      .update({ is_completed: newStatus })
      .eq('id', item.id);

    if (updErr) throw updErr;
    return res.json({ message: 'Item updated.', is_completed: newStatus });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to update item: ' + err.message });
  }
});

/* ==========================================================================
   7. CANDIDATE AI MEMORY PRIVACY & MANAGEMENT
   ========================================================================== */

app.get('/api/memories', authenticateToken, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('candidate_memories')
      .select('*')
      .eq('user_id', req.user.id)
      .order('id', { ascending: false });
    if (error) throw error;

    const memories = (data || []).map(m => ({
      ...m,
      is_active: Boolean(m.is_active),
    }));
    return res.json({ data: memories });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to load memories: ' + err.message });
  }
});

app.put('/api/memories/:id', authenticateToken, async (req, res) => {
  const { is_active, description } = req.body;
  try {
    const updates = {};
    if (is_active !== undefined) updates.is_active = Boolean(is_active);
    if (description) updates.description = description;

    if (Object.keys(updates).length > 0) {
      const { error } = await supabase
        .from('candidate_memories')
        .update(updates)
        .eq('id', req.params.id)
        .eq('user_id', req.user.id);
      if (error) throw error;
    }
    return res.json({ message: 'Memory updated.' });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to update memory: ' + err.message });
  }
});

app.delete('/api/memories/:id', authenticateToken, async (req, res) => {
  try {
    const { error } = await supabase
      .from('candidate_memories')
      .delete()
      .eq('id', req.params.id)
      .eq('user_id', req.user.id);
    if (error) throw error;
    return res.json({ message: 'Memory removed.' });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to delete memory: ' + err.message });
  }
});

app.post('/api/memories/clear', authenticateToken, async (req, res) => {
  try {
    const { error } = await supabase
      .from('candidate_memories')
      .delete()
      .eq('user_id', req.user.id);
    if (error) throw error;
    return res.json({ message: 'All candidate memories cleared.' });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to clear memories: ' + err.message });
  }
});

/* ==========================================================================
   8. STORY BANK (STAR METHOD)
   ========================================================================== */

app.get('/api/stories', authenticateToken, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('stories')
      .select('*')
      .eq('user_id', req.user.id)
      .order('id', { ascending: false });
    if (error) throw error;

    const stories = (data || []).map(s => {
      const parsedSkills = parseJsonSafe(s.skills, []);
      const parsedTags = parseJsonSafe(s.tags, parsedSkills);
      return {
        ...s,
        skills: parsedSkills,
        tags: parsedTags,
      };
    });
    return res.json({ data: stories });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to load stories: ' + err.message });
  }
});

app.post('/api/stories', authenticateToken, async (req, res) => {
  const { title, situation, task, action, result, skills, tags, category } = req.body;
  if (!title || !situation || !task || !action || !result) {
    return res.status(422).json({ message: 'All STAR components (situation, task, action, result) are required.' });
  }

  try {
    const normalizedTags = Array.isArray(tags) ? tags : (Array.isArray(skills) ? skills : []);
    const { data: created, error } = await supabase
      .from('stories')
      .insert({
        user_id: req.user.id,
        title,
        situation,
        task,
        action,
        result,
        skills: normalizedTags,
        tags: normalizedTags,
        category: category || 'general',
      })
      .select('*')
      .single();

    if (error) throw error;

    return res.status(201).json({
      message: 'Story created successfully!',
      data: {
        ...created,
        skills: parseJsonSafe(created.skills, []),
        tags: parseJsonSafe(created.tags, []),
      },
    });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to create story: ' + err.message });
  }
});

app.get('/api/stories/:id', authenticateToken, async (req, res) => {
  try {
    const { data: story, error } = await supabase
      .from('stories')
      .select('*')
      .eq('id', req.params.id)
      .eq('user_id', req.user.id)
      .maybeSingle();

    if (error) throw error;
    if (!story) return res.status(404).json({ message: 'Story not found.' });

    const parsedSkills = parseJsonSafe(story.skills, []);
    const parsedTags = parseJsonSafe(story.tags, parsedSkills);
    return res.json({ data: { ...story, skills: parsedSkills, tags: parsedTags } });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to load story: ' + err.message });
  }
});

app.delete('/api/stories/:id', authenticateToken, async (req, res) => {
  try {
    const { error } = await supabase
      .from('stories')
      .delete()
      .eq('id', req.params.id)
      .eq('user_id', req.user.id);
    if (error) throw error;
    return res.json({ message: 'Story deleted.' });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to delete story: ' + err.message });
  }
});

/* ==========================================================================
   9. DASHBOARD ANALYTICS & PROGRESS
   ========================================================================== */

app.get('/api/progress/overview', authenticateToken, async (req, res) => {
  try {
    const [
      sessionsRes,
      skillsCountRes,
      storiesCountRes,
      targetJobRes,
      memoriesRes,
    ] = await Promise.all([
      supabase
        .from('interview_sessions')
        .select('*')
        .eq('user_id', req.user.id)
        .order('id', { ascending: false }),
      supabase
        .from('skills')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', req.user.id),
      supabase
        .from('stories')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', req.user.id),
      supabase
        .from('job_postings')
        .select('*')
        .eq('user_id', req.user.id)
        .order('id', { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from('candidate_memories')
        .select('*')
        .eq('user_id', req.user.id)
        .eq('is_active', true)
        .order('id', { ascending: false })
        .limit(5),
    ]);

    if (sessionsRes.error) throw sessionsRes.error;
    if (skillsCountRes.error) throw skillsCountRes.error;
    if (storiesCountRes.error) throw storiesCountRes.error;
    if (targetJobRes.error) throw targetJobRes.error;
    if (memoriesRes.error) throw memoriesRes.error;

    const allSessions = sessionsRes.data || [];
    const totalSessions = allSessions.length;
    const completedSessionsList = allSessions.filter(s => s.status === 'completed');
    const completedSessions = completedSessionsList.length;

    const scoredSessions = allSessions.filter(s => s.overall_score !== null && s.overall_score !== undefined);
    const avgScore =
      completedSessions > 0 && scoredSessions.length > 0
        ? Math.round(scoredSessions.reduce((acc, s) => acc + Number(s.overall_score), 0) / scoredSessions.length)
        : 0;

    const allSessionIds = allSessions.map(s => s.id);
    let questions = [];
    let answers = [];
    let evals = [];

    if (allSessionIds.length > 0) {
      const { data: qData, error: qErr } = await supabase
        .from('interview_questions')
        .select('id, interview_session_id')
        .in('interview_session_id', allSessionIds);
      if (qErr) throw qErr;
      questions = qData || [];

      const qIds = questions.map(q => q.id);
      if (qIds.length > 0) {
        const { data: aData, error: aErr } = await supabase
          .from('interview_answers')
          .select('id, interview_question_id')
          .in('interview_question_id', qIds);
        if (aErr) throw aErr;
        answers = aData || [];

        const aIds = answers.map(a => a.id);
        if (aIds.length > 0) {
          const { data: eData, error: eErr } = await supabase
            .from('answer_evaluations')
            .select('overall_score, technical_accuracy')
            .in('interview_answer_id', aIds);
          if (eErr) throw eErr;
          evals = eData || [];
        }
      }
    }

    const totalQuestions = answers.length;
    const totalSkills = skillsCountRes.count || 0;
    const totalStories = storiesCountRes.count || 0;

    const answeredQuestionIdSet = new Set(answers.map(a => a.interview_question_id));
    const questionsBySession = new Map();
    for (const q of questions) {
      const list = questionsBySession.get(q.interview_session_id) || [];
      list.push(q.id);
      questionsBySession.set(q.interview_session_id, list);
    }

    const recentSessions = allSessions.slice(0, 5).map(s => {
      const qList = questionsBySession.get(s.id) || [];
      const answeredQ = qList.filter(qId => answeredQuestionIdSet.has(qId)).length;
      return {
        ...s,
        total_questions: qList.length,
        answered_questions: answeredQ,
      };
    });

    let categoryScores = [];
    if ((completedSessions > 0 || totalQuestions > 0) && evals.length > 0) {
      const avgTech = Math.round(evals.reduce((a, e) => a + (e.technical_accuracy || e.overall_score || 0), 0) / evals.length);
      const avgOverall = Math.round(evals.reduce((a, e) => a + (e.overall_score || 0), 0) / evals.length);
      categoryScores = [
        { category: 'Technical', score: avgTech },
        { category: 'Behavioral STAR', score: Math.round(avgOverall * 0.95) },
        { category: 'Communication', score: Math.round(avgOverall * 0.92) },
        { category: 'Problem Solving', score: Math.round(avgOverall * 0.98) },
      ];
    }

    let targetJob = targetJobRes.data || null;
    if (targetJob) {
      const { data: reqs } = await supabase
        .from('job_requirements')
        .select('*')
        .eq('job_posting_id', targetJob.id)
        .maybeSingle();
      if (reqs) {
        reqs.required_skills = parseJsonSafe(reqs.required_skills, []);
      }
      targetJob.requirements = reqs || null;
    }

    const recentMemories = memoriesRes.data || [];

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
        target_job: targetJob,
        memory_insights: {
          recent_memories: recentMemories,
          strengths: recentMemories.filter(m => m.sentiment === 'strength').map(m => m.topic),
          weaknesses: recentMemories.filter(m => m.sentiment === 'weakness' || m.sentiment === 'gap').map(m => m.topic),
        },
      },
    });
  } catch (err) {
    console.error('Progress overview error:', err);
    return res.status(500).json({ message: 'Failed to load progress overview: ' + err.message });
  }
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

    // Compute prefilled answers from existing user profile for all 15 questions
    const contactLinks = [
      user.email ? `Email: ${user.email}` : '',
      user.profile?.phone ? `Phone: ${user.profile.phone}` : '',
      user.profile?.linkedin ? `LinkedIn: ${user.profile.linkedin}` : '',
      user.profile?.github ? `GitHub: ${user.profile.github}` : '',
      user.profile?.website ? `Portfolio: ${user.profile.website}` : '',
    ].filter(Boolean).join('\n');

    const explicitRole = target_role || user.profile?.target_roles?.[0] || (user.profile?.professional_headline && user.profile.professional_headline.toLowerCase() !== 'candidate' ? user.profile.professional_headline : '');

    const prefilled = {
      // 1. Personal Information
      full_name: user.profile?.full_name || user.name || '',
      location: user.profile?.location || '',
      contact_details: contactLinks || (user.email ? `Email: ${user.email}` : ''),

      // 2. Professional Profile
      professional_status: user.profile?.status || '',
      target_role_field: explicitRole,
      professional_description: user.profile?.professional_summary || '',

      // 3. Education
      education_background: (user.educations || []).map(ed => `Institution: ${ed.institution}\nDegree: ${ed.degree}${ed.field_of_study ? ` in ${ed.field_of_study}` : ''}${ed.end_date ? `\nGraduation Year: ${ed.end_date}` : ''}${ed.description ? `\nCGPA / Honors: ${ed.description}` : ''}`).join('\n\n'),
      academic_awards: '',

      // 4. Work Experience
      work_experience: (user.experiences || []).map(e => `Organization: ${e.company}\nJob Title: ${e.title}\nEmployment Period: ${e.start_date || ''} - ${e.end_date || 'Present'}\nMain Responsibilities: ${e.description || ''}`).join('\n\n'),
      practical_projects: (user.projects || []).map(p => `Project: ${p.title}\nRole: ${p.role || 'Developer'}\nTools Used: ${(p.technologies || []).join(', ')}\nResults: ${p.description || ''}`).join('\n\n'),

      // 5. Skills and Qualifications
      technical_skills: (user.skills || []).filter(s => s.category !== 'soft').map(s => s.name).join(', '),
      soft_skills: (user.skills || []).filter(s => s.category === 'soft').map(s => s.name).join(', '),
      languages: Array.isArray(user.profile?.languages) ? user.profile.languages.join(', ') : '',

      // 6. Additional Information
      certifications_training: (user.certifications || []).map(c => `${c.name}${c.issuing_organization ? ` (${c.issuing_organization}${c.issue_date ? `, ${c.issue_date}` : ''})` : ''}`).join('\n'),
      additional_activities: '',

      // Backward compatibility aliases
      headline: explicitRole,
      email: user.email || '',
      phone: user.profile?.phone || '',
      summary: user.profile?.professional_summary || '',
      experience_details: (user.experiences || []).map(e => `Company: ${e.company}\nTitle: ${e.title}\nDates: ${e.start_date || ''} - ${e.end_date || 'Present'}\nDetails: ${e.description || ''}`).join('\n\n'),
      education_details: (user.educations || []).map(ed => `Institution: ${ed.institution}\nDegree: ${ed.degree} (${ed.field_of_study || ''})\nDates: ${ed.start_date || ''} - ${ed.end_date || ''}\nDetails: ${ed.description || ''}`).join('\n\n'),
      project_details: (user.projects || []).map(p => `Project: ${p.title}\nRole: ${p.role || 'Developer'}\nTech Stack: ${(p.technologies || []).join(', ')}\nDetails: ${p.description || ''}`).join('\n\n'),
      certifications_list: (user.certifications || []).map(c => `${c.name} (${c.issuing_organization || ''})`).join(', '),
      languages_list: Array.isArray(user.profile?.languages) ? user.profile.languages.join(', ') : '',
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
      userProfile: req.user,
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
      userProfile: req.user,
    });

    return res.json({
      message: 'CV built successfully!',
      template_id: template_id || 'modern_executive',
      cv_data: cvData,
      user: req.user,
    });
  } catch (err) {
    console.error('CV build error:', err);
    return res.status(500).json({ message: 'Failed to build CV: ' + err.message });
  }
});

app.get('/api/cv-builder/saved', authenticateToken, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('built_cvs')
      .select('*')
      .eq('user_id', req.user.id)
      .order('id', { ascending: false });
    if (error) throw error;

    const list = (data || []).map(c => ({
      ...c,
      cv_data: parseJsonSafe(c.cv_data),
    }));
    return res.json({ data: list });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to load saved CVs: ' + err.message });
  }
});

app.post('/api/cv-builder/save', authenticateToken, async (req, res) => {
  const { title, template_id, cv_data } = req.body;
  if (!cv_data) return res.status(422).json({ message: 'CV data is required.' });

  try {
    const { data: inserted, error } = await supabase
      .from('built_cvs')
      .insert({
        user_id: req.user.id,
        template_id: template_id || 'modern_executive',
        title: title || 'My Professional CV',
        cv_data,
        updated_at: new Date().toISOString(),
      })
      .select('id')
      .single();

    if (error) throw error;

    return res.status(201).json({
      message: 'CV saved successfully!',
      id: inserted.id,
      user: req.user,
    });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to save CV: ' + err.message });
  }
});

app.post('/api/cv-builder/sync-profile', authenticateToken, async (req, res) => {
  const { answers, cv_data, target_role } = req.body;
  try {
    let dataToApply = cv_data;
    if (!dataToApply && answers) {
      dataToApply = await ai.synthesizeCv({
        answers,
        targetRole: target_role || req.user.profile?.target_roles?.[0] || req.user.profile?.professional_headline || '',
        userProfile: req.user,
      });
    }

    await applyParsedDataToUser(req.user.id, dataToApply, answers);
    const updatedUser = await getUserWithRelations(req.user.id);

    return res.json({
      message: 'Candidate profile populated with Quick CV builder details successfully!',
      user: updatedUser,
      cv_data: dataToApply,
    });
  } catch (err) {
    console.error('CV to profile sync error:', err);
    return res.status(500).json({ message: 'Failed to sync to profile: ' + err.message });
  }
});

app.delete('/api/cv-builder/saved/:id', authenticateToken, async (req, res) => {
  try {
    const { error } = await supabase
      .from('built_cvs')
      .delete()
      .eq('id', req.params.id)
      .eq('user_id', req.user.id);
    if (error) throw error;
    return res.json({ message: 'CV deleted successfully.' });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to delete CV: ' + err.message });
  }
});

// Root & Health check
app.get('/', (req, res) => {
  return res.json({ name: 'AI Powered CV builder and Interview preparation platform API', status: 'healthy', version: '2.0.0' });
});

// Keep-alive health check that also pings Supabase to prevent 7-day inactivity pause
app.get('/healthz', async (req, res) => {
  try {
    const { error } = await supabase.from('users').select('id', { count: 'exact', head: true });
    if (error) throw error;
    return res.json({ status: 'ok', database: 'connected', timestamp: new Date().toISOString() });
  } catch (err) {
    return res.status(500).json({ status: 'error', database: err.message });
  }
});

// Start Server
app.listen(PORT, '0.0.0.0', () => {
  console.log(`\x1b[32m[Node Backend] Server running on http://127.0.0.1:${PORT}\x1b[0m`);
});
