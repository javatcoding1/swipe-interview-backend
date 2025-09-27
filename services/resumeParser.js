// backend/services/resumeParser.js (CommonJS + dynamic import for ESM package)
const fs = require('fs').promises;
const pdfParse = require('pdf-parse');
const mammoth = require('mammoth');

const MODEL_ID = 'gemini-2.5-flash';

const apiKey = process.env.GEMINI_API_KEY;
let _ai = null;
let _genaiMod = null;

async function getAI() {
  if (_ai) return _ai;
  if (!apiKey) {
    console.warn('[ResumeParser] No GEMINI_API_KEY — skipping LLM refine.');
    return null;
  }
  _genaiMod = await import('@google/genai'); // <-- key fix
  const { GoogleGenAI } = _genaiMod;
  _ai = new GoogleGenAI({ apiKey, apiVersion: 'v1' });
  return _ai;
}

/* --- Text extraction --- */
async function parsePdf(fullPath) {
  const buf = await fs.readFile(fullPath);
  const { text } = await pdfParse(buf);
  return text || '';
}
async function parseDocx(fullPath) {
  const buf = await fs.readFile(fullPath);
  const { value } = await mammoth.extractRawText({ buffer: buf });
  return value || '';
}

/* --- Heuristic first pass --- */
function extractFieldsHeuristic(text) {
  const emailMatch = text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  const phoneMatch = text
    .replace(/[^\d+()\-\s]/g, '')
    .match(/(\+?\d{1,3}[-.\s()]*)?(\d[-.\s()]*){10,12}/);

  const lines = text.split('\n').map(s => s.trim()).filter(Boolean).slice(0, 8);
  let likelyName = '';
  for (const L of lines) {
    const words = L.split(/\s+/);
    const looksLikeName =
      words.length >= 2 &&
      words.length <= 5 &&
      /^[A-Z][a-zA-Z'.-]*$/.test(words[0]) &&
      /^[A-Z][a-zA-Z'.-]*$/.test(words[1]);
    if (looksLikeName && L.length <= 60) { likelyName = L; break; }
  }

  return {
    name: likelyName || '',
    email: emailMatch?.[0] || '',
    phone: phoneMatch?.[0]?.replace(/\s+/g, ' ').trim() || '',
    skills: extractSkillsHeuristic(text),
    experience: extractExperienceHeuristic(text),
    education: extractEducationHeuristic(text),
    certifications: [],
    summary: extractSummaryHeuristic(text),
    location: extractLocationHeuristic(text)
  };
}

function extractSkillsHeuristic(text) {
  // Basic skill extraction from common technical terms
  const skillKeywords = [
    'javascript', 'python', 'java', 'react', 'node', 'angular', 'vue', 
    'html', 'css', 'sql', 'mongodb', 'postgresql', 'aws', 'azure', 'docker',
    'kubernetes', 'git', 'typescript', 'c++', 'c#', 'php', 'ruby', 'swift',
    'golang', 'rust', 'scala', 'kotlin', 'flutter', 'django', 'flask',
    'spring', 'express', 'nestjs', 'graphql', 'rest', 'api', 'microservices'
  ];
  
  const textLower = text.toLowerCase();
  const foundSkills = [];
  
  for (const skill of skillKeywords) {
    if (textLower.includes(skill) || textLower.includes(skill.replace('js', ''))) {
      // Capitalize first letter for display
      foundSkills.push(skill.charAt(0).toUpperCase() + skill.slice(1));
    }
  }
  
  return [...new Set(foundSkills)].slice(0, 6); // Remove duplicates and limit to 6
}

function extractExperienceHeuristic(text) {
  const lines = text.split('\n').map(s => s.trim()).filter(Boolean);
  const experience = [];
  
  // Look for common experience patterns
  const experiencePatterns = [
    /^(.*?)\s*[-–—]\s*(.*?)\s*[-–—]\s*(\d{4}.*?)$/,
    /^(.*?)\s*at\s*(.*?)\s*\((.*?)\)$/i,
    /^(.*?),\s*(.*?)\s*[-–—]\s*(\d{4}.*?)$/
  ];
  
  for (const line of lines.slice(0, 50)) { // Check first 50 lines
    for (const pattern of experiencePatterns) {
      const match = line.match(pattern);
      if (match && experience.length < 5) {
        experience.push({
          role: match[1]?.trim() || '',
          company: match[2]?.trim() || '',
          duration: match[3]?.trim() || ''
        });
        break;
      }
    }
  }
  
  return experience;
}

function extractEducationHeuristic(text) {
  const lines = text.split('\n').map(s => s.trim()).filter(Boolean);
  const education = [];
  
  const degreeKeywords = ['bachelor', 'master', 'phd', 'degree', 'diploma', 'certificate', 'bs', 'ms', 'ba', 'ma'];
  const schoolKeywords = ['university', 'college', 'institute', 'school'];
  
  for (const line of lines) {
    const lowerLine = line.toLowerCase();
    const hasDegree = degreeKeywords.some(keyword => lowerLine.includes(keyword));
    const hasSchool = schoolKeywords.some(keyword => lowerLine.includes(keyword));
    
    if ((hasDegree || hasSchool) && education.length < 3) {
      const yearMatch = line.match(/(\d{4})/);
      education.push({
        degree: hasDegree ? line : '',
        school: hasSchool ? line : '',
        year: yearMatch?.[1] || ''
      });
    }
  }
  
  return education;
}

function extractSummaryHeuristic(text) {
  const lines = text.split('\n').map(s => s.trim()).filter(Boolean);
  
  // Look for summary sections
  const summaryKeywords = ['summary', 'objective', 'profile', 'about'];
  
  for (let i = 0; i < lines.length - 1; i++) {
    const line = lines[i].toLowerCase();
    if (summaryKeywords.some(keyword => line.includes(keyword))) {
      // Take next few lines as summary
      const summaryLines = [];
      for (let j = i + 1; j < Math.min(i + 5, lines.length); j++) {
        if (lines[j].length > 20 && !lines[j].includes('@')) {
          summaryLines.push(lines[j]);
        }
      }
      return summaryLines.join(' ').slice(0, 300);
    }
  }
  
  return '';
}

function extractLocationHeuristic(text) {
  // Look for location patterns
  const locationPatterns = [
    /([A-Z][a-z]+,\s*[A-Z]{2})/g, // City, State
    /([A-Z][a-z]+,\s*[A-Z][a-z]+)/g, // City, Country
    /(\d{5})/g // Zip code
  ];
  
  for (const pattern of locationPatterns) {
    const match = text.match(pattern);
    if (match) {
      return match[0];
    }
  }
  
  return '';
}

/* --- Optional LLM refine --- */
async function refineWithLLM(text, seed = {}) {
  const ai = await getAI();
  if (!ai) return { ...seed, _llm_used: false };

    const prompt = `
From this resume/CV text, extract comprehensive candidate information:

- name (full candidate name)
- email
- phone (include country code if present)
- skills (array of technical skills, tools, programming languages)
- experience (array of work experience entries with company, role, duration)
- education (array of education entries with degree, school, year)
- certifications (array of certifications/licenses)
- summary (brief professional summary if present)
- location (current location/address if mentioned)

Return strict JSON (no backticks), e.g.:
{
  "name":"John Doe",
  "email":"john@example.com",
  "phone":"+1-555-0123",
  "skills":["JavaScript","React","Node.js"],
  "experience":[{"company":"TechCorp","role":"Software Engineer","duration":"2022-Present"}],
  "education":[{"degree":"BS Computer Science","school":"University of Tech","year":"2022"}],
  "certifications":["AWS Certified Developer"],
  "summary":"Experienced software engineer...",
  "location":"San Francisco, CA"
}

If a field is unknown, set it to "" (empty string) for strings or [] (empty array) for arrays.

Resume text:
${text.slice(0, 12000)}
`.trim();

  try {
    const resp = await ai.models.generateContent({ model: MODEL_ID, contents: prompt });
    const raw = (resp.text || '').replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(raw);
    return {
      name: parsed.name ?? seed.name ?? '',
      email: parsed.email ?? seed.email ?? '',
      phone: parsed.phone ?? seed.phone ?? '',
      skills: parsed.skills ?? seed.skills ?? [],
      experience: parsed.experience ?? [],
      education: parsed.education ?? [],
      certifications: parsed.certifications ?? [],
      summary: parsed.summary ?? '',
      location: parsed.location ?? '',
      _llm_used: true
    };
  } catch (e) {
    console.warn('[ResumeParser] LLM refine failed:', e?.message || e);
    return { 
      ...seed, 
      experience: [],
      education: [],
      certifications: [],
      summary: '',
      location: '',
      _llm_used: false 
    };
  }
}

/* --- Public helper --- */
async function extractResumeFields({ fullPath, mimetype, forceLLM = false }) {
  const isPdf = mimetype === 'application/pdf';
  const isDocx = mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  if (!isPdf && !isDocx) throw new Error('Only PDF or DOCX allowed');

  const text = isPdf ? await parsePdf(fullPath) : await parseDocx(fullPath);

  const fast = extractFieldsHeuristic(text);
  const missing = !fast.name || !fast.email || !fast.phone;

  if (forceLLM || missing) {
    const refined = await refineWithLLM(text, fast);
    return { text, extracted: refined };
  }
  return { 
    text, 
    extracted: { 
      ...fast, 
      skills: fast.skills || [], 
      experience: fast.experience || [],
      education: fast.education || [],
      certifications: fast.certifications || [],
      summary: fast.summary || '',
      location: fast.location || '',
      _llm_used: false 
    } 
  };
}

module.exports = {
  parsePdf,
  parseDocx,
  extractFieldsHeuristic,
  extractResumeFields
};
