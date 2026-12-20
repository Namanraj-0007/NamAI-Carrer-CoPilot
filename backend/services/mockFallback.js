const { getAllRelevantMatches } = require('./jobMatcher');

function extractContactInfo(text) {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);

  // Extract Email
  const emailMatch = text.match(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/);
  const email = emailMatch ? emailMatch[0] : '';

  // Extract Phone
  const phoneMatch = text.match(/(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b/);
  const phone = phoneMatch ? phoneMatch[0] : '';

  // Extract Links
  const links = [];
  const ghMatch = text.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/[A-Za-z0-9_-]+/i);
  if (ghMatch) links.push(ghMatch[0]);
  const liMatch = text.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[A-Za-z0-9_-]+/i);
  if (liMatch) links.push(liMatch[0]);

  // Extract Candidate Name from the top 5 lines (first line that isn't a link/email/header)
  let candidate_name = 'Candidate';
  for (let i = 0; i < Math.min(lines.length, 5); i++) {
    const l = lines[i];
    if (
      l.length > 2 && 
      l.length < 45 && 
      !l.includes('@') && 
      !l.includes('http') && 
      !l.includes('github') && 
      !l.includes('linkedin') &&
      !/^(resume|curriculum|cv|summary|objective)/i.test(l)
    ) {
      // Clean special characters
      const clean = l.replace(/[^A-Za-z\s.-]/g, '').trim();
      if (clean.split(/\s+/).length <= 4 && clean.length > 2) {
        candidate_name = clean;
        break;
      }
    }
  }

  return { candidate_name, email, phone, links };
}

function detectSections(text) {
  const upper = text.toUpperCase();
  return {
    contact_info: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/.test(text),
    summary: /\b(SUMMARY|PROFESSIONAL SUMMARY|ABOUT ME|OBJECTIVE|PROFILE)\b/.test(upper),
    experience: /\b(EXPERIENCE|WORK EXPERIENCE|EMPLOYMENT|WORK HISTORY)\b/.test(upper),
    education: /\b(EDUCATION|ACADEMIC|DEGREE|UNIVERSITY|COLLEGE)\b/.test(upper),
    skills: /\b(SKILLS|TECHNICAL SKILLS|CORE COMPETENCIES|TECH STACK)\b/.test(upper),
    projects: /\b(PROJECTS|PERSONAL PROJECTS|KEY PROJECTS)\b/.test(upper),
    certifications: /\b(CERTIFICATIONS|CERTIFICATES|LICENSES)\b/.test(upper)
  };
}

function extractBullets(text) {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  const bullets = [];

  for (const line of lines) {
    if (/^[-•*▪▫–—>]\s*/.test(line)) {
      const clean = line.replace(/^[-•*▪▫–—>]\s*/, '').trim();
      if (clean.length > 15) bullets.push(clean);
    } else if (/^(developed|architected|engineered|built|designed|implemented|optimized|created|led|managed|spearheaded|reduced|increased)\b/i.test(line)) {
      if (line.length > 20 && line.length < 350) bullets.push(line);
    }
  }

  return bullets;
}

function analyzeBullets(bullets) {
  const metricRegex = /\b\d+(?:[.,]\d+)?%|\$\d+(?:[.,]\d+)?|\b\d+\+?\s*(?:users|clients|teams|engineers|requests|ms|sec|hours|k|m|million|billion)\b|\b(?:by|increased|decreased|reduced|improved|boosted)\s+\d+/i;
  const passiveRegex = /\b(worked on|helped|assisted|responsible for|participated in|tasked with|involved in|supported)\b/i;
  const strongVerbRegex = /\b(architected|engineered|developed|built|designed|shipped|automated|spearheaded|optimized|refactored|reduced|increased|scaled|deployed|integrated|orchestrated)\b/i;

  let withMetrics = 0;
  let withPassive = 0;
  let withStrongVerb = 0;
  const weakBullets = [];

  for (const b of bullets) {
    const hasMetric = metricRegex.test(b);
    const hasPassive = passiveRegex.test(b);
    const hasStrongVerb = strongVerbRegex.test(b);

    if (hasMetric) withMetrics++;
    if (hasPassive) {
      withPassive++;
      weakBullets.push({ text: b, reason: 'Uses passive phrasing ("worked on / responsible for") instead of direct action verbs' });
    } else if (!hasMetric) {
      weakBullets.push({ text: b, reason: 'Lacks measurable metrics, percentages, or business outcomes' });
    }
    if (hasStrongVerb) withStrongVerb++;
  }

  return {
    total: bullets.length,
    withMetrics,
    withPassive,
    withStrongVerb,
    weakBullets
  };
}

