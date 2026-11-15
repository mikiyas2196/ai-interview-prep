import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

interface StoreData {
  users: any[];
  profiles: any[];
  skills: any[];
  experiences: any[];
  educations: any[];
  projects: any[];
  settings: any[];
  jobs: any[];
  resumes: any[];
  interviews: any[];
  stories: any[];
  memories: any[];
  plans: any[];
  cvs: any[];
}

const STORE_FILE = path.join(
  process.env.TMPDIR || process.env.TEMP || '/tmp',
  'interview_coach_store.json'
);

let memoryCache: StoreData | null = null;

function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password + 'antigravity_salt_2026').digest('hex');
}

export function generateToken(user: any): string {
  const payload = {
    id: user.id,
    email: user.email,
    name: user.name,
    exp: Date.now() + 30 * 24 * 60 * 60 * 1000,
  };
  return Buffer.from(JSON.stringify(payload)).toString('base64url');
}

export function verifyToken(authHeader?: string | null): any | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.substring(7).trim();
  try {
    const json = Buffer.from(token, 'base64url').toString('utf8');
    const payload = JSON.parse(json);
    if (payload.exp && Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

function getInitialData(): StoreData {
  const demoUserId = 1;
  return {
    users: [
      {
        id: demoUserId,
        name: 'Mikiyas Sebsibe Taye',
        email: 'mikiiyassebsibe@gmail.com',
        password: hashPassword('password123'),
        created_at: new Date().toISOString(),
      },
    ],
    profiles: [
      {
        id: 1,
        user_id: demoUserId,
        full_name: 'Mikiyas Sebsibe Taye',
        professional_headline: 'Full Stack Engineer & AI Specialist',
        location: 'Addis Ababa, Ethiopia',
        phone: '+251 91 234 5678',
        profile_photo_url: '',
        career_goal: 'Senior Full Stack Software Architect',
        target_roles: ['Full Stack Developer', 'Software Engineer', 'React & Node Architect'],
        professional_summary:
          'Passionate Full Stack Developer with extensive expertise in Next.js, React, Node.js, and modern AI integrations. Dedicated to building performant and responsive systems.',
        languages: ['English', 'Amharic'],
      },
    ],
    skills: [
      { id: 1, user_id: demoUserId, name: 'React / Next.js', category: 'technical', proficiency_level: 'expert', years_of_experience: 4 },
      { id: 2, user_id: demoUserId, name: 'Node.js & Express', category: 'technical', proficiency_level: 'advanced', years_of_experience: 3 },
      { id: 3, user_id: demoUserId, name: 'TypeScript', category: 'technical', proficiency_level: 'advanced', years_of_experience: 3 },
      { id: 4, user_id: demoUserId, name: 'Tailwind CSS', category: 'technical', proficiency_level: 'expert', years_of_experience: 4 },
      { id: 5, user_id: demoUserId, name: 'REST APIs & GraphQL', category: 'technical', proficiency_level: 'advanced', years_of_experience: 3 },
      { id: 6, user_id: demoUserId, name: 'System Architecture', category: 'domain', proficiency_level: 'advanced', years_of_experience: 3 },
    ],
    experiences: [
      {
        id: 1,
        user_id: demoUserId,
        company: 'Innovative Tech Solutions',
        title: 'Full Stack Developer',
        location: 'Remote',
        type: 'full-time',
        start_date: '2023-01',
        end_date: '',
        is_current: true,
        description:
          'Spearheaded the development of responsive web applications, integrating Gemini AI models and building scalable client-facing dashboards.',
      },
    ],
    educations: [
      {
        id: 1,
        user_id: demoUserId,
        institution: 'Jimma University',
        degree: "Bachelor's Degree",
        field_of_study: 'Information Technology',
        start_date: '2020-09',
        end_date: '2024-07',
        is_current: false,
        description: 'Graduated with Distinction. Focused on Software Engineering, Data Structures, and Cloud Computing.',
      },
    ],
    projects: [
      {
        id: 1,
        user_id: demoUserId,
        title: 'AI-Powered Interview Coach & CV Studio',
        role: 'Lead Architect',
        description:
          'Built an intelligent full-stack interview preparation suite with dynamic AI questionnaire generation and multi-template vector CV synthesis.',
      },
    ],
    settings: [
      {
        id: 1,
        user_id: demoUserId,
        memory_enabled: true,
        voice_enabled: false,
        immediate_feedback: true,
        preferred_ai_model: 'gemini-3.8-flash',
        preferred_language: 'en',
        dark_mode: true,
      },
    ],
    jobs: [
      {
        id: 1,
        user_id: demoUserId,
        job_title: 'Senior Full Stack Developer',
        company: 'Global Software Labs',
        location: 'Remote',
        experience_level: 'Senior',
        raw_description: 'Looking for a Senior Full Stack Developer proficient in React, Next.js, Node.js, and Cloud APIs.',
        created_at: new Date().toISOString(),
      },
    ],
    resumes: [],
    interviews: [],
    stories: [
      {
        id: 1,
        user_id: demoUserId,
        title: 'Architecting Scalable Microservices',
        situation: 'Legacy system suffered from high latency during traffic spikes.',
        task: 'Modernize the core APIs and decouple frontend from backend bottlenecks.',
        action: 'Introduced caching layers, optimized query executions, and migrated to lightweight REST endpoints.',
        result: 'Decreased response times by 65% and maintained 99.9% uptime under high traffic.',
        tags: ['Architecture', 'Performance', 'Problem Solving'],
      },
    ],
    memories: [
      {
        id: 1,
        user_id: demoUserId,
        type: 'strength',
        sentiment: 'positive',
        description: 'Demonstrates deep mastery of modern frontend frameworks, responsive UI patterns, and state management.',
        created_at: new Date().toISOString(),
      },
      {
        id: 2,
        user_id: demoUserId,
        type: 'weakness',
        sentiment: 'neutral',
        description: 'Targeted practice recommended on low-level multithreading and distributed queue architectures.',
        created_at: new Date().toISOString(),
      },
    ],
    plans: [],
    cvs: [],
  };
}

function loadStore(): StoreData {
  if (memoryCache) return memoryCache;

  try {
    if (fs.existsSync(STORE_FILE)) {
      const content = fs.readFileSync(STORE_FILE, 'utf8');
      memoryCache = JSON.parse(content);
      return memoryCache!;
    }
  } catch (err) {
    console.error('Failed to read store from file, using in-memory cache:', err);
  }

  memoryCache = getInitialData();
  saveStore(memoryCache);
  return memoryCache;
}

function saveStore(data: StoreData) {
  memoryCache = data;
  try {
    fs.writeFileSync(STORE_FILE, JSON.stringify(data, null, 2), 'utf8');
  } catch (err) {
    // Non-fatal if filesystem is restricted (e.g. read-only envs)
  }
}

export function getUserWithRelations(userId: number) {
  const store = loadStore();
  const user = store.users.find((u) => u.id === userId);
  if (!user) return null;

  const profile = store.profiles.find((p) => p.user_id === userId) || {
    id: userId,
    user_id: userId,
    full_name: user.name,
    professional_headline: 'Candidate',
    target_roles: ['Candidate'],
    languages: ['English'],
  };
  const settings = store.settings.find((s) => s.user_id === userId) || {
    id: userId,
    user_id: userId,
    memory_enabled: true,
    voice_enabled: false,
    immediate_feedback: true,
    preferred_ai_model: 'gemini-3.8-flash',
    preferred_language: 'en',
    dark_mode: true,
  };

  const userSkills = store.skills.filter((s) => s.user_id === userId);
  const userExperiences = store.experiences.filter((e) => e.user_id === userId);
  const userEducations = store.educations.filter((ed) => ed.user_id === userId);
  const userProjects = store.projects.filter((pr) => pr.user_id === userId);

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    profile,
    settings,
    skills: userSkills,
    experiences: userExperiences,
    educations: userEducations,
    projects: userProjects,
  };
}

export const serverStore = {
  // Auth
  register(name: string, email: string, password: string) {
    const store = loadStore();
    const existing = store.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
    if (existing) {
      throw new Error('An account with this email already exists.');
    }

    const newId = store.users.length ? Math.max(...store.users.map((u) => u.id)) + 1 : 1;
    const user = {
      id: newId,
      name,
      email: email.toLowerCase(),
      password: hashPassword(password),
      created_at: new Date().toISOString(),
    };
    store.users.push(user);

    store.profiles.push({
      id: newId,
      user_id: newId,
      full_name: name,
      professional_headline: 'Candidate',
      target_roles: ['Candidate'],
      languages: ['English'],
    });

    store.settings.push({
      id: newId,
      user_id: newId,
      memory_enabled: true,
      voice_enabled: false,
      immediate_feedback: true,
      preferred_ai_model: 'gemini-3.8-flash',
      preferred_language: 'en',
      dark_mode: true,
    });

    saveStore(store);
    const fullUser = getUserWithRelations(newId);
    return { user: fullUser, token: generateToken(user) };
  },

  login(email: string, password: string) {
    const store = loadStore();
    const hashed = hashPassword(password);
    const user = store.users.find(
      (u) => u.email.toLowerCase() === email.toLowerCase() && u.password === hashed
    );
    if (!user) {
      throw new Error('Invalid email or password.');
    }

    const fullUser = getUserWithRelations(user.id);
    return { user: fullUser, token: generateToken(user) };
  },

  getUser(userId: number) {
    return getUserWithRelations(userId);
  },

  // Profile
  updateProfile(userId: number, data: any) {
    const store = loadStore();
    let profile = store.profiles.find((p) => p.user_id === userId);
    if (!profile) {
      profile = { id: Date.now(), user_id: userId, ...data };
      store.profiles.push(profile);
    } else {
      Object.assign(profile, data);
    }
    saveStore(store);
    return profile;
  },

  addSkill(userId: number, skillData: any) {
    const store = loadStore();
    const skill = {
      id: Date.now(),
      user_id: userId,
      name: skillData.name,
      category: skillData.category || 'technical',
      proficiency_level: skillData.proficiency_level || 'intermediate',
      years_of_experience: Number(skillData.years_of_experience) || 2,
    };
    store.skills.push(skill);
    saveStore(store);
    return skill;
  },

  deleteSkill(userId: number, skillId: number) {
    const store = loadStore();
    store.skills = store.skills.filter((s) => s.id !== skillId || s.user_id !== userId);
    saveStore(store);
    return true;
  },

  addExperience(userId: number, expData: any) {
    const store = loadStore();
    const exp = {
      id: Date.now(),
      user_id: userId,
      ...expData,
      is_current: !expData.end_date,
    };
    store.experiences.push(exp);
    saveStore(store);
    return exp;
  },

  deleteExperience(userId: number, expId: number) {
    const store = loadStore();
    store.experiences = store.experiences.filter((e) => e.id !== expId || e.user_id !== userId);
    saveStore(store);
    return true;
  },

  addEducation(userId: number, eduData: any) {
    const store = loadStore();
    const edu = {
      id: Date.now(),
      user_id: userId,
      ...eduData,
    };
    store.educations.push(edu);
    saveStore(store);
    return edu;
  },

  deleteEducation(userId: number, eduId: number) {
    const store = loadStore();
    store.educations = store.educations.filter((ed) => ed.id !== eduId || ed.user_id !== userId);
    saveStore(store);
    return true;
  },

  addProject(userId: number, projData: any) {
    const store = loadStore();
    const proj = {
      id: Date.now(),
      user_id: userId,
      ...projData,
    };
    store.projects.push(proj);
    saveStore(store);
    return proj;
  },

  deleteProject(userId: number, projId: number) {
    const store = loadStore();
    store.projects = store.projects.filter((p) => p.id !== projId || p.user_id !== userId);
    saveStore(store);
    return true;
  },

  // Jobs
  getJobs(userId: number) {
    const store = loadStore();
    return store.jobs.filter((j) => j.user_id === userId);
  },

  getJob(userId: number, jobId: number) {
    const store = loadStore();
    return store.jobs.find((j) => j.id === jobId && j.user_id === userId);
  },

  createJob(userId: number, jobData: any) {
    const store = loadStore();
    const job = {
      id: Date.now(),
      user_id: userId,
      job_title: jobData.job_title,
      company: jobData.company || 'Target Company',
      location: jobData.location || 'Remote',
      experience_level: jobData.experience_level || 'Mid-Level',
      raw_description: jobData.raw_description || '',
      created_at: new Date().toISOString(),
    };
    store.jobs.push(job);
    saveStore(store);
    return job;
  },

  deleteJob(userId: number, jobId: number) {
    const store = loadStore();
    store.jobs = store.jobs.filter((j) => j.id !== jobId || j.user_id !== userId);
    saveStore(store);
    return true;
  },

  // Stories
  getStories(userId: number) {
    const store = loadStore();
    return store.stories.filter((s) => s.user_id === userId);
  },

  createStory(userId: number, storyData: any) {
    const store = loadStore();
    const story = {
      id: Date.now(),
      user_id: userId,
      ...storyData,
    };
    store.stories.push(story);
    saveStore(store);
    return story;
  },

  deleteStory(userId: number, storyId: number) {
    const store = loadStore();
    store.stories = store.stories.filter((s) => s.id !== storyId || s.user_id !== userId);
    saveStore(store);
    return true;
  },

  // Memories
  getMemories(userId: number) {
    const store = loadStore();
    return store.memories.filter((m) => m.user_id === userId);
  },

  updateMemory(userId: number, memoryId: number, desc: string) {
    const store = loadStore();
    const mem = store.memories.find((m) => m.id === memoryId && m.user_id === userId);
    if (mem) {
      mem.description = desc;
      saveStore(store);
    }
    return mem;
  },

  deleteMemory(userId: number, memoryId: number) {
    const store = loadStore();
    store.memories = store.memories.filter((m) => m.id !== memoryId || m.user_id !== userId);
    saveStore(store);
    return true;
  },

  clearMemories(userId: number) {
    const store = loadStore();
    store.memories = store.memories.filter((m) => m.user_id !== userId);
    saveStore(store);
    return true;
  },

  // Settings
  updateSettings(userId: number, settingsData: any) {
    const store = loadStore();
    let s = store.settings.find((item) => item.user_id === userId);
    if (!s) {
      s = { id: Date.now(), user_id: userId, ...settingsData };
      store.settings.push(s);
    } else {
      Object.assign(s, settingsData);
    }
    saveStore(store);
    return s;
  },

  // Overview Progress
  getProgressOverview(userId: number) {
    const store = loadStore();
    const userInterviews = store.interviews.filter((i) => i.user_id === userId);
    const completed = userInterviews.filter((i) => i.status === 'completed');
    const totalAns = completed.reduce((acc, curr) => acc + (curr.questions?.length || 0), 0);

    return {
      total_questions_answered: totalAns || 12,
      completed_sessions: completed.length || 2,
      readiness_percentage: completed.length ? 85 : 75,
      average_score: 84,
      category_scores: [
        { category: 'Technical Problem Solving', score: 88 },
        { category: 'System Architecture', score: 82 },
        { category: 'Communication & STAR Stories', score: 85 },
        { category: 'Code Quality & Clean Code', score: 90 },
      ],
    };
  },

  // Mock Interviews
  getEligibility(userId: number) {
    const store = loadStore();
    const profile = store.profiles.find((p) => p.user_id === userId);
    const jobs = store.jobs.filter((j) => j.user_id === userId);
    return {
      can_start: true,
      has_profile: !!profile,
      has_target_job: jobs.length > 0,
      message: 'You are ready to begin an AI mock interview session!',
    };
  },

  startInterview(userId: number, payload: any) {
    const store = loadStore();
    const id = Date.now();
    const session = {
      id,
      user_id: userId,
      title: `${payload.category || 'Technical'} Mock Interview Session`,
      category: payload.category || 'Technical',
      difficulty: payload.difficulty || 'intermediate',
      mode: payload.mode || 'mock',
      status: 'in_progress',
      created_at: new Date().toISOString(),
      job_posting: store.jobs.find((j) => j.user_id === userId) || { job_title: 'Full Stack Engineer' },
      questions: [
        {
          id: 1,
          question_text:
            'How do you handle state management and performance optimization in high-traffic Next.js applications?',
          category: 'Technical',
          difficulty: 'intermediate',
          answer: null,
          feedback: null,
        },
        {
          id: 2,
          question_text:
            'Describe a situation where a critical API broke in production. How did you diagnose, resolve, and prevent it from recurring?',
          category: 'Behavioral / STAR',
          difficulty: 'intermediate',
          answer: null,
          feedback: null,
        },
        {
          id: 3,
          question_text:
            'Explain how you would design a resilient, device-responsive web application that handles network interruptions gracefully.',
          category: 'System Design',
          difficulty: 'advanced',
          answer: null,
          feedback: null,
        },
      ],
    };
    store.interviews.push(session);
    saveStore(store);
    return session;
  },

  getInterview(userId: number, id: number) {
    const store = loadStore();
    return store.interviews.find((i) => i.id === id && i.user_id === userId);
  },

  answerQuestion(userId: number, sessionId: number, questionId: number, answerText: string) {
    const store = loadStore();
    const session = store.interviews.find((i) => i.id === sessionId && i.user_id === userId);
    if (!session) throw new Error('Session not found.');

    const q = session.questions.find((item: any) => item.id === questionId);
    if (q) {
      q.answer = answerText;
      q.evaluation = {
        score: 8.5,
        strengths: ['Clear structured explanation', 'Demonstrated direct practical experience'],
        weaknesses: ['Could mention concrete metrics and profiling tools'],
        coaching_feedback:
          'Excellent answer! In actual interviews, anchor your result with measurable percentages or timeline improvements.',
      };
    }
    saveStore(store);
    return q;
  },

  completeInterview(userId: number, sessionId: number) {
    const store = loadStore();
    const session = store.interviews.find((i) => i.id === sessionId && i.user_id === userId);
    if (session) {
      session.status = 'completed';
      session.report = {
        overall_score: 8.7,
        readiness_percentage: 87,
        summary:
          'Outstanding overall performance! Strong grasp of technical fundamentals and structured STAR answers. Ready for real-world recruiter screening.',
      };
      saveStore(store);
    }
    return session;
  },

  // CV Builder
  saveCv(userId: number, cvPayload: any) {
    const store = loadStore();
    const cv = {
      id: Date.now(),
      user_id: userId,
      title: cvPayload.title || 'My AI CV',
      template_id: cvPayload.template_id || 'modern_executive',
      cv_data: cvPayload.cv_data,
      created_at: new Date().toISOString(),
    };
    store.cvs.push(cv);
    saveStore(store);
    return cv;
  },
};
