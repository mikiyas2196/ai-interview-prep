export interface CvQuestion {
  key: string;
  qNumber: number;
  label: string;
  placeholder: string;
  type: 'text' | 'textarea' | 'email';
  required?: boolean;
  tip?: string;
}

export interface CvCategory {
  id: string;
  number: number;
  title: string;
  shortTitle: string;
  description: string;
  questions: CvQuestion[];
}

export const STANDARD_CV_SECTIONS: CvCategory[] = [
  {
    id: 'personal_info',
    number: 1,
    title: '1. Personal Information',
    shortTitle: '1. Personal Info',
    description: 'Essential contact information for employers to reach you',
    questions: [
      {
        key: 'full_name',
        qNumber: 1,
        label: '1. What is your full name?',
        placeholder: 'e.g. Mikiyas Sebsibe Taye',
        type: 'text',
        required: true,
        tip: 'Provide your full legal or professional name as you want it displayed on top of your CV.',
      },
      {
        key: 'location',
        qNumber: 2,
        label: '2. Where are you currently located? (City and Country)',
        placeholder: 'e.g. Addis Ababa, Ethiopia or Remote',
        type: 'text',
        required: true,
        tip: 'City and Country help employers evaluate timezone compatibility, local opportunities, or relocation readiness.',
      },
      {
        key: 'contact_details',
        qNumber: 3,
        label: '3. What are your contact details? (Phone number, professional email, LinkedIn, GitHub, portfolio, or other relevant links)',
        placeholder: 'Phone: +251 91 234 5678\nEmail: mikiyassebsibe@gmail.com\nLinkedIn: linkedin.com/in/username\nGitHub: github.com/username\nPortfolio: https://portfolio.dev',
        type: 'textarea',
        required: true,
        tip: 'Provide a working phone number, professional email address, and URLs to your portfolio or LinkedIn profile.',
      },
    ],
  },
  {
    id: 'professional_profile',
    number: 2,
    title: '2. Professional Profile',
    shortTitle: '2. Profile',
    description: 'Your current professional status, targeted role, and executive overview',
    questions: [
      {
        key: 'professional_status',
        qNumber: 4,
        label: '4. What is your current professional status? (Student, fresh graduate, experienced professional, career changer, etc.)',
        placeholder: 'e.g. Fresh graduate in Information Technology / Experienced Software Engineer (4+ years)',
        type: 'text',
        required: true,
        tip: 'Specify your current career status so the AI can calibrate your positioning and tone.',
      },
      {
        key: 'target_role_field',
        qNumber: 5,
        label: '5. What job position or career field are you targeting? (e.g., IT Officer, Software Developer, Account Manager, Cybersecurity Engineer)',
        placeholder: 'e.g. Full Stack Developer, IT Officer, Cybersecurity Engineer',
        type: 'text',
        required: true,
        tip: 'This target role is the central anchor for keywords, skills emphasis, and ATS search ranking.',
      },
      {
        key: 'professional_description',
        qNumber: 6,
        label: '6. How would you describe yourself professionally? What are your strongest qualities, interests, and career goals?',
        placeholder: 'e.g. Driven and detail-oriented technologist passionate about robust web systems, database design, and intuitive user experiences. Known for collaborative problem solving, rapid skill acquisition, and high accountability. Long-term goal is to lead impactful engineering projects and architect enterprise-scale solutions.',
        type: 'textarea',
        required: true,
        tip: 'Highlight your key professional superpowers, technical passions, and long-term ambition. AI will craft a high-impact executive summary.',
      },
    ],
  },
  {
    id: 'education',
    number: 3,
    title: '3. Education',
    shortTitle: '3. Education',
    description: 'Degrees, academic achievements, universities, and honors',
    questions: [
      {
        key: 'education_background',
        qNumber: 7,
        label: '7. What is your educational background? Include:\n- Institution name\n- Degree or qualification\n- Field of study\n- Graduation year\n- CGPA or academic achievements (if applicable)',
        placeholder: 'Institution: Jimma University\nDegree: Bachelor of Science (B.Sc.)\nField of Study: Information Technology\nGraduation Year: 2024\nCGPA / Achievements: 3.78/4.00, Dean\'s List for Academic Excellence',
        type: 'textarea',
        required: true,
        tip: 'Include your college or university credentials, graduation dates, and GPA or class standing.',
      },
      {
        key: 'academic_awards',
        qNumber: 8,
        label: '8. Have you received any academic awards, scholarships, certificates, or other recognitions?',
        placeholder: 'e.g. University Merit Scholarship (2022-2024), 1st Place at National University Hackathon 2023, Certificate of Academic Distinction',
        type: 'textarea',
        required: false,
        tip: 'Academic honors, Dean\'s list, scholarships, or academic competitions add strong credibility.',
      },
    ],
  },
  {
    id: 'work_experience',
    number: 4,
    title: '4. Work Experience',
    shortTitle: '4. Experience',
    description: 'Employment history, internships, volunteer roles, and notable projects',
    questions: [
      {
        key: 'work_experience',
        qNumber: 9,
        label: '9. Do you have any work experience, internships, or volunteer experience? For each, provide:\n- Organization name\n- Job title\n- Employment period\n- Main responsibilities\n- Key achievements',
        placeholder: 'Organization: Tech Solutions PLC\nJob Title: Junior Software Developer Intern\nPeriod: June 2023 - October 2023\nMain Responsibilities: Engineered frontend modules in React and built Node.js REST API endpoints for user authentication.\nKey Achievements: Automated weekly reporting saving 5 hours of manual work; boosted UI responsiveness by 30%.',
        type: 'textarea',
        required: false,
        tip: 'Even internships or volunteer roles count! The AI will transform your points into STAR-format achievements.',
      },
      {
        key: 'practical_projects',
        qNumber: 10,
        label: '10. Have you completed any practical assignments, freelance work, or personal projects relevant to your target position? Describe your role, tools used, and results.',
        placeholder: 'Project 1: Construction Company Management System\nRole: Lead Developer\nTools Used: React, Node.js, Express, MongoDB, Tailwind CSS\nResults: Built full inventory and billing module; deployed live with 15 active users.\n\nProject 2: AI-Powered Interview Coach & CV Studio\nRole: Full Stack Architect\nTools Used: Next.js, TypeScript, Gemini AI API\nResults: Enabled real-time mock interviews and automated CV generation.',
        type: 'textarea',
        required: false,
        tip: 'Highlight capstone projects, client freelance work, or GitHub repositories demonstrating your target skills.',
      },
    ],
  },
  {
    id: 'skills_qualifications',
    number: 5,
    title: '5. Skills and Qualifications',
    shortTitle: '5. Skills',
    description: 'Technical competencies, soft skills, and languages',
    questions: [
      {
        key: 'technical_skills',
        qNumber: 11,
        label: '11. What are your technical or professional skills? (e.g., programming, networking, graphic design, project management, customer service)',
        placeholder: 'e.g. JavaScript, TypeScript, React, Next.js, Node.js, Express, Python, SQL, PostgreSQL, MongoDB, Git, Docker, REST APIs, Linux, Computer Networking, IT Support',
        type: 'textarea',
        required: true,
        tip: 'List hard skills, tools, and platforms separated by commas.',
      },
      {
        key: 'soft_skills',
        qNumber: 12,
        label: '12. What soft skills do you possess? (e.g., communication, teamwork, leadership, problem-solving, adaptability)',
        placeholder: 'e.g. Complex Problem Solving, Effective Communication, Teamwork & Collaboration, Adaptability, Time Management, Agile/Scrum',
        type: 'textarea',
        required: false,
        tip: 'Highlight interpersonal strengths, work ethic, and leadership abilities.',
      },
      {
        key: 'languages',
        qNumber: 13,
        label: '13. What languages do you speak, and what is your proficiency level in each? (Native, fluent, intermediate, basic)',
        placeholder: 'e.g. English (Fluent / Professional), Amharic (Native), French (Intermediate)',
        type: 'text',
        required: false,
        tip: 'State languages and proficiency levels.',
      },
    ],
  },
  {
    id: 'additional_info',
    number: 6,
    title: '6. Additional Information',
    shortTitle: '6. Additional',
    description: 'Certifications, courses, leadership, volunteering, and extra credentials',
    questions: [
      {
        key: 'certifications_training',
        qNumber: 14,
        label: '14. Have you completed any professional training, online courses, workshops, or certifications? Include the course/provider and completion year.',
        placeholder: 'e.g. AWS Certified Solutions Architect (Amazon, 2024), Meta Front-End Developer Certificate (Coursera, 2023), Cisco CCNA Network Fundamentals (2023)',
        type: 'textarea',
        required: false,
        tip: 'Add verified certifications from Coursera, Udemy, AWS, Google, Cisco, Microsoft, or universities.',
      },
      {
        key: 'additional_activities',
        qNumber: 15,
        label: '15. What additional information would strengthen your CV? (e.g., leadership positions, volunteering, professional memberships, publications, achievements, or relevant extracurricular activities)',
        placeholder: 'e.g. President of University Computer Science Student Association (2023-2024), Volunteer Coding Mentor for high school students, Member of IEEE Computer Society.',
        type: 'textarea',
        required: false,
        tip: 'Leadership, volunteerism, and community involvement demonstrate initiative and character.',
      },
    ],
  },
];

