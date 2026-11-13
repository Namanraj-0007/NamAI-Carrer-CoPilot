const fs = require('fs');
const path = require('path');

const jobsData = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/jobs.json'), 'utf8'));

// Flexible skill matching (handles aliases, punctuation, casing)
function skillMatches(resumeSkillsSet, targetSkill) {
  const target = targetSkill.toLowerCase().trim();
  if (resumeSkillsSet.has(target)) return true;

  for (const skill of resumeSkillsSet) {
    if (skill === target) return true;
    const sClean = skill.replace(/[\.\s\-_]/g, '');
    const tClean = target.replace(/[\.\s\-_]/g, '');
    if (sClean === tClean) return true;
    if (target === 'javascript' && (skill === 'js' || skill === 'ecmascript')) return true;
    if (target === 'js' && skill === 'javascript') return true;
    if (target === 'typescript' && skill === 'ts') return true;
    if (target === 'ts' && skill === 'typescript') return true;
    if (target === 'k8s' && skill === 'kubernetes') return true;
    if (target === 'kubernetes' && skill === 'k8s') return true;
    if (target === 'node' && (skill === 'node.js' || skill === 'nodejs')) return true;
    if (target === 'nextjs' && (skill === 'next.js' || skill === 'next')) return true;
    if (target === 'ci cd' && (skill === 'cicd' || skill === 'ci/cd')) return true;
    if (sClean.length > 2 && tClean.length > 2 && (sClean.includes(tClean) || tClean.includes(sClean))) return true;
  }
  return false;
}

function calculateRoleMatch(resumeSkills, requiredSkills = [], niceToHaveSkills = []) {
  const resumeSet = new Set((resumeSkills || []).map(s => String(s).toLowerCase().trim()));
  if (resumeSet.size === 0) return 0;

  const reqMatched = requiredSkills.filter(req => skillMatches(resumeSet, req)).length;
  const niceMatched = niceToHaveSkills.filter(nice => skillMatches(resumeSet, nice)).length;

  const totalReq = Math.max(requiredSkills.length, 1);
  const totalNice = niceToHaveSkills.length;

  // 85% weight on required skills, 15% weight on nice-to-have bonus
  const reqScore = (reqMatched / totalReq) * 85;
  const niceScore = totalNice > 0 ? (niceMatched / totalNice) * 15 : (reqMatched === totalReq ? 15 : 0);

  return Math.min(100, Math.round(reqScore + niceScore));
}

function calculateOverlap(resumeSkills, requiredSkills) {
  return calculateRoleMatch(resumeSkills, requiredSkills, []);
}

function getDomainMatches(domain, resumeSkills, threshold = 35) {
  const domainRoles = jobsData.domains[domain]?.roles || [];
  return domainRoles
    .map(role => {
      const match = calculateRoleMatch(
        resumeSkills, 
        role.required_skills || [], 
        role.nice_to_have || []
      );
      return {
        ...role,
        name: role.name,
        role: role.name, // Ensure both role and name properties exist
        match
      };
    })
    .filter(role => role.match >= threshold)
    .sort((a, b) => b.match - a.match);
}

function getAllRelevantMatches(resumeSkills, detectedDomain, otherDomainsThreshold = 25) {
  let primaryMatches = getDomainMatches(detectedDomain, resumeSkills, 25);
  if (primaryMatches.length === 0) {
    primaryMatches = getDomainMatches(detectedDomain, resumeSkills, 0).slice(0, 2);
  }
  const secondaryMatches = Object.keys(jobsData.domains)
    .filter(d => d !== detectedDomain)
    .flatMap(domain => getDomainMatches(domain, resumeSkills, otherDomainsThreshold))
    .slice(0, 3);
  
  const all = [...primaryMatches, ...secondaryMatches].sort((a, b) => b.match - a.match);
  return all.slice(0, 6);
}

module.exports = { getDomainMatches, getAllRelevantMatches, calculateOverlap, calculateRoleMatch };
