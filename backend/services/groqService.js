const OpenAI = require('openai');
const { getAllRelevantMatches } = require('./jobMatcher');

let groq;

async function getAPIKey() {
  const key = process.env.GROQ_API_KEY;
  if (!key || key === 'your_groq_key_here') return null;
  return key;
}

const ANALYSIS_PROMPT = `
You are **AI Career Copilot**, an expert resume analyst and technical hiring director.

Analyze the resume text provided below and return ONLY valid JSON matching this exact structure:

{
  "candidate_name": "Full Name",
  "email": "email@example.com",
  "phone": "+1 234 567 8900",
  "links": ["github.com/...", "linkedin.com/in/..."],
  "domain": "Full Stack Development",
  "experience_level": "Mid",
  "resume_score": 85,
  "ats_breakdown": {
    "keyword_score": 88,
    "impact_score": 75,
    "formatting_score": 92,
    "action_verbs_score": 80
  },
  "sections_detected": {
    "contact_info": true,
    "summary": true,
    "experience": true,
    "education": true,
    "skills": true,
    "projects": true,
    "certifications": false
  },
  "skills": ["react", "typescript", "node.js", "postgresql", "docker"],
  "skills_by_category": {
    "Frontend": ["React", "TypeScript"],
    "Backend": ["Node.js", "PostgreSQL"],
    "Cloud & DevOps": ["Docker"]
  },
  "missing_skills": ["kubernetes", "redis", "ci/cd"],
  "recommended_roles": ["Full Stack Engineer", "Senior Frontend Engineer"],
  "strengths": [
    "Strong modern web stack with React, TypeScript, and Node.js",
    "Quantified achievements in performance optimization and bundle reduction"
  ],
  "weaknesses": [
    "Could add more explicit mentions of automated CI/CD pipeline authoring",
    "Needs more quantified impact metrics across legacy projects"
  ],
  "ats_tips": [
    "Use standard section headers (Experience, Skills, Education) so automated parsers index accurately",
    "Ensure high-impact target keywords appear naturally in both skills and work experience"
  ],
  "bullet_rewrites": [
    {
      "original": "Actual bullet point quote from the resume that could be improved",
      "critique": "Specific diagnostic flaw (e.g. passive phrasing, missing quantifiable outcome)",
      "improved": "Accomplished [X] as measured by [Y] by doing [Z] with quantified metric"
    }
  ],
  "career_suggestions": [
    "Build a production microservice incorporating Redis caching and Dockerized deployments",
    "Contribute to open-source repositories to demonstrate code collaboration"
  ],
  "roadmap": [
    "Week 1: Master Redis caching strategies and distributed sessions",
    "Week 2: Implement automated CI/CD workflows with GitHub Actions",
    "Week 3: Deep dive into Kubernetes container orchestration fundamentals",
    "Week 4: Refine STAR-format resume bullet points and practice technical system design"
  ],
  "executive_summary": "Comprehensive 2-sentence diagnostic assessment of the candidate's market readiness and primary priorities."
}

Resume Text:
{{TEXT}}
`;

async function analyzeResume(resumeText) {
  const apiKey = await getAPIKey();
  if (apiKey) {
    try {
      if (!groq) {
        groq = new OpenAI({
          apiKey,
          baseURL: 'https://api.groq.com/openai/v1',
        });
      }
      const prompt = ANALYSIS_PROMPT.replace('{{TEXT}}', (resumeText || '').substring(0, 16000));
      const model = process.env.GROQ_MODEL || "llama-3.3-70b-versatile";
      const completion = await groq.chat.completions.create({
        model,
        messages: [{ role: "user", content: prompt }],
        temperature: 0.1,
      });

      let content = completion.choices[0].message.content.trim();
      const firstBrace = content.indexOf('{');
      const lastBrace = content.lastIndexOf('}');
      if (firstBrace !== -1 && lastBrace !== -1) {
        content = content.substring(firstBrace, lastBrace + 1);
      } else {
        content = content.replace(/```json|```/g, '').trim();
      }

      const analysis = JSON.parse(content);
      analysis.skills = Array.isArray(analysis.skills) ? analysis.skills : [];
      analysis.jobMatches = getAllRelevantMatches(analysis.skills, analysis.domain);
      analysis.suggestions = analysis.executive_summary || analysis.suggestions;
      return analysis;
    } catch (error) {
      console.error('Groq analysis failed, falling back to local heuristic engine:', error.message);
    }
  }

  const fallbackResult = require('./mockFallback').analyzeResume(resumeText);
  if (!fallbackResult.jobMatches || fallbackResult.jobMatches.length === 0) {
    fallbackResult.jobMatches = getAllRelevantMatches(fallbackResult.skills, fallbackResult.domain);
  }
  return fallbackResult;
}