export function getProfilePrefilledAnswers(user: any, targetRole: string): Record<string, string> {
  if (!user) return {};

  const contactLinks = [
    user.email ? `Email: ${user.email}` : '',
    user.profile?.phone ? `Phone: ${user.profile.phone}` : '',
    user.profile?.linkedin ? `LinkedIn: ${user.profile.linkedin}` : '',
    user.profile?.github ? `GitHub: ${user.profile.github}` : '',
    user.profile?.website ? `Portfolio: ${user.profile.website}` : '',
  ].filter(Boolean).join('\n');

  const headline =
    user.profile?.professional_headline &&
    user.profile.professional_headline.toLowerCase() !== 'candidate'
      ? user.profile.professional_headline
      : '';

  return {
    // Section 1: Personal Information
    full_name: user.profile?.full_name || user.name || '',
    location: user.profile?.location || '',
    contact_details: contactLinks,

    // Section 2: Professional Profile
    professional_status: user.profile?.status || '',
    target_role_field: user.profile?.target_roles?.[0] || targetRole || headline || '',
    professional_description: user.profile?.professional_summary || '',

    // Section 3: Education
    education_background: (user.educations && user.educations.length > 0)
      ? user.educations.map((ed: any) => `Institution: ${ed.institution}\nDegree: ${ed.degree}${ed.field_of_study ? ` in ${ed.field_of_study}` : ''}${ed.end_date ? `\nGraduation Year: ${ed.end_date}` : ''}${ed.description ? `\nCGPA / Achievements: ${ed.description}` : ''}`).join('\n\n')
      : '',
    academic_awards: '',

    // Section 4: Work Experience
    work_experience: (user.experiences && user.experiences.length > 0)
      ? user.experiences.map((e: any) => `Organization: ${e.company}\nJob Title: ${e.title}\nEmployment Period: ${e.start_date || ''} - ${e.end_date || 'Present'}\nMain Responsibilities: ${e.description || ''}`).join('\n\n')
      : '',
    practical_projects: (user.projects && user.projects.length > 0)
      ? user.projects.map((p: any) => `Project: ${p.title}\nRole: ${p.role || ''}\nTools Used: ${(p.technologies || []).join(', ')}\nResults: ${p.description || ''}`).join('\n\n')
      : '',

    // Section 5: Skills and Qualifications
    technical_skills: (user.skills && user.skills.length > 0)
      ? user.skills.filter((s: any) => s.category !== 'soft').map((s: any) => s.name).join(', ')
      : '',
    soft_skills: (user.skills && user.skills.length > 0)
      ? user.skills.filter((s: any) => s.category === 'soft').map((s: any) => s.name).join(', ')
      : '',
    languages: (user.profile?.languages && user.profile.languages.length > 0)
      ? user.profile.languages.join(', ')
      : '',

    // Section 6: Additional Information
    certifications_training: (user.certifications && user.certifications.length > 0)
      ? user.certifications.map((c: any) => `${c.name}${c.issuing_organization ? ` (${c.issuing_organization}${c.issue_date ? `, ${c.issue_date}` : ''})` : ''}`).join('\n')
      : '',
    additional_activities: '',

    // Backward compatibility aliases
    headline: headline || targetRole || '',
    email: user.email || '',
    phone: user.profile?.phone || '',
    location_old: user.profile?.location || '',
    summary: user.profile?.professional_summary || '',
    experience_details: (user.experiences || [])
      .map((e: any) => `Company: ${e.company}\nTitle: ${e.title}\nDates: ${e.start_date || ''} - ${e.end_date || 'Present'}\nDetails: ${e.description || ''}`)
      .join('\n\n'),
    education_details: (user.educations || [])
      .map((ed: any) => `Institution: ${ed.institution}\nDegree: ${ed.degree} (${ed.field_of_study || ''})\nDates: ${ed.start_date || ''} - ${ed.end_date || ''}\nDetails: ${ed.description || ''}`)
      .join('\n\n'),
    project_details: (user.projects || [])
      .map((p: any) => `Project: ${p.title}\nRole: ${p.role || ''}\nTech Stack: ${(p.technologies || []).join(', ')}\nDetails: ${p.description || ''}`)
      .join('\n\n'),
    certifications_list: (user.certifications || []).map((c: any) => `${c.name}${c.issuing_organization ? ` (${c.issuing_organization})` : ''}`).join(', '),
    languages_list: (user.profile?.languages || []).join(', '),
  };
}