function extractCategorizedSkills(text) {
  const t = text.toLowerCase();
  
  const skillCatalog = {
    Frontend: [
      { name: 'React', regex: /\b(react|react\.js|reactjs)\b/i },
      { name: 'TypeScript', regex: /\b(typescript|ts)\b/i },
      { name: 'JavaScript', regex: /\b(javascript|js|es6|ecmascript)\b/i },
      { name: 'Next.js', regex: /\b(next|next\.js|nextjs)\b/i },
      { name: 'Tailwind CSS', regex: /\b(tailwind|tailwindcss)\b/i },
      { name: 'HTML5', regex: /\b(html|html5)\b/i },
      { name: 'CSS3', regex: /\b(css|css3|sass|scss)\b/i },
      { name: 'Vue.js', regex: /\b(vue|vuejs)\b/i },
      { name: 'Angular', regex: /\b(angular|angularjs)\b/i },
      { name: 'Redux', regex: /\b(redux|zustand)\b/i }
    ],
    Backend: [
      { name: 'Node.js', regex: /\b(node|node\.js|nodejs)\b/i },
      { name: 'Express', regex: /\b(express|express\.js|expressjs)\b/i },
      { name: 'REST APIs', regex: /\b(rest|restful|api|apis)\b/i },
      { name: 'GraphQL', regex: /\b(graphql)\b/i },
      { name: 'PostgreSQL', regex: /\b(postgresql|postgres)\b/i },
      { name: 'MongoDB', regex: /\b(mongo|mongodb)\b/i },
      { name: 'SQL', regex: /\b(sql|mysql|sqlite)\b/i },
      { name: 'Redis', regex: /\b(redis)\b/i },
      { name: 'Python', regex: /\b(python|django|flask|fastapi)\b/i },
      { name: 'Java', regex: /\b(java|spring|spring boot)\b/i }
    ],
    'Cloud & DevOps': [
      { name: 'Docker', regex: /\b(docker|containerization)\b/i },
      { name: 'Kubernetes', regex: /\b(kubernetes|k8s)\b/i },
      { name: 'AWS', regex: /\b(aws|amazon web services|ec2|s3|lambda)\b/i },
      { name: 'Git', regex: /\b(git|github|gitlab)\b/i },
      { name: 'CI/CD', regex: /\b(ci\/cd|cicd|github actions|jenkins)\b/i },
      { name: 'Linux', regex: /\b(linux|ubuntu|bash|shell)\b/i },
      { name: 'Terraform', regex: /\b(terraform)\b/i }
    ],
    'Testing & Data': [
      { name: 'Jest', regex: /\b(jest|vitest|mocha)\b/i },
      { name: 'Testing', regex: /\b(testing|unit testing|e2e|cypress|playwright)\b/i },
      { name: 'Vite', regex: /\b(vite|webpack)\b/i },
      { name: 'Machine Learning', regex: /\b(machine learning|ml|tensorflow|pytorch|pandas|scikit)\b/i },
      { name: 'Data Pipeline', regex: /\b(etl|data pipeline|spark|airflow)\b/i }
    ]
  };

  const detectedByCategory = {};
  const allSkillsFlat = [];

  for (const [cat, list] of Object.entries(skillCatalog)) {
    const matched = [];
    for (const { name, regex } of list) {
      if (regex.test(t)) {
        matched.push(name);
        allSkillsFlat.push(name.toLowerCase());
      }
    }
    if (matched.length > 0) {
      detectedByCategory[cat] = matched;
    }
  }

  return { detectedByCategory, allSkillsFlat };
}