const CHAT_SYSTEM_PROMPT = `You are AI Career Copilot, an expert tech resume reviewer and career mentor.
Always provide encouraging, concise, actionable advice.
Use clear Markdown headings (e.g., ### Key Insights, ### Action Steps).
Keep responses focused, relevant to tech roles, and between 150-250 words.`;

async function chatResponse(message, resumeAnalysis, conversationHistory = []) {
  const apiKey = await getAPIKey();
  if (apiKey) {
    try {
      if (!groq) {
        groq = new OpenAI({
          apiKey,
          baseURL: 'https://api.groq.com/openai/v1',
        });
      }

      const messages = [
        { role: "system", content: CHAT_SYSTEM_PROMPT }
      ];

      if (resumeAnalysis) {
        messages.push({
          role: "system",
          content: `Candidate Context: Name: ${resumeAnalysis.candidate_name || 'Candidate'}, Domain: ${resumeAnalysis.domain || 'N/A'}, ATS Score: ${resumeAnalysis.resume_score || 'N/A'}, Skills: ${(resumeAnalysis.skills || []).join(', ')}, Missing Skills: ${(resumeAnalysis.missing_skills || []).join(', ')}`
        });
      }

      if (Array.isArray(conversationHistory)) {
        for (const msg of conversationHistory.slice(-6)) {
          if (msg && msg.role && msg.content) {
            messages.push({
              role: msg.role === 'assistant' ? 'assistant' : 'user',
              content: String(msg.content)
            });
          }
        }
      }

      messages.push({ role: "user", content: message });

      const model = process.env.GROQ_CHAT_MODEL || "llama-3.1-8b-instant";
      const completion = await groq.chat.completions.create({
        model,
        messages,
        temperature: 0.7,
        max_tokens: 1000,
      });

      return { role: 'assistant', content: completion.choices[0].message.content.trim() };
    } catch (error) {
      console.error('Groq chat failed, falling back to local assistant:', error.message);
    }
  }

  // Smart fallback response
  let fallback = `### AI Career Copilot Insights\n\n`;
  if (resumeAnalysis) {
    fallback += `**Resume Status**: Analyzed for **${resumeAnalysis.candidate_name || 'Candidate'}** in **${resumeAnalysis.domain || 'Software Development'}** (${resumeAnalysis.resume_score || 70}/100).\n\n`;
    if (resumeAnalysis.missing_skills?.length) {
      fallback += `**Recommended Priority**: Bridge skill gaps in **${resumeAnalysis.missing_skills.join(', ')}**.\n\n`;
    }
    fallback += `**Actionable Next Steps**:\n1. Update project descriptions with STAR metrics (e.g., "Reduced response latency by 35%").\n2. Add keywords matching the target job description to your Skills section.\n3. Build a portfolio project showcasing modern best practices.`;
  } else {
    fallback += `Upload your resume to get personalized advice, bullet rewrites, and role-matching guidance!\n\n**General Best Practices**:\n- Quantify achievements (users, revenue, time saved)\n- Highlight relevant keywords for automated ATS scanners\n- Keep bullet points focused on impact rather than daily duties.`;
  }

  return { role: 'assistant', content: fallback };
}

module.exports = { analyzeResume, chatResponse };
