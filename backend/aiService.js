const path = require('path');
const dotenv = require('dotenv');
dotenv.config({ path: path.join(__dirname, '.env') });

const API_KEY = process.env.GEMINI_API_KEY || '';
const MODELS = (process.env.GEMINI_MODELS || 'gemini-3.1-flash-lite,gemini-3.5-flash-lite,gemini-flash-lite-latest,gemini-3.6-flash,gemini-3.8-flash')
  .split(',')
  .map(m => m.trim())
  .filter(Boolean);

async function callGemini(prompt, isJson = true) {
  let lastError = null;

  for (const model of MODELS) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${API_KEY}`;
      const payload = {
        contents: [{ parts: [{ text: prompt }] }],
      };
      if (isJson) {
        payload.generationConfig = { responseMimeType: 'application/json' };
      }

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000); // 15s timeout

      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        const msg = errBody.error?.message || `HTTP ${res.status}`;
        console.warn(`[AI Service] Model ${model} returned ${res.status}: ${msg}`);
        lastError = new Error(`Model ${model}: ${msg}`);
        continue;
      }

      const data = await res.json();
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) {
        throw new Error(`Empty response from model ${model}`);
      }

      if (isJson) {
        // Strip markdown code block wrapper if present
        const cleaned = text.replace(/```json/gi, '').replace(/```/g, '').trim();
        return JSON.parse(cleaned);
      }

      return text.trim();
    } catch (err) {
      console.warn(`[AI Service] Model ${model} failed: ${err.message}`);
      lastError = err;
    }
  }

  throw lastError || new Error('All AI models failed to generate content');
}

/**
 * Dynamically parses a candidate's CV without hardcoded fields.
 */
async function extractResume(text) {
  const prompt = `You are an expert AI Resume and CV parser. Analyze the following candidate CV text and extract all details into a clean, comprehensive JSON object.
Extract ONLY skills, experiences, educations, projects, and certifications that are explicitly written in the Resume Document Text below. Do NOT invent or add skills that are not mentioned in the text.
Return ONLY valid JSON matching this schema:
{
  "full_name": "Full candidate name",
  "professional_headline": "Professional headline or current job title",
  "professional_summary": "Professional summary or career overview",
  "location": "City, Country or Location",
  "phone": "Phone number or null",
  "email": "Email address or null",
  "target_roles": ["Role 1", "Role 2"],
  "languages": ["English"],
  "skills": [
    {
      "name": "Skill Name",
      "category": "technical",
      "proficiency_level": "intermediate",
      "years_of_experience": 2
    }
  ],
  "experiences": [
    {
      "company": "Company Name",
      "title": "Job Title",
      "location": "Location",
      "type": "full-time",
      "start_date": "YYYY-MM",
      "end_date": "YYYY-MM or null if present",
      "is_current": false,
      "description": "Responsibilities and impact",
      "technologies": ["Tech 1", "Tech 2"]
    }
  ],
  "educations": [
    {
      "institution": "University or School Name",
      "degree": "Degree and major",
      "field_of_study": "Field of Study",
      "start_date": "YYYY-MM",
      "end_date": "YYYY-MM",
      "is_current": false,
      "description": "Academic achievements, GPA, honors"
    }
  ],
  "projects": [
    {
      "title": "Project Name",
      "description": "Project overview",
      "role": "Role",
      "technologies": ["Tech 1"],
      "key_achievements": ["Achievement 1"]
    }
  ],
  "certifications": [
    {
      "name": "Certification Name",
      "issuing_organization": "Issuer",
      "issue_date": "YYYY-MM-DD or approx"
    }
  ]
}

Resume Document Text:
${text}`;

  return await callGemini(prompt, true);
}

/**
 * Analyzes a Job Vacancy and extracts requirements & skills.
 */
async function analyzeJobVacancy(rawDescription) {
  const prompt = `You are an expert HR and Talent Acquisition AI. Analyze this job vacancy description and extract structured requirements into JSON.
Return ONLY valid JSON matching this schema:
{
  "job_title": "Extracted or inferred job title",
  "company": "Company name or Enterprise",
  "location": "Location or Remote",
  "experience_level": "Entry-Level | Mid-Level | Senior | Lead",
  "education_requirements": "Education required",
  "required_skills": ["Skill 1", "Skill 2"],
  "preferred_skills": ["Skill 3"],
  "responsibilities": ["Responsibility 1"],
  "technical_requirements": ["Tech requirement 1"],
  "soft_skills": ["Communication", "Problem Solving"],
  "key_topics": ["Topic 1"]
}

Job Description:
${rawDescription}`;

  return await callGemini(prompt, true);
}

/**
 * Calculates Skill Gap between Candidate and Target Job.
 */
function calculateSkillGap(candidateSkills = [], requiredSkills = []) {
  const normCandidate = candidateSkills.map(s => (typeof s === 'string' ? s : s.name || '').toLowerCase().trim());
  const matching = [];
  const missing = [];

  for (const req of requiredSkills) {
    const rLower = req.toLowerCase().trim();
    const isMatch = normCandidate.some(c => c.includes(rLower) || rLower.includes(c));
    if (isMatch) {
      matching.push(req);
    } else {
      missing.push(req);
    }
  }

  const total = requiredSkills.length || 1;
  const matchPercentage = Math.min(100, Math.round((matching.length / total) * 100));

  return {
    match_percentage: matchPercentage,
    matching_skills: matching,
    missing_skills: missing,
    required_skills_count: requiredSkills.length,
  };
}

/**
 * Generates tailored interview questions based on Candidate Profile and Target Job.
 */
async function generateInterviewQuestions({
  jobTitle,
  company,
  jobDescription,
  jobRequirements,
  category,
  difficulty,
  skills = [],
  candidateProfile = {},
  previousQuestions = [],
  count = 10,
}) {
  const prompt = `You are a Senior Principal Interviewer at a top tier company.
Generate ${count} high-quality, practical, non-repeating interview questions tailored specifically to this candidate and target job role.

Target Job Vacancy Context:
- Target Role / Title: ${jobTitle}
${company ? `- Company: ${company}` : ''}
${jobDescription ? `- Job Description & Scope: ${jobDescription.slice(0, 800)}` : ''}
${jobRequirements?.required_skills?.length ? `- Required Skills: ${jobRequirements.required_skills.join(', ')}` : ''}
${jobRequirements?.key_topics?.length ? `- Key Assessment Topics: ${jobRequirements.key_topics.join(', ')}` : ''}

Candidate Profile Context:
- Candidate Headline: ${candidateProfile.professional_headline || 'Software Professional'}
- Candidate Summary: ${candidateProfile.professional_summary ? candidateProfile.professional_summary.slice(0, 400) : 'N/A'}
- Candidate Skills: ${skills.join(', ') || 'General Development'}
- Interview Category: ${category}
- Difficulty Level: ${difficulty}

${previousQuestions.length > 0 ? `Do NOT repeat these previous questions:\n- ${previousQuestions.slice(-15).join('\n- ')}` : ''}

Return ONLY valid JSON array with ${count} objects matching this schema:
[
  {
    "question_text": "The exact interview question text tailored to the target job and candidate",
    "category": "${category}",
    "difficulty": "${difficulty}",
    "context_note": "Why this question is asked and what competencies it assesses for this role",
    "ideal_answer_points": [
      "Key point 1 expected in a stellar answer",
      "Key point 2 using STAR methodology or technical depth"
    ]
  }
]`;

  return await callGemini(prompt, true);
}

/**
 * Evaluates Candidate Answer using STAR methodology.
 */
async function evaluateAnswer({ questionText, answerText, category = 'Technical', difficulty = 'intermediate' }) {
  const prompt = `You are an executive interview coach. Evaluate this candidate's interview answer using the STAR (Situation, Task, Action, Result) framework and technical standards.

Question: ${questionText}
Candidate Answer: ${answerText}
Category: ${category}
Difficulty: ${difficulty}

Return ONLY valid JSON matching this schema:
{
  "overall_score": 85,
  "technical_accuracy": 88,
  "clarity_structure": 82,
  "relevance": 90,
  "conciseness": 80,
  "star_format_score": 85,
  "strengths": [
    "Specific strength with examples"
  ],
  "weaknesses": [
    "Area for improvement"
  ],
  "coaching_feedback": "Constructive, actionable advice to make this answer top-tier",
  "recommended_practice": [
    "Suggested topic or exercise to practice"
  ],
  "memory_candidates": [
    {
      "topic": "Domain topic",
      "description": "Specific observation about candidate competence or style",
      "sentiment": "strength"
    }
  ]
}`;

  return await callGemini(prompt, true);
}

/**
 * Generates an adaptive Follow-Up question if needed.
 */
async function generateFollowUp({ questionText, answerText }) {
  const prompt = `Evaluate if this candidate answer needs a follow-up probe (e.g. to test depth, ask for metrics, or clarify an architectural decision).
Question: ${questionText}
Answer: ${answerText}

Return ONLY valid JSON:
{
  "is_needed": true,
  "follow_up_question": "Follow-up question to probe deeper"
}`;

  return await callGemini(prompt, true);
}

/**
 * Generates a Multi-day Interview Preparation Plan.
 */
async function generatePlan({ jobTitle, skills = [], missingSkills = [] }) {
  const prompt = `Create a structured 7-day interview preparation plan for a candidate preparing for the role of ${jobTitle}.
Known Skills: ${skills.join(', ')}
Skills to Strengthen: ${missingSkills.join(', ')}

Return ONLY valid JSON:
{
  "title": "7-Day Interview Readiness Plan for ${jobTitle}",
  "overall_summary": "Comprehensive 7-day preparation roadmap tailored to candidate profile",
  "items": [
    {
      "day_number": 1,
      "title": "Core Fundamentals & Architectural Patterns",
      "focus_area": "Technical Core",
      "description": "Review core concepts and common design questions",
      "recommended_tasks": ["Task 1", "Task 2"],
      "target_skills": ["Skill 1"]
    }
  ]
}`;

  return await callGemini(prompt, true);
}

/**
 * Conversational AI Assistant.
 */
async function chatWithAI({ message, history = [], userProfile = {} }) {
  const prompt = `You are Antigravity AI, a world-class AI Interview Preparation Coach and Mentor.
Candidate: ${userProfile.full_name || 'Candidate'} (${userProfile.professional_headline || 'Professional'})
Candidate Skills: ${(userProfile.skills || []).map(s => s.name).join(', ')}

Recent Conversation History:
${history.map(h => `${h.role}: ${h.text}`).join('\n')}

Candidate Message: ${message}

Provide an insightful, encouraging, and clear coaching response:`;

  return await callGemini(prompt, false);
}

/**
 * Generates interactive questions to receive information from user to build a CV.
 */
/**
 * Returns structured CV questionnaire with the standard 6 sections and 15 questions.
 */
async function generateCvQuestions({ targetRole = 'Software Professional', userContext = {} }) {
  const standardCategories = [
    {
      id: "personal_info",
      number: 1,
      title: "1. Personal Information",
      description: "Essential contact information for employers to reach you",
      questions: [
        {
          key: "full_name",
          label: "1. What is your full name?",
          placeholder: "e.g. Mikiyas Sebsibe Taye",
          type: "text",
          required: true,
          tip: "Use your full professional legal name as you want it displayed on top of your CV."
        },
        {
          key: "location",
          label: "2. Where are you currently located? (City and Country)",
          placeholder: "e.g. Addis Ababa, Ethiopia or New York, USA (or Remote)",
          type: "text",
          required: true,
          tip: "Location helps employers evaluate timezone compatibility, local opportunities, or relocation readiness."
        },
        {
          key: "contact_details",
          label: "3. What are your contact details? (Phone number, professional email, LinkedIn, GitHub, portfolio, or other relevant links)",
          placeholder: "Phone: +251 91 234 5678\nEmail: mikiyassebsibe@gmail.com\nLinkedIn: linkedin.com/in/username\nGitHub: github.com/username\nPortfolio: https://portfolio.dev",
          type: "textarea",
          required: true,
          tip: "Provide a working phone number, professional email address, and URLs to your portfolio or LinkedIn profile."
        }
      ]
    },
    {
      id: "professional_profile",
      number: 2,
      title: "2. Professional Profile",
      description: "Your current professional status, targeted role, and executive overview",
      questions: [
        {
          key: "professional_status",
          label: "4. What is your current professional status? (Student, fresh graduate, experienced professional, career changer, etc.)",
          placeholder: "e.g. Fresh graduate in Information Technology / Experienced Full Stack Developer (4+ years)",
          type: "text",
          required: true,
          tip: "Specify your current career status so the AI can optimize your positioning and tone."
        },
        {
          key: "target_role_field",
          label: "5. What job position or career field are you targeting? (e.g., IT Officer, Software Developer, Account Manager, Cybersecurity Engineer)",
          placeholder: "e.g. IT Officer, Software Developer, Cybersecurity Engineer, Full Stack Engineer",
          type: "text",
          required: true,
          tip: "This target role is the central anchor for keywords, skills emphasis, and ATS search ranking."
        },
        {
          key: "professional_description",
          label: "6. How would you describe yourself professionally? What are your strongest qualities, interests, and career goals?",
          placeholder: "e.g. Driven and detail-oriented technologist passionate about robust web systems, database design, and intuitive user experiences. Known for collaborative problem solving, rapid skill acquisition, and high accountability. Long-term goal is to lead impactful engineering projects and architect enterprise-scale solutions.",
          type: "textarea",
          required: true,
          tip: "Highlight your key professional superpowers, technical passions, and long-term ambition. AI will craft a high-impact executive summary."
        }
      ]
    },
    {
      id: "education",
      number: 3,
      title: "3. Education",
      description: "Degrees, academic achievements, universities, and honors",
      questions: [
        {
          key: "education_background",
          label: "7. What is your educational background? Include:\n- Institution name\n- Degree or qualification\n- Field of study\n- Graduation year\n- CGPA or academic achievements (if applicable)",
          placeholder: "Institution: Jimma University\nDegree: Bachelor of Science (B.Sc.)\nField of Study: Information Technology\nGraduation Year: 2024\nCGPA / Achievements: 3.78/4.00, Dean's List for Academic Excellence",
          type: "textarea",
          required: true,
          tip: "Include your college or university credentials, graduation dates, and GPA or class standing."
        },
        {
          key: "academic_awards",
          label: "8. Have you received any academic awards, scholarships, certificates, or other recognitions?",
          placeholder: "e.g. University Merit Scholarship (2022-2024), 1st Place at National University Hackathon 2023, Certificate of Academic Distinction",
          type: "textarea",
          required: false,
          tip: "Academic honors, Dean's list, scholarships, or academic competitions add strong credibility."
        }
      ]
    },
    {
      id: "work_experience",
      number: 4,
      title: "4. Work Experience",
      description: "Employment history, internships, volunteer roles, and notable projects",
      questions: [
        {
          key: "work_experience",
          label: "9. Do you have any work experience, internships, or volunteer experience? For each, provide:\n- Organization name\n- Job title\n- Employment period\n- Main responsibilities\n- Key achievements",
          placeholder: "Organization: Tech Solutions PLC\nJob Title: Junior Software Developer Intern\nPeriod: June 2023 - October 2023\nMain Responsibilities: Engineered frontend modules in React and built Node.js REST API endpoints for user authentication.\nKey Achievements: Automated weekly reporting saving 5 hours of manual work; boosted UI responsiveness by 30%.",
          type: "textarea",
          required: false,
          tip: "Even internships or volunteer roles count! The AI will transform your points into STAR-format achievements."
        },
        {
          key: "practical_projects",
          label: "10. Have you completed any practical assignments, freelance work, or personal projects relevant to your target position? Describe your role, tools used, and results.",
          placeholder: "Project 1: Construction Company Management System\nRole: Lead Developer\nTools Used: React, Node.js, Express, MongoDB, Tailwind CSS\nResults: Built full inventory and billing module; deployed live with 15 active users.\n\nProject 2: AI-Powered Interview Coach & CV Studio\nRole: Full Stack Architect\nTools Used: Next.js, TypeScript, Gemini AI API\nResults: Enabled real-time mock interviews and automated CV generation.",
          type: "textarea",
          required: false,
          tip: "Highlight capstone projects, client freelance work, or GitHub repositories demonstrating your target skills."
        }
      ]
    },
    {
      id: "skills_qualifications",
      number: 5,
      title: "5. Skills and Qualifications",
      description: "Technical competencies, soft skills, and languages",
      questions: [
        {
          key: "technical_skills",
          label: "11. What are your technical or professional skills? (e.g., programming, networking, graphic design, project management, customer service)",
          placeholder: "e.g. JavaScript, TypeScript, React, Next.js, Node.js, Express, Python, SQL, PostgreSQL, MongoDB, Git, Docker, REST APIs, Linux, Computer Networking, IT Support",
          type: "textarea",
          required: true,
          tip: "List hard skills, tools, and platforms separated by commas."
        },
        {
          key: "soft_skills",
          label: "12. What soft skills do you possess? (e.g., communication, teamwork, leadership, problem-solving, adaptability)",
          placeholder: "e.g. Complex Problem Solving, Effective Communication, Teamwork & Collaboration, Adaptability, Time Management, Agile/Scrum",
          type: "textarea",
          required: false,
          tip: "Highlight interpersonal strengths, work ethic, and leadership abilities."
        },
        {
          key: "languages",
          label: "13. What languages do you speak, and what is your proficiency level in each? (Native, fluent, intermediate, basic)",
          placeholder: "e.g. English (Fluent / Professional), Amharic (Native), French (Intermediate)",
          type: "text",
          required: false,
          tip: "State languages and proficiency levels."
        }
      ]
    },
    {
      id: "additional_info",
      number: 6,
      title: "6. Additional Information",
      description: "Certifications, courses, leadership, volunteering, and extra credentials",
      questions: [
        {
          key: "certifications_training",
          label: "14. Have you completed any professional training, online courses, workshops, or certifications? Include the course/provider and completion year.",
          placeholder: "e.g. AWS Certified Solutions Architect (Amazon, 2024), Meta Front-End Developer Certificate (Coursera, 2023), Cisco CCNA Network Fundamentals (2023)",
          type: "textarea",
          required: false,
          tip: "Add verified certifications from Coursera, Udemy, AWS, Google, Cisco, Microsoft, or universities."
        },
        {
          key: "additional_activities",
          label: "15. What additional information would strengthen your CV? (e.g., leadership positions, volunteering, professional memberships, publications, achievements, or relevant extracurricular activities)",
          placeholder: "e.g. President of University Computer Science Student Association (2023-2024), Volunteer Coding Mentor for high school students, Member of IEEE Computer Society.",
          type: "textarea",
          required: false,
          tip: "Leadership, volunteerism, and community involvement demonstrate initiative and character."
        }
      ]
    }
  ];

  try {
    const prompt = `You are a certified professional resume writer and career coach.
The candidate is preparing a CV for target role: "${targetRole}".
Review the following standard 6 sections and 15 questions, and customize any helpful placeholders or tips specifically for "${targetRole}":
${JSON.stringify(standardCategories, null, 2)}

Return ONLY valid JSON matching this exact structure:
{
  "categories": [ ... ]
}`;

    const res = await callGemini(prompt, true);
    if (res && Array.isArray(res.categories) && res.categories.length === 6) {
      return res;
    }
  } catch (err) {
    console.warn('[AI Service] Gemini question customization failed, using standard questionnaire:', err.message);
  }

  return { categories: standardCategories };
}

/**
 * Polishes rough text/bullet points using action verbs and STAR metrics.
 */
function buildSanitizedUserProfileContext(userProfile = {}) {
  if (!userProfile || typeof userProfile !== 'object') return {};
  const p = userProfile.profile || {};
  return {
    full_name: p.full_name || userProfile.name || null,
    email: userProfile.email || null,
    phone: p.phone || null,
    location: p.location || null,
    professional_headline:
      p.professional_headline && p.professional_headline.toLowerCase() !== 'candidate'
        ? p.professional_headline
        : null,
    professional_summary: p.professional_summary || null,
    career_goal: p.career_goal || null,
    target_roles: Array.isArray(p.target_roles) ? p.target_roles : [],
    languages: Array.isArray(p.languages) ? p.languages : [],
    skills: (userProfile.skills || []).map(s => ({
      name: s.name,
      category: s.category,
      proficiency_level: s.proficiency_level,
      years_of_experience: s.years_of_experience,
    })),
    experiences: (userProfile.experiences || []).map(e => ({
      company: e.company,
      title: e.title,
      location: e.location,
      start_date: e.start_date,
      end_date: e.end_date,
      is_current: Boolean(e.is_current),
      description: e.description,
      technologies: Array.isArray(e.technologies) ? e.technologies : [],
    })),
    educations: (userProfile.educations || []).map(ed => ({
      institution: ed.institution,
      degree: ed.degree,
      field_of_study: ed.field_of_study,
      start_date: ed.start_date,
      end_date: ed.end_date,
      is_current: Boolean(ed.is_current),
      description: ed.description,
    })),
    projects: (userProfile.projects || []).map(pr => ({
      title: pr.title,
      role: pr.role,
      description: pr.description,
      technologies: Array.isArray(pr.technologies) ? pr.technologies : [],
      key_achievements: Array.isArray(pr.key_achievements) ? pr.key_achievements : [],
      url: pr.url || null,
    })),
    certifications: (userProfile.certifications || []).map(c => ({
      name: c.name,
      issuing_organization: c.issuing_organization,
      issue_date: c.issue_date,
    })),
  };
}

async function enhanceCvSection({ sectionType, rawInput, targetRole = 'Software Professional', userProfile = {} }) {
  const profileContext = buildSanitizedUserProfileContext(userProfile);
  const prompt = `You are an executive resume editor. Polish the wording and grammar of the following ${sectionType} content for a candidate targeting "${targetRole}".
STRICT GROUNDING RULES:
- Use ONLY facts, skills, companies, dates, metrics, and achievements that exist in the Raw Input or the Candidate Profile below.
- DO NOT invent new facts, numbers, percentages, tools, companies, or achievements that are not present in the input or Candidate Profile.

Candidate Profile:
${JSON.stringify(profileContext, null, 2)}

Raw Input:
${rawInput}

Return ONLY valid JSON:
{
  "enhanced_text": "Polished text or bullet points using only provided facts",
  "key_improvements": ["Improvement 1", "Improvement 2"]
}`;

  return await callGemini(prompt, true);
}

/**
 * Heuristic fallback synthesizer when offline or Gemini API is unreachable.
 * Strictly uses ONLY data from answers and userProfile — never invents outside facts.
 */
function heuristicSynthesizeCv(answers, targetRole = '', userProfile = {}) {
  const a = answers || {};
  const ctx = buildSanitizedUserProfileContext(userProfile);
  const contactText = a.contact_details || '';

  // Extract email, phone, and links using regex from contact_details or userProfile
  const emailMatch = contactText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const email = emailMatch ? emailMatch[0] : (a.email || ctx.email || '');

  const phoneMatch = contactText.match(/(?:\+?\d{1,4}[ -]?)?(?:\(?\d{2,4}\)?[ -]?)?\d{3,4}[ -]?\d{3,4}/);
  const phone = phoneMatch ? phoneMatch[0] : (a.phone || ctx.phone || '');

  const linkedinMatch = contactText.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[^\s\n,]+/i);
  const linkedin = linkedinMatch ? linkedinMatch[0] : null;

  const githubMatch = contactText.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/[^\s\n,]+/i);
  const github = githubMatch ? githubMatch[0] : null;

  const portfolioMatch = contactText.match(/(?:https?:\/\/)[^\s\n,]+/i);
  const website = portfolioMatch ? portfolioMatch[0] : (linkedin || github || null);

  const effectiveRole = a.target_role_field || targetRole || ctx.target_roles?.[0] || ctx.professional_headline || '';
  const headline = a.headline || ctx.professional_headline || effectiveRole || '';

  // Summary (strictly from answers or userProfile)
  let summary = a.summary || a.professional_description || ctx.professional_summary || '';
  if (summary && a.professional_status && !summary.includes(a.professional_status)) {
    summary = `${a.professional_status}. ${summary}`;
  } else if (!summary && a.professional_status) {
    summary = a.professional_status;
  } else if (!summary && ctx.career_goal) {
    summary = ctx.career_goal;
  }

  // Skills (strictly from answers or userProfile)
  const profileTechSkills = (ctx.skills || []).filter(s => s.category !== 'soft').map(s => s.name);
  const profileSoftSkills = (ctx.skills || []).filter(s => s.category === 'soft').map(s => s.name);

  const technicalList = a.technical_skills && a.technical_skills.trim()
    ? a.technical_skills.split(/[,;\n]+/).map(s => s.trim()).filter(Boolean)
    : profileTechSkills;

  const softList = a.soft_skills && a.soft_skills.trim()
    ? a.soft_skills.split(/[,;\n]+/).map(s => s.trim()).filter(Boolean)
    : profileSoftSkills;

  const toolsList = technicalList.filter(s =>
    /git|docker|aws|linux|postman|jira|vscode|kubernetes|figma|mongodb|postgres/i.test(s)
  );

  // Experiences (strictly from answers or userProfile)
  const experiences = [];
  const rawExp = a.work_experience || a.experience_details || '';
  if (rawExp.trim()) {
    const expBlocks = rawExp.split(/\n\s*\n/).filter(b => b.trim());
    for (const block of expBlocks) {
      const lines = block.split('\n').map(l => l.trim()).filter(Boolean);
      let company = '';
      let title = effectiveRole;
      let start_date = '';
      let end_date = '';
      let desc = '';
      const highlights = [];

      for (const line of lines) {
        if (/^organization:|^company:/i.test(line)) {
          company = line.replace(/^organization:|^company:/i, '').trim();
        } else if (/^job title:|^title:|^role:/i.test(line)) {
          title = line.replace(/^job title:|^title:|^role:/i, '').trim();
        } else if (/^period:|^dates:|^employment period:/i.test(line)) {
          const dates = line.replace(/^period:|^dates:|^employment period:/i, '').trim();
          const parts = dates.split(/[-–—to]+/i);
          start_date = parts[0]?.trim() || '';
          end_date = parts[1]?.trim() || '';
        } else if (/^responsibilities:|^main responsibilities:/i.test(line)) {
          desc = line.replace(/^responsibilities:|^main responsibilities:/i, '').trim();
        } else if (/^achievements:|^key achievements:|^highlights:/i.test(line)) {
          const val = line.replace(/^achievements:|^key achievements:|^highlights:/i, '').trim();
          if (val) highlights.push(val);
        } else if (line.startsWith('•') || line.startsWith('-')) {
          highlights.push(line.replace(/^[•\-*]\s*/, '').trim());
        } else if (!desc) {
          desc = line;
        } else {
          highlights.push(line);
        }
      }

      if (company || title || desc) {
        experiences.push({
          company: company || 'Experience',
          title: title || effectiveRole || 'Role',
          location: a.location || ctx.location || '',
          start_date,
          end_date,
          is_current: /present/i.test(end_date),
          description: desc,
          highlights: highlights.slice(0, 6),
          technologies: [],
        });
      }
    }
  } else if (ctx.experiences && ctx.experiences.length > 0) {
    for (const e of ctx.experiences) {
      experiences.push({
        company: e.company,
        title: e.title,
        location: e.location || ctx.location || '',
        start_date: e.start_date || '',
        end_date: e.is_current ? 'Present' : (e.end_date || ''),
        is_current: Boolean(e.is_current),
        description: e.description || '',
        highlights: [],
        technologies: e.technologies || [],
      });
    }
  }

  // Educations (strictly from answers or userProfile)
  const educations = [];
  const rawEdu = a.education_background || a.education_details || '';
  const awardsText = a.academic_awards || '';
  if (rawEdu.trim()) {
    const eduBlocks = rawEdu.split(/\n\s*\n/).filter(b => b.trim());
    for (const block of eduBlocks) {
      const lines = block.split('\n').map(l => l.trim()).filter(Boolean);
      let institution = '';
      let degree = '';
      let field = '';
      let start_date = '';
      let end_date = '';
      let details = awardsText ? `Honors: ${awardsText}` : '';

      for (const line of lines) {
        if (/^institution:|^university:|^college:/i.test(line)) {
          institution = line.replace(/^institution:|^university:|^college:/i, '').trim();
        } else if (/^degree:|^qualification:/i.test(line)) {
          degree = line.replace(/^degree:|^qualification:/i, '').trim();
        } else if (/^field of study:|^field:/i.test(line)) {
          field = line.replace(/^field of study:|^field:/i, '').trim();
        } else if (/^graduation year:|^graduation:|^year:|^dates:/i.test(line)) {
          end_date = line.replace(/^graduation year:|^graduation:|^year:|^dates:/i, '').trim();
        } else if (/^cgpa:|^gpa:|^achievements:|^honors:/i.test(line)) {
          const detailStr = line.replace(/^cgpa:|^gpa:|^achievements:|^honors:/i, '').trim();
          details = details ? `${details} | ${detailStr}` : detailStr;
        }
      }

      if (institution || degree) {
        educations.push({
          institution: institution || 'Education',
          degree: field && !degree.includes(field) ? `${degree} in ${field}` : degree,
          location: a.location || ctx.location || '',
          start_date,
          end_date,
          details,
        });
      }
    }
  } else if (ctx.educations && ctx.educations.length > 0) {
    for (const ed of ctx.educations) {
      educations.push({
        institution: ed.institution,
        degree: ed.field_of_study ? `${ed.degree} in ${ed.field_of_study}` : ed.degree,
        location: ctx.location || '',
        start_date: ed.start_date || '',
        end_date: ed.is_current ? 'Present' : (ed.end_date || ''),
        details: [ed.description, awardsText].filter(Boolean).join(' | '),
      });
    }
  }

  // Projects (strictly from answers or userProfile)
  const projects = [];
  const rawProj = a.practical_projects || a.project_details || '';
  if (rawProj.trim()) {
    const projBlocks = rawProj.split(/\n\s*\n/).filter(b => b.trim());
    for (const block of projBlocks) {
      const lines = block.split('\n').map(l => l.trim()).filter(Boolean);
      let name = '';
      let role = '';
      let desc = '';
      let tools = [];
      const highlights = [];

      for (const line of lines) {
        if (/^project:|^project \d+:|^name:/i.test(line)) {
          name = line.replace(/^project:|^project \d+:|^name:/i, '').trim();
        } else if (/^role:/i.test(line)) {
          role = line.replace(/^role:/i, '').trim();
        } else if (/^tools:|^tools used:|^tech stack:/i.test(line)) {
          tools = line.replace(/^tools:|^tools used:|^tech stack:/i, '').split(/[,;]+/).map(t => t.trim()).filter(Boolean);
        } else if (/^results:|^impact:|^outcomes:/i.test(line)) {
          const val = line.replace(/^results:|^impact:|^outcomes:/i, '').trim();
          if (val) highlights.push(val);
        } else if (!desc) {
          desc = line;
        } else {
          highlights.push(line);
        }
      }

      if (name || desc) {
        projects.push({
          name: name || 'Project',
          role,
          description: desc,
          technologies: tools,
          highlights,
          url: null,
        });
      }
    }
  } else if (ctx.projects && ctx.projects.length > 0) {
    for (const pr of ctx.projects) {
      projects.push({
        name: pr.title,
        role: pr.role || '',
        description: pr.description || '',
        technologies: pr.technologies || [],
        highlights: pr.key_achievements || [],
        url: pr.url || null,
      });
    }
  }

  // Certifications & Training (strictly from answers or userProfile)
  const certifications = [];
  const rawCerts = a.certifications_training || a.certifications_list || '';
  if (rawCerts.trim()) {
    const certLines = rawCerts.split(/[\n,;]+/).map(c => c.trim()).filter(Boolean);
    for (const c of certLines) {
      const dateMatch = c.match(/\(([^)]+)\)/);
      const date = dateMatch ? dateMatch[1] : '';
      const cleanName = c.replace(/\([^)]+\)/, '').trim();
      certifications.push({
        name: cleanName || c,
        issuer: '',
        date,
      });
    }
  } else if (ctx.certifications && ctx.certifications.length > 0) {
    for (const c of ctx.certifications) {
      certifications.push({
        name: c.name,
        issuer: c.issuing_organization || '',
        date: c.issue_date || '',
      });
    }
  }

  // Languages (strictly from answers or userProfile)
  let languages = Array.isArray(ctx.languages) ? ctx.languages : [];
  if (a.languages && a.languages.trim()) {
    languages = a.languages.split(/[,;\n]+/).map(l => l.trim()).filter(Boolean);
  }

  return {
    personal_info: {
      full_name: a.full_name || ctx.full_name || '',
      headline,
      email,
      phone,
      location: a.location || ctx.location || '',
      website,
      linkedin,
      github,
    },
    summary,
    skills: {
      technical: technicalList,
      tools: toolsList,
      soft: softList,
    },
    experiences,
    educations,
    projects,
    certifications,
    languages,
  };
}

/**
 * Synthesizes collected CV questions & answers into a structured CV data object.
 * Strictly uses ONLY information present in the user's profile and submitted answers.
 */
async function synthesizeCv({ answers, targetRole = '', userProfile = {} }) {
  const profileContext = buildSanitizedUserProfileContext(userProfile);
  const prompt = `You are a strict, factual executive resume writer.
Your task is to organize and polish ONLY the information that exists in the Candidate Profile and User Submitted Answers below into a clean CV JSON object for the target role "${targetRole || profileContext.professional_headline || ''}".

CRITICAL STRICT GROUNDING RULES (MUST FOLLOW):
1. Use ONLY information that explicitly exists in the "Candidate Profile" or "User Submitted Answers" below.
2. DO NOT invent, fabricate, guess, or add ANY company names, job titles, universities, degrees, graduation years, GPAs, honors, projects, certifications, skills, languages, metrics/percentages, phone numbers, emails, locations, or URLs that are not explicitly present in the input.
3. If a field (e.g., phone, location, website, linkedin, github) is missing from both Candidate Profile and User Submitted Answers, set it to null or "".
4. If an array section (e.g., experiences, educations, projects, certifications, skills.technical, skills.tools, skills.soft, languages) has no data in either Candidate Profile or User Submitted Answers, return an empty array [] — NEVER create sample or placeholder entries.
5. You may improve grammar and phrasing of existing facts, but NEVER add outside facts.

Candidate Profile (from database):
${JSON.stringify(profileContext, null, 2)}

User Submitted Answers:
${JSON.stringify(answers || {}, null, 2)}

Return ONLY valid JSON matching this schema:
{
  "personal_info": {
    "full_name": "Full Name or empty string",
    "headline": "Professional Headline or empty string",
    "email": "Email or empty string",
    "phone": "Phone or null",
    "location": "Location or null",
    "website": "URL or null",
    "linkedin": "URL or null",
    "github": "URL or null"
  },
  "summary": "Executive summary built ONLY from provided profile/answers, or empty string",
  "skills": {
    "technical": [],
    "tools": [],
    "soft": []
  },
  "experiences": [],
  "educations": [],
  "projects": [],
  "certifications": [],
  "languages": []
}`;

  try {
    const res = await callGemini(prompt, true);
    if (res && res.personal_info && res.skills) {
      return res;
    }
  } catch (err) {
    console.warn('[AI Service] Gemini CV synthesis failed, applying heuristic synthesizer:', err.message);
  }

  return heuristicSynthesizeCv(answers, targetRole, userProfile);
}

/**
 * Reviews all answered interview questions and provides an honest, comprehensive evaluation.
 */
async function generateComprehensiveInterviewReport({
  sessionTitle,
  jobTitle,
  company,
  jobRequirements,
  category = 'Technical',
  difficulty = 'intermediate',
  questionsWithAnswers = [],
}) {
  const answeredQuestions = questionsWithAnswers.filter(
    (q) => q.answer_text && q.answer_text.trim().length > 0
  );

  const prompt = `You are a Senior Principal Technical Interviewer & Hiring Committee Lead at a top-tier global enterprise.
You must conduct an honest, objective, deep, and constructive review of the candidate's complete performance across all questions in this mock interview.

Target Role & Company Context:
- Target Job: ${jobTitle} at ${company || 'Enterprise'}
- Interview Category: ${category}
- Difficulty Level: ${difficulty}
- Required Job Skills: ${jobRequirements?.required_skills ? jobRequirements.required_skills.join(', ') : 'Not specified'}

Interview Questions & Candidate Answers:
${questionsWithAnswers
  .map(
    (item, idx) => `
--- Question #${idx + 1} [${item.category} | ${item.difficulty}] ---
Question: ${item.question_text}
Ideal Answer Criteria: ${(item.ideal_answer_points || []).join('; ') || 'STAR structure, technical depth, metrics'}
Candidate's Main Answer: ${item.answer_text ? `"${item.answer_text}"` : '[NO ANSWER SUBMITTED]'}
${item.follow_up_question ? `Follow-up Probe: "${item.follow_up_question}"` : ''}
${item.follow_up_answer ? `Candidate's Follow-up Response: "${item.follow_up_answer}"` : ''}
${item.evaluation?.coaching_feedback ? `Initial Note: ${item.evaluation.coaching_feedback}` : ''}
`
  )
  .join('\n')}

Task:
Review every single answer provided by the candidate. Give honest, direct, and unsparing feedback.
- If answers are vague, hand-waving, or lacking metrics, clearly state so.
- If answers are strong, technically articulate, or well-structured with the STAR method, highlight specifically why.
- Provide a clear, realistic readiness percentage (0-100%) indicating their likelihood of passing an actual live interview for this specific role.

Return ONLY a valid JSON object matching this exact schema:
{
  "overall_score": 82,
  "readiness_percentage": 78,
  "summary": "3 to 4 detailed paragraphs delivering an honest, overarching review of the candidate's performance across the entire interview. Assess communication clarity, technical depth, architectural or behavioral rigor, and direct suitability for ${jobTitle}.",
  "strengths": [
    "Concrete demonstrated strength referencing specific answers given by the candidate",
    "Another real strength observed in their problem-solving or communication"
  ],
  "weaknesses": [
    "Specific gap, weakness, or hand-waving observed in their responses with clear explanation",
    "Another targeted area where their answer fell short of the hiring bar"
  ],
  "recommended_next_steps": [
    "Actionable step #1 to address the identified gaps before a live interview",
    "Actionable step #2 with concrete practice advice",
    "Actionable step #3"
  ]
}`;

  try {
    const reportData = await callGemini(prompt, true);
    if (reportData && reportData.summary && reportData.strengths && reportData.weaknesses) {
      return {
        overall_score: Math.min(100, Math.max(20, Math.round(reportData.overall_score || 75))),
        readiness_percentage: Math.min(100, Math.max(10, Math.round(reportData.readiness_percentage || 70))),
        summary: reportData.summary,
        strengths: Array.isArray(reportData.strengths) ? reportData.strengths : [reportData.strengths],
        weaknesses: Array.isArray(reportData.weaknesses) ? reportData.weaknesses : [reportData.weaknesses],
        recommended_next_steps: Array.isArray(reportData.recommended_next_steps)
          ? reportData.recommended_next_steps
          : [reportData.recommended_next_steps],
      };
    }
  } catch (err) {
    console.warn('[AI Service] Gemini comprehensive interview evaluation failed, applying fallback review:', err.message);
  }

  // Fallback heuristic if API call fails
  const totalQuestions = questionsWithAnswers.length || 1;
  const answeredCount = answeredQuestions.length;
  const avgScore =
    answeredCount > 0
      ? Math.round(
          answeredQuestions.reduce((sum, q) => sum + (q.evaluation?.overall_score || 75), 0) / answeredCount
        )
      : 50;

  const readiness = Math.min(100, Math.max(30, Math.round(avgScore * (answeredCount / totalQuestions))));

  return {
    overall_score: avgScore,
    readiness_percentage: readiness,
    summary: `The candidate completed ${answeredCount} of ${totalQuestions} questions for the ${jobTitle} position at ${company || 'Enterprise'}. Overall technical fundamentals were ${avgScore >= 80 ? 'strong with good conceptual clarity' : 'demonstrated with opportunities for greater depth'}. To reach top-tier interview readiness, responses should consistently incorporate measurable outcomes, system trade-offs, and structured STAR methodology.`,
    strengths: [
      'Demonstrated foundational familiarity with relevant technologies and paradigms',
      'Articulated practical reasoning when explaining previous development choices',
      'Willingness to address complex multi-faceted interview challenges',
    ],
    weaknesses: [
      'Quantification of impact: Needs to include more metrics and performance benchmarks in responses',
      'Depth of trade-offs: Elaborate further on why chosen architectural approaches were preferred over alternatives',
      answeredCount < totalQuestions
        ? `Incomplete questions: Answered ${answeredCount} of ${totalQuestions} questions`
        : 'Pacing and conciseness: Structure answers with crisp STAR bullet points',
    ].filter(Boolean),
    recommended_next_steps: [
      `Review key topics for ${jobTitle}: focus on high-impact system architecture and operational reliability`,
      'Practice framing every past challenge using Situation, Task, Action, and quantifiable Result (STAR)',
      'Run another targeted practice session specifically focusing on your identified improvement areas',
    ],
  };
}

module.exports = {
  extractResume,
  analyzeJobVacancy,
  calculateSkillGap,
  generateInterviewQuestions,
  evaluateAnswer,
  generateFollowUp,
  generatePlan,
  chatWithAI,
  generateCvQuestions,
  enhanceCvSection,
  synthesizeCv,
  generateComprehensiveInterviewReport,
};