function analyzeResume(resumeText) {
  const text = (resumeText || '').trim();
  const lowerText = text.toLowerCase();

  // 1. Contact Information
  const contact = extractContactInfo(text);

  // 2. Sections Detection
  const sections = detectSections(text);

  // 3. Bullets & Impact Metric Analysis
  const bullets = extractBullets(text);
  const bulletAnalysis = analyzeBullets(bullets);

  // 4. Skills Extraction
  const { detectedByCategory, allSkillsFlat } = extractCategorizedSkills(text);

  const frontendCount = detectedByCategory.Frontend?.length || 0;
  const backendCount = detectedByCategory.Backend?.length || 0;
  const cloudCount = detectedByCategory['Cloud & DevOps']?.length || 0;
  const dataCount = allSkillsFlat.filter(skill => ['machine learning','data pipeline','sql','python'].includes(skill)).length;

  // 5. Determine Primary Specialization / Domain
  let domain = 'Full Stack Development';
  if (/\b(frontend|front-end)\s*(developer|engineer|specialist)?\b/i.test(lowerText)) {
    domain = 'Frontend Development';
  } else if (/\b(backend|back-end)\s*(developer|engineer|specialist)?\b/i.test(lowerText)) {
    domain = 'Backend Development';
  } else if (/\b(data\s*scientist|machine\s*learning|ai\s*engineer)\b/i.test(lowerText)) {
    domain = 'Data Science';
  } else if (/\b(devops|site reliability|cloud|infrastructure)\s*(engineer)?\b/i.test(lowerText)) {
    domain = 'DevOps';
  } else if (/\b(full\s*stack|fullstack)\b/i.test(lowerText)) {
    domain = 'Full Stack Development';
  } else if (dataCount > 2 && dataCount >= frontendCount && dataCount >= backendCount) {
    domain = 'Data Science';
  } else if (cloudCount > 3 && cloudCount > frontendCount && cloudCount > backendCount) {
    domain = 'DevOps';
  } else if (frontendCount > 0 && backendCount > 0) {
    domain = 'Full Stack Development';
  } else if (frontendCount >= backendCount && frontendCount > 0) {
    domain = 'Frontend Development';
  } else if (backendCount > frontendCount) {
    domain = 'Backend Development';
  }

  // 6. Experience Level
  let experience_level = 'Entry';
  if (/\b(senior|lead|principal|staff|architect|director|head of)\b/i.test(lowerText) || /\b(5\+|6\+|7\+|8\+|10\+)\s*(years|yrs)\b/i.test(lowerText)) {
    experience_level = 'Senior';
  } else if (/\b(mid|intermediate|experienced)\b/i.test(lowerText) || /\b(2\+|3\+|4\+)\s*(years|yrs)\b/i.test(lowerText) || allSkillsFlat.length >= 8) {
    experience_level = 'Mid';
  }

  // 7. Legitimate ATS Sub-scores Calculation
  // A. Keyword Score (0-100): based on technical skills density
  const keyword_score = Math.min(100, Math.max(45, Math.round((allSkillsFlat.length / 10) * 80 + 15)));

  // B. Impact & Metrics Score (0-100): based on % of bullets with metrics
  const impactRatio = bulletAnalysis.total > 0 ? (bulletAnalysis.withMetrics / bulletAnalysis.total) : 0.4;
  const impact_score = Math.min(100, Math.max(40, Math.round(impactRatio * 75 + 25)));

  // C. Formatting & Section Score (0-100): based on detected sections
  const secDetectedCount = Object.values(sections).filter(Boolean).length;
  const formatting_score = Math.min(100, Math.max(50, Math.round((secDetectedCount / 6) * 45 + 50)));

  // D. Action Verbs Score (0-100): strong vs passive verbs
  const verbScoreBase = bulletAnalysis.total > 0 
    ? ((bulletAnalysis.withStrongVerb - bulletAnalysis.withPassive) / bulletAnalysis.total) 
    : 0.5;
  const action_verbs_score = Math.min(100, Math.max(45, Math.round(verbScoreBase * 40 + 60)));

  // E. Overall ATS Score
  const resume_score = Math.round(
    keyword_score * 0.35 + 
    impact_score * 0.25 + 
    formatting_score * 0.20 + 
    action_verbs_score * 0.20
  );

  // 8. Missing High-Impact Skills
  const domainSkillChecklist = {
    'Frontend Development': ['typescript', 'nextjs', 'testing', 'tailwind', 'graphql'],
    'Backend Development': ['docker', 'redis', 'postgresql', 'ci cd', 'kubernetes'],
    'Full Stack Development': ['typescript', 'docker', 'postgresql', 'ci cd', 'redis'],
    'Data Science': ['tensorflow', 'pytorch', 'docker', 'sql', 'statistics'],
    'DevOps': ['terraform', 'kubernetes', 'aws', 'ci cd', 'monitoring']
  };

  const expectedSkills = domainSkillChecklist[domain] || ['docker', 'ci cd', 'typescript'];
  const missing_skills = expectedSkills.filter(req => !allSkillsFlat.includes(req)).slice(0, 4);

  // 9. Strengths & Targeted Weaknesses
  const strengths = [];
  if (allSkillsFlat.length >= 6) {
    strengths.push(`Extensive technical foundation featuring ${allSkillsFlat.slice(0, 4).join(', ')}.`);
  } else {
    strengths.push(`Clear foundational competencies in ${allSkillsFlat.join(', ') || 'software development'}.`);
  }
  if (bulletAnalysis.withMetrics > 0) {
    strengths.push(`Quantifiable achievements detected (${bulletAnalysis.withMetrics} bullet points include measurable metrics).`);
  }
  if (sections.experience && sections.skills && sections.education) {
    strengths.push(`Standard ATS document structure: verified Experience, Technical Skills, and Education sections.`);
  }

  const weaknesses = [];
  if (missing_skills.length > 0) {
    weaknesses.push(`Resume lacks high-value keywords for target roles: ${missing_skills.join(', ')}.`);
  }
  if (bulletAnalysis.withPassive > 0 || bulletAnalysis.withMetrics < Math.floor(bulletAnalysis.total / 2)) {
    weaknesses.push(`Quantifiable impact is low: only ${bulletAnalysis.withMetrics} of ${bulletAnalysis.total || 4} bullets contain clear percentages or metrics.`);
  }
  if (!sections.projects) {
    weaknesses.push(`Missing a dedicated 'Projects' section highlighting production portfolio applications.`);
  }

  // 10. ATS Tips
  const ats_tips = [
    'Use standard sans-serif typography and consistent heading styles so parsers do not scramble section orders.',
    `Ensure target keywords (${missing_skills[0] || 'TypeScript'}, ${missing_skills[1] || 'Docker'}) appear naturally in both your Skills section and Work Experience bullets.`,
    'State the action, scope, and outcome in each bullet. Add numbers only when you can verify them.'
  ];

  // Rewrite only bullets found in the submitted resume; never invent source text.
  const primarySkill = allSkillsFlat[0] || 'modern web';
  const bullet_rewrites = bulletAnalysis.weakBullets.slice(0, 3).map((bullet) => ({
    original: bullet.text,
    critique: bullet.reason,
    improved: `Describe your contribution to ${primarySkill} in active language, then add an outcome you can verify.`
  }));

  // 12. Learning Roadmap
  const roadmap = missing_skills.map((skill, index) => ({
    week: index + 1,
    title: `Review ${skill} for your target role`,
    objective: `Confirm whether ${skill} is relevant to the roles you want, then choose a learning resource or project if it is.`
  }));

  // 13. Job Matches
  const jobMatches = getAllRelevantMatches(allSkillsFlat, domain);

  // 14. Recommended Roles
  const recommended_roles = jobMatches.slice(0, 3).map(j => j.name);

  // 15. Executive Summary
  const executive_summary = `The resume text suggests a ${verdictQuality(resume_score)} profile for ${domain} (${experience_level} stage). The local heuristic detected ${allSkillsFlat.length} technical skills and estimated a local score of ${resume_score}/100. Consider adding ${missing_skills.slice(0, 2).join(' and ') || 'role-specific skills'} and documenting outcomes you can verify.`;

  return {
    candidate_name: contact.candidate_name,
    email: contact.email,
    phone: contact.phone,
    links: contact.links,
    domain,
    experience_level,
    resume_score,
    ats_breakdown: {
      keyword_score,
      impact_score,
      formatting_score,
      action_verbs_score
    },
    sections_detected: sections,
    skills: allSkillsFlat,
    skills_by_category: detectedByCategory,
    missing_skills,
    recommended_roles,
    strengths,
    weaknesses,
    ats_tips,
    bullet_rewrites,
    career_suggestions: [
      `Incorporate ${missing_skills[0] || 'modern deployment tooling'} into a featured open-source repository`,
      'Add outcomes to resume bullets only when you can substantiate them',
      'Review technical interview patterns in data structures, algorithms, and system design'
    ],
    roadmap,
    jobMatches,
    executive_summary,
    suggestions: executive_summary,
    analysisDate: new Date().toISOString(),
    analysis_mode: 'local_heuristic'
  };
}

