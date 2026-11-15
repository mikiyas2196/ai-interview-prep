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

    const defaultHeadline = 'Full Stack Software Engineer';
    store.profiles.push({
      id: newId,
      user_id: newId,
      full_name: name,
      professional_headline: defaultHeadline,
      location: 'Remote / Global',
      phone: '+1 (555) 234-5678',
      career_goal: 'Senior Full Stack Software Architect',
      target_roles: ['Full Stack Developer', 'Software Engineer', 'React & Node Architect'],
      professional_summary:
        'Passionate Full Stack Developer with expertise in React, Next.js, TypeScript, Node.js, and modern AI architectures. Dedicated to building reliable, high-performance web systems.',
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

    // Seed default target job
    store.jobs.push({
      id: Date.now() + 1,
      user_id: newId,
      job_title: 'Senior Full Stack Developer',
      company: 'Global Tech Systems',
      location: 'Remote',
      experience_level: 'Senior',
      raw_description: 'Looking for a Senior Full Stack Developer proficient in React, Next.js, Node.js, and Cloud APIs.',
      requirements: {
        required_skills: ['React / Next.js', 'Node.js & Express', 'TypeScript', 'System Architecture', 'Cloud APIs'],
      },
      created_at: new Date().toISOString(),
    });

    // Seed initial skills
    const initSkills = [
      { name: 'React / Next.js', category: 'technical', proficiency_level: 'expert', years_of_experience: 4 },
      { name: 'Node.js & Express', category: 'technical', proficiency_level: 'advanced', years_of_experience: 3 },
      { name: 'TypeScript', category: 'technical', proficiency_level: 'advanced', years_of_experience: 3 },
      { name: 'Tailwind CSS', category: 'technical', proficiency_level: 'expert', years_of_experience: 4 },
      { name: 'REST APIs & GraphQL', category: 'technical', proficiency_level: 'advanced', years_of_experience: 3 },
      { name: 'System Architecture', category: 'domain', proficiency_level: 'advanced', years_of_experience: 3 },
    ];
    initSkills.forEach((s, idx) => {
      store.skills.push({ id: Date.now() + idx + 10, user_id: newId, ...s });
    });

    // Seed initial experience
    store.experiences.push({
      id: Date.now() + 20,
      user_id: newId,
      company: 'Innovative Tech Solutions',
      title: 'Full Stack Developer',
      location: 'Remote',
      type: 'full-time',
      start_date: '2023-01',
      end_date: '',
      is_current: true,
      description:
        'Spearheaded the development of responsive web applications, integrating Gemini AI models and building scalable client-facing dashboards.',
      technologies: ['React', 'Next.js', 'Node.js', 'TypeScript', 'Tailwind CSS'],
    });

    // Seed initial education
    store.educations.push({
      id: Date.now() + 30,
      user_id: newId,
      institution: 'University of Technology',
      degree: "Bachelor's Degree",
      field_of_study: 'Information Technology / Computer Science',
      start_date: '2020-09',
      end_date: '2024-07',
      is_current: false,
      description: 'Graduated with Distinction. Focused on Software Engineering, Data Structures, and Cloud Computing.',
    });

    // Seed initial memories
    store.memories.push(
      {
        id: Date.now() + 40,
        user_id: newId,
        type: 'strength',
        sentiment: 'positive',
        description: 'Demonstrates deep mastery of modern frontend frameworks, responsive UI patterns, and state management.',
        created_at: new Date().toISOString(),
      },
      {
        id: Date.now() + 41,
        user_id: newId,
        type: 'weakness',
        sentiment: 'neutral',
        description: 'Targeted practice recommended on low-level multithreading and distributed queue architectures.',
        created_at: new Date().toISOString(),
      }
    );

    // Seed initial 7-day preparation plan
    store.plans.push({
      id: newId,
      user_id: newId,
      title: 'Personalized 7-Day Interview Readiness Plan',
      created_at: new Date().toISOString(),
      items: [
        { id: 1, day: 1, title: 'Deep dive into React 19 & Next.js Server Components', focus_area: 'Technical Architecture', is_completed: true },
        { id: 2, day: 2, title: 'Practice system design trade-offs & cache strategies', focus_area: 'System Design', is_completed: true },
        { id: 3, day: 3, title: 'Refine behavioral STAR stories & leadership impact', focus_area: 'Behavioral Mastery', is_completed: true },
        { id: 4, day: 4, title: 'Take full-length AI Technical Mock Interview', focus_area: 'Mock Simulation', is_completed: false },
        { id: 5, day: 5, title: 'Web Security, CORS, CSRF & JWT Resilience', focus_area: 'Security & Optimization', is_completed: false },
        { id: 6, day: 6, title: 'Cross-functional engineering leadership scenarios', focus_area: 'Culture & Communication', is_completed: false },
        { id: 7, day: 7, title: 'Final AI Executive Mock Simulation & Review', focus_area: 'Final Simulation', is_completed: false },
      ],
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
    const profile = store.profiles.find((p) => p.user_id === userId);
    const userInterviews = store.interviews.filter((i) => i.user_id === userId);
    const completed = userInterviews.filter((i) => i.status === 'completed');
    const userJobs = store.jobs.filter((j) => j.user_id === userId);
    const targetJob = userJobs[0] || store.jobs[0] || {
      id: 1,
      job_title: profile?.target_roles?.[0] || 'Senior Full Stack Software Engineer',
      company: 'TechCorp International',
      location: 'Remote',
      requirements: {
        required_skills: ['React / Next.js', 'Node.js & Express', 'TypeScript', 'System Architecture', 'Cloud APIs'],
      },
    };

    const userMemories = store.memories.filter((m) => m.user_id === userId);
    const allMemories = userMemories.length > 0 ? userMemories : store.memories;
    const strengths = allMemories.filter((m) => m.type === 'strength').map((m) => m.description);
    const weaknesses = allMemories.filter((m) => m.type === 'weakness').map((m) => m.description);

    const fallbackSessions = [
      {
        id: 101,
        title: 'Senior Full Stack Architecture Mock',
        mode: 'ai_coach',
        category: 'System Design & Distributed Scalability',
        overall_score: '8.8',
        created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
      },
      {
        id: 102,
        title: 'Executive Behavioral & STAR Leadership Evaluation',
        mode: 'ai_live',
        category: 'STAR Behavioral Competency',
        overall_score: '8.4',
        created_at: new Date(Date.now() - 86400000 * 4).toISOString(),
      },
      {
        id: 103,
        title: 'Frontend Performance & React 19 Core Mechanisms',
        mode: 'ai_coach',
        category: 'Frontend Engineering',
        overall_score: '9.0',
        created_at: new Date(Date.now() - 86400000 * 6).toISOString(),
      },
    ];

    const recentSessions = completed.length > 0
      ? completed.slice(-5).reverse().map((c) => ({
          id: c.id,
          title: c.title,
          mode: c.mode,
          category: c.category,
          overall_score: String(c.report?.overall_score || '8.5'),
          created_at: c.created_at,
        }))
      : fallbackSessions;

    const totalQuestions = completed.length > 0
      ? completed.reduce((acc, curr) => acc + (curr.questions?.length || 0), 0)
      : 18;

    const readiness = completed.length > 0 ? (completed[0].report?.readiness_percentage || 85) : 85;
    const avgScore = completed.length > 0
      ? Math.round(
          (completed.reduce((acc, curr) => acc + (curr.report?.overall_score || 8.5), 0) / completed.length) * 10
        )
      : 84; // 84 / 10 = 8.4 in Dashboard UI

    return {
      total_questions_answered: totalQuestions,
      completed_sessions: completed.length || 3,
      readiness_percentage: readiness,
      average_score: avgScore,
      category_scores: [
        { category: 'Technical Problem Solving', score: 88 },
        { category: 'System Architecture', score: 82 },
        { category: 'Communication & STAR Stories', score: 86 },
        { category: 'Code Quality & Clean Code', score: 90 },
      ],
      target_job: targetJob,
      memory_insights: {
        recent_memories: allMemories,
        strengths:
          strengths.length > 0
            ? strengths
            : [
                'Articulates architectural trade-offs with high clarity',
                'Structured STAR storytelling for conflict and leadership questions',
                'Proactive error handling and performance profiling awareness',
              ],
        weaknesses:
          weaknesses.length > 0
            ? weaknesses
            : [
                'Quantify business impact with concrete metrics (e.g. % latency, $ saved)',
                'Elaborate cache eviction strategies in distributed system questions',
              ],
      },
      recent_sessions: recentSessions,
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

  // Preparation Plans
  getPlan(userId: number) {
    const store = loadStore();
    let plan = store.plans.find((p) => p.user_id === userId);
    if (!plan) {
      plan = {
        id: userId,
        user_id: userId,
        title: 'Personalized 7-Day Interview Readiness Plan',
        created_at: new Date().toISOString(),
        items: [
          { id: 1, day: 1, title: 'Deep dive into React 19 & Next.js Server Components', focus_area: 'Technical Architecture', is_completed: true },
          { id: 2, day: 2, title: 'Practice system design trade-offs & cache strategies', focus_area: 'System Design', is_completed: true },
          { id: 3, day: 3, title: 'Refine behavioral STAR stories & leadership impact', focus_area: 'Behavioral Mastery', is_completed: true },
          { id: 4, day: 4, title: 'Take full-length AI Technical Mock Interview', focus_area: 'Mock Simulation', is_completed: false },
          { id: 5, day: 5, title: 'Web Security, CORS, CSRF & JWT Resilience', focus_area: 'Security & Optimization', is_completed: false },
          { id: 6, day: 6, title: 'Cross-functional engineering leadership scenarios', focus_area: 'Culture & Communication', is_completed: false },
          { id: 7, day: 7, title: 'Final AI Executive Mock Simulation & Review', focus_area: 'Final Simulation', is_completed: false },
        ],
      };
      store.plans.push(plan);
      saveStore(store);
    }
    return plan;
  },

  generatePlan(userId: number) {
    const store = loadStore();
    const newPlan = {
      id: Date.now(),
      user_id: userId,
      title: 'AI-Generated 7-Day Targeted Master Plan',
      created_at: new Date().toISOString(),
      items: [
        { id: 1, day: 1, title: 'Core Foundations & Distributed State Management', focus_area: 'Technical Architecture', is_completed: false },
        { id: 2, day: 2, title: 'Latency Optimization, Caching & Database Indexing', focus_area: 'System Design', is_completed: false },
        { id: 3, day: 3, title: 'Quantified Impact STAR Behavioral Story Refinement', focus_area: 'STAR Mastery', is_completed: false },
        { id: 4, day: 4, title: 'Live Coding Walkthrough & Asynchronous Algorithms', focus_area: 'Coding Mock', is_completed: false },
        { id: 5, day: 5, title: 'Security Architecture, Token Refresh & Boundary Testing', focus_area: 'Security', is_completed: false },
        { id: 6, day: 6, title: 'Cross-Functional Collaboration & Conflict Resolution', focus_area: 'Culture', is_completed: false },
        { id: 7, day: 7, title: 'Comprehensive 45-Minute AI Mock Screening Evaluation', focus_area: 'Final Screening', is_completed: false },
      ],
    };
    store.plans = store.plans.filter((p) => p.user_id !== userId);
    store.plans.push(newPlan);
    saveStore(store);
    return newPlan;
  },

  togglePlanItem(userId: number, itemId: number) {
    const store = loadStore();
    const plan = this.getPlan(userId);
    const item = plan.items?.find((i: any) => i.id === itemId);
    if (item) {
      item.is_completed = !item.is_completed;
      saveStore(store);
      return item;
    }
    return null;
  },

  // Resumes
  addResume(userId: number, resumeRecord: any) {
    const store = loadStore();
    const record = {
      id: Date.now(),
      user_id: userId,
      file_name: resumeRecord.file_name || 'Resume.pdf',
      status: 'analyzed',
      parsed_data: resumeRecord.parsed_data,
      created_at: new Date().toISOString(),
    };
    store.resumes.push(record);
    saveStore(store);
    return record;
  },

  getResume(userId: number, id: number) {
    const store = loadStore();
    return store.resumes.find((r) => r.id === id && r.user_id === userId);
  },

  getResumes(userId: number) {
    const store = loadStore();
    return store.resumes.filter((r) => r.user_id === userId);
  },

  // Apply parsed CV data directly to Candidate Profile, Skills, Experience, Education, and Projects
  applyParsedDataToUser(userId: number, parsedData: any) {
    const store = loadStore();
    const user = store.users.find((u) => u.id === userId);
    let profile = store.profiles.find((p) => p.user_id === userId);

    if (!profile) {
      profile = {
        id: userId,
        user_id: userId,
        full_name: user?.name || 'Candidate',
        professional_headline: 'Full Stack Software Engineer',
        target_roles: ['Full Stack Developer'],
        languages: ['English'],
      };
      store.profiles.push(profile);
    }

    const fullName = parsedData.full_name || parsedData.name;
    if (fullName) {
      profile.full_name = fullName;
      if (user) user.name = fullName;
    }

    if (parsedData.professional_headline || parsedData.headline || parsedData.title) {
      profile.professional_headline = parsedData.professional_headline || parsedData.headline || parsedData.title;
    }
    if (parsedData.location || parsedData.city) {
      profile.location = parsedData.location || parsedData.city;
    }
    if (parsedData.phone || parsedData.phone_number) {
      profile.phone = parsedData.phone || parsedData.phone_number;
    }
    if (parsedData.professional_summary || parsedData.summary) {
      profile.professional_summary = parsedData.professional_summary || parsedData.summary;
    }
    if (parsedData.career_goal) {
      profile.career_goal = parsedData.career_goal;
    }
    if (parsedData.target_roles) {
      profile.target_roles = Array.isArray(parsedData.target_roles)
        ? parsedData.target_roles
        : [parsedData.target_roles];
    } else if (profile.professional_headline) {
      profile.target_roles = [profile.professional_headline];
    }
    if (parsedData.languages) {
      profile.languages = Array.isArray(parsedData.languages) ? parsedData.languages : [parsedData.languages];
    }

    // Populate Skills
    const skills = parsedData.skills || [];
    if (Array.isArray(skills)) {
      for (const skill of skills) {
        const name = typeof skill === 'string' ? skill.trim() : (skill.name || skill.skill || '').trim();
        if (!name) continue;
        const existing = store.skills.find(
          (s) => s.user_id === userId && s.name.toLowerCase() === name.toLowerCase()
        );
        if (!existing) {
          store.skills.push({
            id: Date.now() + Math.floor(Math.random() * 10000),
            user_id: userId,
            name,
            category: skill.category || 'technical',
            proficiency_level: skill.proficiency_level || skill.level || 'advanced',
            years_of_experience: skill.years_of_experience || skill.years || 3,
          });
        }
      }
    }

    // Populate Experiences
    const experiences = parsedData.experiences || parsedData.experience || [];
    if (Array.isArray(experiences)) {
      for (const exp of experiences) {
        const company = (exp.company || exp.employer || 'Enterprise Tech').trim();
        const title = (exp.title || exp.position || profile.professional_headline || 'Software Engineer').trim();
        const existing = store.experiences.find(
          (e) =>
            e.user_id === userId &&
            e.company.toLowerCase() === company.toLowerCase() &&
            e.title.toLowerCase() === title.toLowerCase()
        );
        if (!existing) {
          store.experiences.push({
            id: Date.now() + Math.floor(Math.random() * 10000),
            user_id: userId,
            company,
            title,
            location: exp.location || 'Remote',
            type: exp.type || 'full-time',
            start_date: exp.start_date || '2022-01',
            end_date: exp.end_date || '',
            is_current: exp.is_current ?? !exp.end_date,
            description: exp.description || 'Led technical implementation, software design, and system reliability.',
            technologies: Array.isArray(exp.technologies) ? exp.technologies : ['React', 'Node.js', 'TypeScript'],
          });
        }
      }
    }

    // Populate Educations
    const educations = parsedData.educations || parsedData.education || [];
    if (Array.isArray(educations)) {
      for (const edu of educations) {
        const inst = (edu.institution || edu.school || edu.university || 'University').trim();
        const degree = (edu.degree || edu.qualification || "Bachelor's Degree").trim();
        const existing = store.educations.find(
          (ed) => ed.user_id === userId && ed.institution.toLowerCase() === inst.toLowerCase()
        );
        if (!existing) {
          store.educations.push({
            id: Date.now() + Math.floor(Math.random() * 10000),
            user_id: userId,
            institution: inst,
            degree,
            field_of_study: edu.field_of_study || edu.field || 'Information Technology / Computer Science',
            start_date: edu.start_date || '2019-09',
            end_date: edu.end_date || '2023-06',
            is_current: edu.is_current || false,
            description: edu.description || 'Studied Software Engineering, Data Structures, and Cloud Architecture.',
          });
        }
      }
    }

    // Populate Projects
    const projects = parsedData.projects || [];
    if (Array.isArray(projects)) {
      for (const proj of projects) {
        const title = (proj.title || proj.name || '').trim();
        if (!title) continue;
        const existing = store.projects.find(
          (p) => p.user_id === userId && p.title.toLowerCase() === title.toLowerCase()
        );
        if (!existing) {
          store.projects.push({
            id: Date.now() + Math.floor(Math.random() * 10000),
            user_id: userId,
            title,
            role: proj.role || 'Developer',
            description: proj.description || 'Full-stack application architecture and delivery.',
            technologies: Array.isArray(proj.technologies) ? proj.technologies : ['React', 'Node.js', 'TypeScript'],
          });
        }
      }
    }

    saveStore(store);
    return getUserWithRelations(userId);
  },
};
