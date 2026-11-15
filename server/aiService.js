const dotenv = require('dotenv');
dotenv.config();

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
Extract faithfully from the text. Infer technical proficiency and category logically based on context.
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
async function generateInterviewQuestions({ jobTitle, category, difficulty, skills = [], candidateProfile = {}, previousQuestions = [], count = 10 }) {
  const prompt = `You are a Senior Principal Interviewer at a top tier company.
Generate ${count} high-quality, practical, non-repeating interview questions tailored specifically to this candidate and role.

Candidate Context:
- Target Job / Title: ${jobTitle}
- Candidate Headline: ${candidateProfile.professional_headline || 'Software Professional'}
- Candidate Skills: ${skills.join(', ') || 'General Development'}
- Interview Category: ${category}
- Difficulty Level: ${difficulty}

${previousQuestions.length > 0 ? `Do NOT repeat these previous questions:\n- ${previousQuestions.slice(-15).join('\n- ')}` : ''}

Return ONLY valid JSON array with ${count} objects matching this schema:
[
  {
    "question_text": "The exact interview question text",
    "category": "${category}",
    "difficulty": "${difficulty}",
    "context_note": "Why this question is asked and what competencies it assesses",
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
async function generateCvQuestions({ targetRole = 'Software Professional', userContext = {} }) {
  const prompt = `You are a certified professional resume writer and career coach.
The user wants to build a standout, ATS-optimized CV for the target role: "${targetRole}".
Generate a structured set of questions categorized by section to gather comprehensive information from the user.
Include helpful tips, placeholders, and prefilled suggestions based on the user's background if provided.

User Background:
- Name: ${userContext.name || ''}
- Current Headline: ${userContext.profile?.professional_headline || ''}
- Known Skills: ${(userContext.skills || []).map(s => s.name).join(', ')}

Return ONLY valid JSON matching this schema:
{
  "categories": [
    {
      "id": "personal",
      "title": "Contact & Personal Details",
      "description": "Essential contact information for employers to reach you",
      "questions": [
        {
          "key": "full_name",
          "label": "Full Legal Name",
          "placeholder": "e.g. John Doe",
          "type": "text",
          "required": true,
          "tip": "Use your professional name as you want it to appear on your CV."
        },
        {
          "key": "headline",
          "label": "Professional Headline",
          "placeholder": "e.g. Senior Full Stack Engineer (React, Node.js)",
          "type": "text",
          "required": true,
          "tip": "A crisp 1-line title specifying your seniority and core expertise."
        },
        {
          "key": "email",
          "label": "Email Address",
          "placeholder": "e.g. john.doe@example.com",
          "type": "email",
          "required": true
        },
        {
          "key": "phone",
          "label": "Phone Number",
          "placeholder": "e.g. +1 555-0199 or 0912345678",
          "type": "text",
          "required": true
        },
        {
          "key": "location",
          "label": "Location / City & Country",
          "placeholder": "e.g. Addis Ababa, Ethiopia or Remote",
          "type": "text",
          "required": true
        },
        {
          "key": "website",
          "label": "Portfolio URL or LinkedIn / GitHub",
          "placeholder": "e.g. https://portfolio.dev or linkedin.com/in/username",
          "type": "text",
          "required": false
        }
      ]
    },
    {
      "id": "summary",
      "title": "Executive Summary",
      "description": "A compelling 3-4 sentence elevator pitch highlighting your value proposition",
      "questions": [
        {
          "key": "summary",
          "label": "Professional Summary",
          "placeholder": "Summarize your years of experience, core superpowers, key technical stack, and major accomplishments...",
          "type": "textarea",
          "required": true,
          "tip": "Start with your role, highlight 2-3 key accomplishments with measurable impact, and state what value you bring."
        }
      ]
    },
    {
      "id": "skills",
      "title": "Core Competencies & Skills",
      "description": "Highlight your technical tools, methodologies, and interpersonal skills",
      "questions": [
        {
          "key": "technical_skills",
          "label": "Technical Skills & Languages",
          "placeholder": "e.g. React, Node.js, Python, TypeScript, PostgreSQL, Docker, AWS",
          "type": "textarea",
          "required": true,
          "tip": "List comma-separated skills matching your target job vacancy."
        },
        {
          "key": "soft_skills",
          "label": "Soft Skills & Leadership",
          "placeholder": "e.g. Cross-functional Collaboration, Agile / Scrum, Problem Solving, Mentorship",
          "type": "textarea",
          "required": false
        }
      ]
    },
    {
      "id": "experience",
      "title": "Work Experience",
      "description": "Your employment track record with quantifiable achievements",
      "questions": [
        {
          "key": "experience_details",
          "label": "Recent Roles & Key Accomplishments",
          "placeholder": "Company: Tech Corp\\nTitle: Full Stack Developer\\nDates: 2022 - Present\\nLocation: Addis Ababa\\nResponsibilities & Accomplishments: Built REST APIs reducing latency by 35%. Led migration to Next.js.",
          "type": "textarea",
          "required": true,
          "tip": "Use STAR action verbs: Engineered, Architected, Spearheaded, Accelerated, Optimized."
        }
      ]
    },
    {
      "id": "education",
      "title": "Education & Degrees",
      "description": "Degrees, university, GPA, honors, and graduation years",
      "questions": [
        {
          "key": "education_details",
          "label": "Degrees & Institutions",
          "placeholder": "University: Jimma University\\nDegree: BSc in Information Technology\\nGraduation: 2024\\nHonors: Gold Medalist, CGPA 3.78/4.00",
          "type": "textarea",
          "required": true
        }
      ]
    },
    {
      "id": "projects",
      "title": "Featured Projects & Portfolio",
      "description": "Real-world projects demonstrating your capabilities",
      "questions": [
        {
          "key": "project_details",
          "label": "Key Projects & Tech Stack",
          "placeholder": "Project 1: Construction Company Management System\\nTech: React, Node.js, MongoDB\\nImpact: Automated inventory tracking and reduced invoice generation time by 50%.\\n\\nProject 2: Educational Platform...",
          "type": "textarea",
          "required": false
        }
      ]
    },
    {
      "id": "certifications",
      "title": "Certifications & Languages",
      "description": "Industry credentials, licenses, and spoken languages",
      "questions": [
        {
          "key": "certifications_list",
          "label": "Certifications",
          "placeholder": "e.g. AWS Certified Solutions Architect, Cisco CCNA, PMP",
          "type": "textarea",
          "required": false
        },
        {
          "key": "languages_list",
          "label": "Languages",
          "placeholder": "e.g. English (Fluent), Amharic (Native)",
          "type": "text",
          "required": false
        }
      ]
    }
  ]
}`;

  return await callGemini(prompt, true);
}

/**
 * Polishes rough text/bullet points using action verbs and STAR metrics.
 */
async function enhanceCvSection({ sectionType, rawInput, targetRole = 'Software Professional' }) {
  const prompt = `You are an elite executive resume consultant. Enhance and polish the following ${sectionType} content for a candidate targeting "${targetRole}".
Make it impactful, active, professional, and ATS-optimized. Use strong action verbs (e.g. Spearheaded, Engineered, Accelerated).
If the input is bullet points or raw notes, transform them into polished, executive-ready statements.

Raw Input:
${rawInput}

Return ONLY valid JSON:
{
  "enhanced_text": "Polished text or bullet points",
  "key_improvements": ["Improvement 1", "Improvement 2"]
}`;

  return await callGemini(prompt, true);
}

/**
 * Synthesizes collected CV questions & answers into a structured CV data object.
 */
async function synthesizeCv({ answers, targetRole = 'Software Professional' }) {
  const prompt = `You are an elite CV compiler. Take the user's answers and synthesize a complete, polished, publication-ready CV data object for the target role "${targetRole}".
Clean up any formatting irregularities, split skills into clean arrays, parse experiences into structured objects with action-driven bullet point highlights, parse education, projects, certifications, and languages.

User Submitted Answers:
${JSON.stringify(answers, null, 2)}

Return ONLY valid JSON matching this schema:
{
  "personal_info": {
    "full_name": "Full Name",
    "headline": "Professional Headline",
    "email": "Email",
    "phone": "Phone",
    "location": "City, Country",
    "website": "URL or null",
    "linkedin": "URL or null",
    "github": "URL or null"
  },
  "summary": "Compelling 3-4 sentence professional summary",
  "skills": {
    "technical": ["Skill 1", "Skill 2"],
    "tools": ["Tool 1", "Tool 2"],
    "soft": ["Soft Skill 1", "Soft Skill 2"]
  },
  "experiences": [
    {
      "company": "Company Name",
      "title": "Job Title",
      "location": "Location",
      "start_date": "YYYY-MM",
      "end_date": "Present or YYYY-MM",
      "is_current": true,
      "description": "Overview of role",
      "highlights": [
        "Action-oriented accomplishment with metric or impact",
        "Technical achievement"
      ],
      "technologies": ["Tech 1"]
    }
  ],
  "educations": [
    {
      "institution": "University Name",
      "degree": "Degree and Major",
      "location": "Location",
      "start_date": "YYYY",
      "end_date": "YYYY",
      "details": "GPA, Honors, Gold Medalist, etc."
    }
  ],
  "projects": [
    {
      "name": "Project Name",
      "role": "Role",
      "description": "Project overview",
      "technologies": ["Tech 1", "Tech 2"],
      "highlights": [
        "Key accomplishment or feature built"
      ],
      "url": "Project URL or null"
    }
  ],
  "certifications": [
    {
      "name": "Certification Name",
      "issuer": "Issuing Organization",
      "date": "Year or date"
    }
  ],
  "languages": ["English", "Amharic"]
}`;

  return await callGemini(prompt, true);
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
};