function verdictQuality(score) {
  if (score >= 85) return 'highly competitive';
  if (score >= 70) return 'solid and well-rounded';
  return 'developing';
}

function matchJobDescription(resumeSkills = [], resumeText = '', jobDescription = '', jobTitle = 'Software Engineer', company = 'Target Company') {
  const jdLower = (jobDescription || '').toLowerCase();
  const textLower = (resumeText || '').toLowerCase();
  const skillsArray = Array.isArray(resumeSkills) ? resumeSkills.map(s => String(s).toLowerCase().trim()) : [];

  // Common tech keywords bank
  const techKeywords = [
    'react', 'next.js', 'vue', 'angular', 'typescript', 'javascript', 'html', 'css', 'tailwind',
    'node.js', 'node', 'express', 'python', 'django', 'fastapi', 'java', 'spring', 'go', 'golang',
    'sql', 'postgresql', 'mysql', 'mongodb', 'redis', 'graphql', 'rest api', 'restful',
    'docker', 'kubernetes', 'aws', 'gcp', 'azure', 'ci/cd', 'github actions', 'git', 'linux',
    'microservices', 'system design', 'distributed systems', 'unit testing', 'jest', 'cypress',
    'agile', 'scrum', 'performance optimization', 'scalability', 'security', 'machine learning',
    'data structures', 'algorithms'
  ];

  const jdRequiredSkills = [];
  techKeywords.forEach(kw => {
    if (jdLower.includes(kw) && !jdRequiredSkills.includes(kw)) {
      jdRequiredSkills.push(kw);
    }
  });

  // If JD is short or didn't match many keywords, seed with reasonable skills for jobTitle
  if (jdRequiredSkills.length < 3) {
    if (/frontend|react|ui|web/i.test(jobTitle)) {
      jdRequiredSkills.push('react', 'typescript', 'javascript', 'css', 'tailwind', 'html', 'rest api');
    } else if (/backend|node|api|platform/i.test(jobTitle)) {
      jdRequiredSkills.push('node.js', 'sql', 'postgresql', 'docker', 'redis', 'rest api', 'microservices');
    } else if (/full\s*stack/i.test(jobTitle)) {
      jdRequiredSkills.push('react', 'node.js', 'typescript', 'sql', 'docker', 'rest api', 'git');
    } else if (/ai|ml|data|genai/i.test(jobTitle)) {
      jdRequiredSkills.push('python', 'machine learning', 'sql', 'docker', 'rest api', 'algorithms');
    } else {
      jdRequiredSkills.push('javascript', 'git', 'sql', 'rest api', 'agile', 'docker');
    }
  }

  const matchingSkills = [];
  const missingSkills = [];

  jdRequiredSkills.forEach(reqSkill => {
    const isMatched = skillsArray.some(s => s.includes(reqSkill) || reqSkill.includes(s)) ||
                      textLower.includes(reqSkill);
    if (isMatched) {
      matchingSkills.push(reqSkill);
    } else {
      missingSkills.push(reqSkill);
    }
  });

  const totalReq = jdRequiredSkills.length || 1;
  const matchPercentage = Math.min(96, Math.max(35, Math.round((matchingSkills.length / totalReq) * 100)));

  // Extract missing keywords
  const keywordGaps = missingSkills.slice(0, 6);

  // Recommendations
  const suggestedModifications = [
    `Emphasize experience with ${missingSkills.slice(0, 2).join(' and ') || 'cloud architecture'} in your latest work history.`,
    `Incorporate key phrases from the ${jobTitle} description directly into your skills and summary sections.`,
    `Highlight quantifiable metrics that align with ${company}'s operational goals and team scale.`
  ];

  return {
    jobTitle,
    company,
    matchPercentage,
    matchingSkills,
    missingSkills,
    keywordGaps,
    suggestedModifications,
    comparisonDate: new Date().toISOString()
  };
}

