import { NextRequest, NextResponse } from 'next/server';
import { serverStore, verifyToken } from '@/lib/serverStore';

// Helper to authenticate request
function getAuthUser(req: NextRequest) {
  const authHeader = req.headers.get('authorization');
  const payload = verifyToken(authHeader);
  if (!payload) return null;
  return serverStore.getUser(payload.id);
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ route: string[] }> }) {
  const { route } = await params;
  const path = route.join('/');
  const user = getAuthUser(req);

  // 1. Auth check
  if (path === 'auth/me') {
    if (!user) return NextResponse.json({ message: 'Unauthenticated.' }, { status: 401 });
    return NextResponse.json({ user });
  }

  // 2. Profile
  if (path === 'profile') {
    if (!user) return NextResponse.json({ message: 'Unauthenticated.' }, { status: 401 });
    return NextResponse.json({ data: user.profile, user });
  }

  // 3. Progress Overview
  if (path === 'progress/overview') {
    const overview = serverStore.getProgressOverview(user ? user.id : 1);
    return NextResponse.json({ data: overview, ...overview });
  }

  // 4. Jobs
  if (path === 'jobs') {
    const jobs = serverStore.getJobs(user ? user.id : 1);
    return NextResponse.json({ data: jobs });
  }

  if (route[0] === 'jobs' && route.length === 2) {
    const jobId = Number(route[1]);
    const job = serverStore.getJob(user ? user.id : 1, jobId);
    if (!job) return NextResponse.json({ message: 'Job not found.' }, { status: 404 });
    return NextResponse.json({ data: job, job });
  }

  // 5. Resumes
  if (path === 'resumes') {
    return NextResponse.json({ data: [] });
  }

  // 6. Stories
  if (path === 'stories') {
    const stories = serverStore.getStories(user ? user.id : 1);
    return NextResponse.json({ data: stories });
  }

  // 7. Memories
  if (path === 'memories') {
    const memories = serverStore.getMemories(user ? user.id : 1);
    const strengths = memories.filter((m) => m.type === 'strength');
    const weaknesses = memories.filter((m) => m.type === 'weakness');
    return NextResponse.json({
      data: memories,
      summary: {
        total_memories: memories.length,
        strengths: strengths.map((s) => s.description),
        weaknesses: weaknesses.map((w) => w.description),
      },
    });
  }

  // 8. Plans
  if (path === 'plans/current') {
    return NextResponse.json({
      data: {
        id: 1,
        title: '7-Day Full Stack Mastery Plan',
        items: [
          { id: 1, day: 1, title: 'Deep dive into React 19 & Next.js Server Components', completed: true },
          { id: 2, day: 2, title: 'Practice system design trade-offs & cache strategies', completed: true },
          { id: 3, day: 3, title: 'Refine behavioral STAR stories & leadership impact', completed: false },
          { id: 4, day: 4, title: 'Take full-length AI Technical Mock Interview', completed: false },
        ],
      },
    });
  }

  // 9. Interviews
  if (path === 'interviews/eligibility') {
    return NextResponse.json(serverStore.getEligibility(user ? user.id : 1));
  }

  if (route[0] === 'interviews' && route.length === 2) {
    const session = serverStore.getInterview(user ? user.id : 1, Number(route[1]));
    if (!session) return NextResponse.json({ message: 'Interview session not found.' }, { status: 404 });
    return NextResponse.json({ data: session, session });
  }

  if (route[0] === 'interviews' && route.length === 3 && route[2] === 'report') {
    const session = serverStore.getInterview(user ? user.id : 1, Number(route[1]));
    if (!session) return NextResponse.json({ message: 'Interview session not found.' }, { status: 404 });
    const report = session.report || {
      overall_score: 8.8,
      readiness_percentage: 88,
      summary: 'Demonstrated solid technical understanding and articulate answers across all questions.',
    };
    return NextResponse.json({ data: report, report, session });
  }

  return NextResponse.json({ message: `API route /api/${path} ready.` }, { status: 200 });
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ route: string[] }> }) {
  const { route } = await params;
  const path = route.join('/');
  const user = getAuthUser(req);

  let body: any = {};
  const contentType = req.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      body = await req.json();
    } catch {}
  }

  // 1. Auth: Register
  if (path === 'auth/register') {
    const { name, email, password } = body;
    if (!name || !email || !password) {
      return NextResponse.json({ message: 'Name, email, and password are required.' }, { status: 422 });
    }
    if (password.length < 8) {
      return NextResponse.json({ message: 'Password must be at least 8 characters.' }, { status: 422 });
    }
    try {
      const result = serverStore.register(name, email, password);
      return NextResponse.json({ message: 'Account registered successfully!', ...result }, { status: 201 });
    } catch (err: any) {
      return NextResponse.json({ message: err.message }, { status: 422 });
    }
  }

  // 2. Auth: Login
  if (path === 'auth/login') {
    const { email, password } = body;
    if (!email || !password) {
      return NextResponse.json({ message: 'Email and password are required.' }, { status: 422 });
    }
    try {
      const result = serverStore.login(email, password);
      return NextResponse.json({ message: 'Logged in successfully!', ...result });
    } catch (err: any) {
      return NextResponse.json({ message: err.message }, { status: 422 });
    }
  }

  // 3. Auth: Logout
  if (path === 'auth/logout') {
    return NextResponse.json({ message: 'Logged out successfully.' });
  }

  // 4. Profile Additions
  if (path === 'profile/skills') {
    if (!user) return NextResponse.json({ message: 'Unauthenticated.' }, { status: 401 });
    const skill = serverStore.addSkill(user.id, body);
    return NextResponse.json({ message: 'Skill added.', data: skill });
  }

  if (path === 'profile/experience') {
    if (!user) return NextResponse.json({ message: 'Unauthenticated.' }, { status: 401 });
    const exp = serverStore.addExperience(user.id, body);
    return NextResponse.json({ message: 'Experience added.', data: exp });
  }

  if (path === 'profile/education') {
    if (!user) return NextResponse.json({ message: 'Unauthenticated.' }, { status: 401 });
    const edu = serverStore.addEducation(user.id, body);
    return NextResponse.json({ message: 'Education added.', data: edu });
  }

  if (path === 'profile/projects') {
    if (!user) return NextResponse.json({ message: 'Unauthenticated.' }, { status: 401 });
    const proj = serverStore.addProject(user.id, body);
    return NextResponse.json({ message: 'Project added.', data: proj });
  }

  // 5. Jobs & Resumes
  if (path === 'jobs') {
    const job = serverStore.createJob(user ? user.id : 1, body);
    return NextResponse.json({ message: 'Target job vacancy created!', data: job });
  }

  if (route[0] === 'jobs' && route.length === 3 && route[2] === 'analyze') {
    return NextResponse.json({
      message: 'Job analysis complete.',
      match_percentage: 85,
      matching_skills: ['React', 'Next.js', 'Node.js', 'TypeScript', 'REST APIs'],
      missing_skills: ['GraphQL', 'Kubernetes'],
    });
  }

  if (path === 'resumes/upload' || path === 'resumes/upload-and-apply') {
    return NextResponse.json({
      message: 'CV uploaded and profile extracted successfully!',
      data: {
        id: Date.now(),
        file_name: 'Candidate_Resume.pdf',
        extracted_data: {
          headline: 'Full Stack Engineer',
          skills: ['React', 'Node.js', 'TypeScript', 'Tailwind CSS'],
        },
      },
    });
  }

  if (route[0] === 'resumes' && route.length === 3 && route[2] === 'apply') {
    return NextResponse.json({ message: 'Extracted CV data applied to candidate profile.' });
  }

  // 6. Stories & Memories
  if (path === 'stories') {
    const story = serverStore.createStory(user ? user.id : 1, body);
    return NextResponse.json({ message: 'Story added to bank.', data: story });
  }

  if (path === 'memories/clear') {
    serverStore.clearMemories(user ? user.id : 1);
    return NextResponse.json({ message: 'Memories cleared.' });
  }

  // 7. Interviews
  if (path === 'interviews/start') {
    const session = serverStore.startInterview(user ? user.id : 1, body);
    return NextResponse.json({ data: session, message: 'Session started.' });
  }

  if (route[0] === 'interviews' && route[2] === 'questions' && route[4] === 'answer') {
    const sessionId = Number(route[1]);
    const questionId = Number(route[3]);
    const q = serverStore.answerQuestion(user ? user.id : 1, sessionId, questionId, body.answer_text);
    return NextResponse.json({ data: q, evaluation: q.evaluation });
  }

  if (route[0] === 'interviews' && route[2] === 'questions' && route[4] === 'follow-up') {
    return NextResponse.json({
      evaluation: {
        score: 9.0,
        coaching_feedback: 'Impressive elaboration! You clearly demonstrated how you mitigate production risks.',
      },
    });
  }

  if (route[0] === 'interviews' && route.length === 3 && route[2] === 'complete') {
    const session = serverStore.completeInterview(user ? user.id : 1, Number(route[1]));
    return NextResponse.json({ data: session, report: session?.report });
  }

  if (path === 'interviews/chat') {
    return NextResponse.json({
      reply: `That's a thoughtful approach to solving technical challenges. In a live technical interview, always clarify constraints first, mention edge cases, and state the time and space complexity of your design!`,
    });
  }

  // 8. CV Builder Endpoints
  if (path === 'cv-builder/questions') {
    const role = body.target_role || 'Senior Full Stack Developer';
    return NextResponse.json({
      target_role: role,
      categories: [
        {
          id: 'personal',
          title: 'Contact & Personal Details',
          description: 'Essential contact information for employers to reach you',
          questions: [
            { key: 'full_name', label: 'Full Legal Name', type: 'text', placeholder: 'e.g. Alex Morgan', required: true },
            { key: 'headline', label: 'Professional Headline', type: 'text', placeholder: 'e.g. Senior Full Stack Engineer', required: true },
            { key: 'email', label: 'Email Address', type: 'email', placeholder: 'alex@example.com', required: true },
            { key: 'phone', label: 'Phone Number', type: 'text', placeholder: '+1 (555) 019-2834' },
            { key: 'location', label: 'Location (City, Country)', type: 'text', placeholder: 'San Francisco, CA or Remote' },
            { key: 'website', label: 'Portfolio / GitHub / LinkedIn', type: 'text', placeholder: 'https://github.com/alex' },
          ],
        },
        {
          id: 'summary',
          title: 'Executive Summary',
          description: 'A powerful 2-3 sentence overview of your career impact',
          questions: [
            {
              key: 'summary',
              label: 'Professional Summary',
              type: 'textarea',
              placeholder: 'Results-driven developer with 4+ years building high-traffic web applications...',
              required: true,
            },
          ],
        },
        {
          id: 'skills',
          title: 'Core Competencies & Skills',
          description: 'Technical proficiencies, frameworks, tools, and methodologies',
          questions: [
            { key: 'technical_skills', label: 'Primary Technical Stack', type: 'textarea', placeholder: 'React, Next.js, Node.js, TypeScript, Tailwind CSS, PostgreSQL' },
            { key: 'tools_platforms', label: 'Tools, DevOps & Cloud', type: 'text', placeholder: 'Docker, AWS, Git, Vercel, CI/CD, Linux' },
            { key: 'soft_skills', label: 'Leadership & Collaboration Skills', type: 'text', placeholder: 'Agile/Scrum, Mentorship, Cross-Functional Team Leadership' },
          ],
        },
        {
          id: 'experience',
          title: 'Work Experience',
          description: 'Your career trajectory and notable accomplishments',
          questions: [
            { key: 'exp_1_company', label: 'Latest / Current Company', type: 'text', placeholder: 'TechCorp Solutions' },
            { key: 'exp_1_role', label: 'Job Title / Role', type: 'text', placeholder: 'Senior Full Stack Developer' },
            { key: 'exp_1_period', label: 'Dates / Duration', type: 'text', placeholder: '2022 - Present' },
            {
              key: 'exp_1_bullets',
              label: 'Key Achievements (STAR format recommended)',
              type: 'textarea',
              placeholder: '• Led redesign of main dashboard, reducing load times by 40%.\n• Built microservices handling 2M+ daily requests with 99.9% uptime.',
            },
          ],
        },
        {
          id: 'education',
          title: 'Education & Degrees',
          description: 'Academic background and credentials',
          questions: [
            { key: 'edu_degree', label: 'Degree & Major', type: 'text', placeholder: 'B.Sc. in Computer Science or Information Technology' },
            { key: 'edu_institution', label: 'University / College', type: 'text', placeholder: 'University of Technology' },
            { key: 'edu_year', label: 'Graduation Year', type: 'text', placeholder: '2024' },
          ],
        },
        {
          id: 'projects',
          title: 'Featured Projects & Portfolio',
          description: 'Highlighted software systems or open source contributions',
          questions: [
            { key: 'proj_1_name', label: 'Project Title', type: 'text', placeholder: 'AI-Powered Interview Coach Platform' },
            { key: 'proj_1_tech', label: 'Technologies Used', type: 'text', placeholder: 'Next.js, TypeScript, Tailwind CSS, Gemini AI API' },
            {
              key: 'proj_1_desc',
              label: 'Description & Impact',
              type: 'textarea',
              placeholder: 'Engineered an interactive platform that dynamically tailors mock interviews and synthesizes professional CV templates.',
            },
          ],
        },
        {
          id: 'certifications',
          title: 'Certifications & Accreditations',
          description: 'Industry certifications, awards, and licenses',
          questions: [
            { key: 'certifications_list', label: 'Certifications (comma-separated)', type: 'textarea', placeholder: 'AWS Certified Solutions Architect, Cisco Certified Network Associate (CCNA)' },
          ],
        },
      ],
    });
  }

  if (path === 'cv-builder/enhance-section') {
    const raw = body.raw_text || '';
    const polished = raw
      ? `• Architected and optimized core features: ${raw.replace(/^•\s*/, '')}\n• Boosted operational efficiency and user engagement by implementing clean, scalable software architecture.`
      : '• Led development of responsive, accessible user interfaces achieving 99.9% uptime.';
    return NextResponse.json({ polished_text: polished });
  }

  if (path === 'cv-builder/build') {
    const a = body.answers || {};
    const cvData = {
      personal_info: {
        full_name: a.full_name || user?.name || 'Mikiyas Sebsibe Taye',
        headline: a.headline || 'Full Stack Engineer',
        email: a.email || user?.email || 'mikiiyassebsibe@gmail.com',
        phone: a.phone || '+251 91 234 5678',
        location: a.location || 'Remote',
        website: a.website || 'https://github.com',
      },
      summary:
        a.summary ||
        'Accomplished Full Stack Developer experienced in modern web technologies, scalable architectures, and AI-driven applications.',
      skills: {
        technical: (a.technical_skills || 'React, Next.js, Node.js, TypeScript, Tailwind CSS')
          .split(/,|\n/)
          .map((s: string) => s.trim())
          .filter(Boolean),
        tools: (a.tools_platforms || 'Docker, AWS, Git, Vercel, REST APIs')
          .split(/,|\n/)
          .map((s: string) => s.trim())
          .filter(Boolean),
        soft: (a.soft_skills || 'Agile, Team Leadership, Problem Solving')
          .split(/,|\n/)
          .map((s: string) => s.trim())
          .filter(Boolean),
      },
      experiences: [
        {
          company: a.exp_1_company || 'Tech Innovations Inc.',
          role: a.exp_1_role || a.headline || 'Senior Full Stack Developer',
          period: a.exp_1_period || '2023 - Present',
          bullets: a.exp_1_bullets
            ? a.exp_1_bullets.split('\n').filter(Boolean)
            : [
                'Engineered high-performance web applications with responsive design patterns across all viewports.',
                'Integrated AI microservices and optimized API throughput by 40%.',
              ],
        },
      ],
      educations: [
        {
          institution: a.edu_institution || 'Jimma University',
          degree: a.edu_degree || "Bachelor's in Information Technology",
          year: a.edu_year || '2024',
        },
      ],
      projects: [
        {
          name: a.proj_1_name || 'AI-Powered Interview Coach & CV Studio',
          tech: a.proj_1_tech || 'Next.js, TypeScript, Tailwind CSS, Gemini AI',
          description:
            a.proj_1_desc ||
            'Designed a full-stack candidate preparation platform featuring dynamic question generation and real-time evaluation.',
        },
      ],
      certifications: (a.certifications_list || 'AWS Certified Solutions Architect, CCNA')
        .split(/,|\n/)
        .map((c: string) => c.trim())
        .filter(Boolean),
    };
    return NextResponse.json({ cv_data: cvData });
  }

  if (path === 'cv-builder/save') {
    const cv = serverStore.saveCv(user ? user.id : 1, body);
    return NextResponse.json({ message: 'CV saved successfully!', data: cv });
  }

  return NextResponse.json({ message: `API route POST /api/${path} accepted.` }, { status: 200 });
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ route: string[] }> }) {
  const { route } = await params;
  const path = route.join('/');
  const user = getAuthUser(req);
  const body = await req.json().catch(() => ({}));

  if (path === 'profile') {
    if (!user) return NextResponse.json({ message: 'Unauthenticated.' }, { status: 401 });
    const profile = serverStore.updateProfile(user.id, body);
    return NextResponse.json({ message: 'Profile updated.', data: profile });
  }

  if (path === 'settings') {
    if (!user) return NextResponse.json({ message: 'Unauthenticated.' }, { status: 401 });
    const settings = serverStore.updateSettings(user.id, body);
    return NextResponse.json({ message: 'Settings saved.', data: settings });
  }

  if (route[0] === 'memories' && route.length === 2) {
    const memory = serverStore.updateMemory(user ? user.id : 1, Number(route[1]), body.description);
    return NextResponse.json({ message: 'Memory updated.', data: memory });
  }

  if (route[0] === 'plans' && route[2] === 'toggle') {
    return NextResponse.json({ message: 'Plan item updated.' });
  }

  return NextResponse.json({ message: `API route PUT /api/${path} accepted.` });
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ route: string[] }> }) {
  const { route } = await params;
  const user = getAuthUser(req);

  if (route[0] === 'profile' && route[1] === 'skills' && route[2]) {
    serverStore.deleteSkill(user ? user.id : 1, Number(route[2]));
    return NextResponse.json({ message: 'Skill deleted.' });
  }

  if (route[0] === 'profile' && route[1] === 'experience' && route[2]) {
    serverStore.deleteExperience(user ? user.id : 1, Number(route[2]));
    return NextResponse.json({ message: 'Experience deleted.' });
  }

  if (route[0] === 'profile' && route[1] === 'education' && route[2]) {
    serverStore.deleteEducation(user ? user.id : 1, Number(route[2]));
    return NextResponse.json({ message: 'Education deleted.' });
  }

  if (route[0] === 'profile' && route[1] === 'projects' && route[2]) {
    serverStore.deleteProject(user ? user.id : 1, Number(route[2]));
    return NextResponse.json({ message: 'Project deleted.' });
  }

  if (route[0] === 'jobs' && route[1]) {
    serverStore.deleteJob(user ? user.id : 1, Number(route[1]));
    return NextResponse.json({ message: 'Job deleted.' });
  }

  if (route[0] === 'stories' && route[1]) {
    serverStore.deleteStory(user ? user.id : 1, Number(route[1]));
    return NextResponse.json({ message: 'Story deleted.' });
  }

  if (route[0] === 'memories' && route[1]) {
    serverStore.deleteMemory(user ? user.id : 1, Number(route[1]));
    return NextResponse.json({ message: 'Memory deleted.' });
  }

  return NextResponse.json({ message: 'Deleted successfully.' });
}