function generateCoverLetter({ candidateName = '[Your name]', skills = [], jobTitle = '[Job title]', company = '[Company]', jobDescription = '' }) {
  const primarySkills = skills?.length ? skills.slice(0, 4).join(', ') : '[relevant skills from your experience]';
  const roleFocus = jobDescription.trim()
    ? 'I am interested in the role’s responsibilities and would welcome the chance to discuss how my experience fits.'
    : 'I would welcome the chance to discuss how my experience fits the role.';

  return `Dear Hiring Team at ${company},

I am applying for the ${jobTitle} role. My resume includes experience with ${primarySkills}. [Add a relevant project or contribution from your own experience.]

${roleFocus}

Thank you for your consideration.

Sincerely,
${candidateName}

Draft note: Replace the bracketed text with details you can verify.`;
}

const INTERVIEW_QUESTIONS_BANK = {
  technical: {
    'Frontend': [
      { id: 1, question: "Explain the Virtual DOM reconciliation algorithm in React. How do keys optimize this process?", focus: "Tree diffing, fiber architecture, stability of keys" },
      { id: 2, question: "How would you optimize Core Web Vitals (specifically LCP and CLS) on a high-traffic web application?", focus: "Asset loading, image optimization, layout shift prevention, SSR/SSG" },
      { id: 3, question: "Describe how TypeScript's type system handles generics and conditional types in production codebases.", focus: "Generic constraints, infer keyword, compile-time safety" }
    ],
    'Backend': [
      { id: 1, question: "How would you design a rate limiter for a public RESTful API to handle millions of requests?", focus: "Token bucket / Leaky bucket, Redis caching, distributed synchronization" },
      { id: 2, question: "Explain database indexing in PostgreSQL. When does a B-Tree index degrade, and how do composite indexes work?", focus: "Execution plans, sequential scans, left-prefix rule" },
      { id: 3, question: "What strategies do you employ to prevent race conditions and ensure idempotency in distributed microservices?", focus: "Idempotency keys, database transactions, distributed locks" }
    ],
    'Full Stack': [
      { id: 1, question: "Walk through end-to-end authentication using JWT and Refresh Tokens with secure HTTP-only cookies.", focus: "CSRF, XSS prevention, rotation strategies, token revocation" },
      { id: 2, question: "How do you decide between Client-Side Rendering, Server-Side Rendering, and Incremental Static Regeneration?", focus: "SEO, TTFB, caching dynamics, personalized user data" },
      { id: 3, question: "Describe how you monitor and debug an unexpected memory leak spanning both frontend and backend services.", focus: "Heap snapshots, garbage collection, event listener leaks, APM tools" }
    ]
  },
  behavioral: [
    { id: 1, question: "Tell me about a time you had a technical disagreement with a teammate or lead. How did you resolve it?", focus: "Empathy, objective data/benchmarks, team alignment, constructive compromise" },
    { id: 2, question: "Describe a project where you faced tight deadlines and unexpected scope creep. How did you prioritize?", focus: "Trade-off analysis, transparent stakeholder communication, MVP delivery" },
    { id: 3, question: "Give an example of a failure or major outage you were involved in. What did you learn and implement to prevent recurrence?", focus: "Ownership, blameless post-mortem, automated guardrails" }
  ],
  system_design: [
    { id: 1, question: "Design a URL shortening service like TinyURL with high availability and low latency read operations.", focus: "Base62 encoding, caching tier (Redis), database partitioning, collisions" },
    { id: 2, question: "Design an active notification system that dispatches push, email, and SMS notifications at scale.", focus: "Message queues (Kafka/RabbitMQ), rate limiting per provider, worker pools" }
  ]
};

function generateInterviewQuestion({ role = 'Full Stack Developer', category = 'technical', questionIndex = 0 }) {
  let cat = (category || 'technical').toLowerCase();
  if (!['technical', 'behavioral', 'system_design'].includes(cat)) cat = 'technical';

  let list = [];
  if (cat === 'technical') {
    const roleKey = /frontend/i.test(role) ? 'Frontend' : /backend/i.test(role) ? 'Backend' : 'Full Stack';
    list = INTERVIEW_QUESTIONS_BANK.technical[roleKey] || INTERVIEW_QUESTIONS_BANK.technical['Full Stack'];
  } else if (cat === 'system_design') {
    list = INTERVIEW_QUESTIONS_BANK.system_design;
  } else {
    list = INTERVIEW_QUESTIONS_BANK.behavioral;
  }

  const selected = list[questionIndex % list.length] || list[0];
  return {
    category: cat,
    role,
    question: selected.question,
    focusAreas: selected.focus,
    totalQuestions: list.length,
    questionNumber: (questionIndex % list.length) + 1
  };
}

function evaluateInterviewAnswer({ question = '', answer = '', role = 'Software Engineer', category = 'technical' }) {
  const ans = (answer || '').trim();
  const wordCount = ans.split(/\s+/).filter(Boolean).length;

  let relevance = 60;
  let clarity = 60;
  let technicalCorrectness = 60;
  let completeness = 60;

  if (wordCount > 30) {
    relevance += 15;
    clarity += 15;
    completeness += 15;
    technicalCorrectness += 15;
  }
  if (wordCount > 80) {
    relevance += 10;
    clarity += 10;
    completeness += 15;
    technicalCorrectness += 10;
  }
  if (/because|for example|measured by|specifically|resulted in|impact/i.test(ans)) {
    clarity += 10;
    completeness += 5;
  }
  if (/architecture|performance|scale|latency|security|cache|test|database|react|node/i.test(ans)) {
    technicalCorrectness += 10;
  }

  relevance = Math.min(95, relevance);
  clarity = Math.min(95, clarity);
  technicalCorrectness = Math.min(95, technicalCorrectness);
  completeness = Math.min(95, completeness);

  const overallScore = Math.round((relevance + clarity + technicalCorrectness + completeness) / 4);

  const strengths = [];
  const improvements = [];

  if (wordCount > 40) strengths.push("Articulated key points with reasonable context and depth.");
  if (/for example|specifically|such as/i.test(ans)) strengths.push("Provided concrete examples to ground the explanation.");
  if (strengths.length === 0) strengths.push("Directly addressed the core premise of the question.");

  if (wordCount < 50) improvements.push("Elaborate on specific trade-offs and edge cases.");
  if (!/\b(\d+|%|ms|users|scale)\b/.test(ans)) improvements.push("Incorporate quantifiable metrics or scale benchmarks.");
  improvements.push("Structure using the STAR method (Situation, Task, Action, Result) for maximum hiring manager impact.");

  const modelAnswer = `Start with a concise thesis, explain the objective and trade-offs, then describe an example from your own experience. Include only results you can verify. You can structure the result as: "This changed [measured outcome] by [verified amount] for [scope]." Conclude with lessons learned or monitoring you used.`;

  return {
    question,
    overallScore,
    metrics: {
      relevance,
      clarity,
      technicalCorrectness,
      completeness
    },
    strengths,
    improvements,
    modelAnswer,
    evaluatedAt: new Date().toISOString()
  };
}

function improveBullet({ bullet = '', targetRole = 'Software Engineer' }) {
  const original = (bullet || '').trim();
  if (!original) {
    return {
      original: '',
      critique: 'No bullet point provided.',
      improved: 'Add the action you took, the scope of the work, and an outcome or metric you can verify.'
    };
  }

  const actionLed = original.replace(/^(worked on|helped with|responsible for|built|did|made)\s*/i, '');
  const improved = `${actionLed.charAt(0).toUpperCase()}${actionLed.slice(1).replace(/[.\s]+$/, '')} [add a verified outcome or metric].`;

  return {
    original,
    critique: `Use a clear action verb for the ${targetRole} role and add only outcomes or metrics you can verify.`,
    improved
  };
}

function generateSummary({ skills = [], experienceLevel = 'Mid', domain = 'Software Engineering', targetRole = 'Full Stack Engineer' }) {
  const topSkills = skills.slice(0, 5).join(', ') || '[add your relevant skills]';
  return `${experienceLevel}-level ${targetRole || domain} with skills including ${topSkills}. Interested in opportunities focused on ${domain}. Add specific achievements that reflect your own experience.`;
}

module.exports = { 
  analyzeResume, 
  matchJobDescription, 
  generateCoverLetter, 
  generateInterviewQuestion, 
  evaluateInterviewAnswer, 
  improveBullet, 
  generateSummary 
};
