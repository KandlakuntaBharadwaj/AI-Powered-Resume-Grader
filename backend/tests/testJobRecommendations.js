const { normalizeAnalysisOutput, normalizeJobRecommendations } = require('../services/aiService');
const { processDomainKeywords, detectDomains } = require('../services/keywordService');

let passCount = 0;
let failCount = 0;

const assert = (condition, testName) => {
  if (condition) {
    console.log(`  PASS: ${testName}`);
    passCount++;
  } else {
    console.error(`  FAIL: ${testName}`);
    failCount++;
  }
};

console.log('=== RUNNING DYNAMIC JOB RECOMMENDATION & DOMAIN TESTS ===\n');

// -------------------------------------------------------------
// Test 1: Entry-Level / Fresher MERN Resume (Seniority Guard & Equivalency)
// -------------------------------------------------------------
console.log('Test 1: Entry-Level / Fresher Resume Validation');
const fresherResume = `
Bharadwaj K
B.Tech in Computer Science and Engineering (2022 - 2026)
Internship: Software Engineering Intern at TechCorp (May 2025 - July 2025)
Skills: JavaScript, ReactJS, Node.js, Express.js, MongoDB, Postgres, Git, REST APIs
Projects:
- Built AI-Powered Resume Grader using React.js, Node.js, MongoDB, and JWT authentication.
- Created Task Tracker web app with PostgreSQL and Express.js.
`;

const processedFresher = processDomainKeywords(fresherResume, '', [], []);
const rawFresherAI = {
  score: 82,
  candidateProfile: {
    experienceLevel: 'Entry-Level / Fresher',
    primaryFocus: 'Full-stack JavaScript web development using MERN and PostgreSQL.',
    strongestSkillCombinations: ['React.js + Node.js + Express.js', 'MongoDB + PostgreSQL'],
  },
  jobRecommendations: [
    {
      roleTitle: 'Senior Backend Engineer',
      experienceLevelFit: 'Senior',
      skillMatchPercentage: 76,
      reasoning: 'Strong Node.js, Express.js, and PostgreSQL project experience.',
      matchedEvidence: ['Node.js', 'Express.js', 'PostgreSQL'],
      missingSkills: ['React', 'Docker', 'Redis'],
    },
    {
      roleTitle: 'Engineering Manager',
      experienceLevelFit: 'Senior',
      skillMatchPercentage: 50,
      reasoning: 'Some project experience.',
      matchedEvidence: ['Git'],
      missingSkills: ['People Management'],
    },
    {
      roleTitle: 'Full Stack Developer',
      experienceLevelFit: 'Entry-Level',
      skillMatchPercentage: 88,
      reasoning: 'Demonstrated ReactJS, Node.js, Express.js, MongoDB, and JWT skills across academic and internship projects.',
      matchedEvidence: ['ReactJS', 'Node.js', 'MongoDB', 'JWT', 'NonExistentQuantumSkill'],
      missingSkills: ['TypeScript', 'Docker', 'Postgres'],
    },
  ],
};

const fresherResult = normalizeAnalysisOutput(rawFresherAI, fresherResume, '');
assert(fresherResult.jobRecommendations.length === 2, 'Excludes senior-only executive/management role (Engineering Manager)');
assert(fresherResult.jobRecommendations[0].roleTitle === 'Full Stack Developer', 'Ranks highest skill-match role first (88% before 76%)');
assert(fresherResult.jobRecommendations[1].roleTitle === 'Backend Engineer', 'Strips Senior prefix for entry-level candidate');
assert(fresherResult.jobRecommendations[1].experienceLevelFit === 'Entry-Level / Junior', 'Adjusts experienceLevelFit for beginner candidate');
assert(!fresherResult.jobRecommendations[0].missingSkills.includes('Postgres'), 'Filters out Postgres from missingSkills when PostgreSQL is already in resume');
assert(!fresherResult.jobRecommendations[1].missingSkills.includes('React'), 'Filters out React from missingSkills when ReactJS is already in resume');
assert(!fresherResult.jobRecommendations[0].matchedEvidence.includes('NonExistentQuantumSkill'), 'Filters out ungrounded/fabricated evidence items');

// -------------------------------------------------------------
// Test 2: Domain Detection Purity (Data Science, Cybersecurity, ECE with B.Tech CSE / Linux / Python)
// -------------------------------------------------------------
console.log('\nTest 2: Domain Detection Purity Across Branches');
const dsResume = `
Ananya R
B.Tech in Computer Science and Engineering
Skills: Python, SQL, Pandas, NumPy, Matplotlib, Seaborn, Power BI, Tableau, Excel, Statistics, EDA
Projects: Built a retail churn prediction and sales dashboard using Power BI, Pandas, and Regression.
`;
const dsDomains = detectDomains(dsResume, '');
assert(dsDomains.has('DATA_SCIENCE') && !dsDomains.has('CSE'), 'Data Science candidate with B.Tech CSE detects DATA_SCIENCE without leaking CSE web dev');

const cyberResume = `
Rohan V
B.Tech in Computer Science and Engineering
Skills: Python, Linux, Computer Networks, Wireshark, Nmap, Kali Linux, OWASP, SIEM, SOC, Penetration Testing
Projects: Performed VAPT web vulnerability scanning and SIEM log correlation in SOC lab.
`;
const cyberDomains = detectDomains(cyberResume, '');
assert(cyberDomains.has('CYBERSECURITY') && !cyberDomains.has('CSE'), 'Cybersecurity candidate with B.Tech CSE detects CYBERSECURITY without leaking CSE web dev');

const eceResume = `
Karthik M
B.Tech in Electronics and Communication Engineering (ECE)
Skills: C, C++, Python, Linux, Embedded Systems, Microcontrollers, Arduino, ESP32, Verilog, VHDL, FPGA, PCB Design, MATLAB
Projects: Designed an FPGA UART controller in Verilog and an IoT sensor node on ESP32.
`;
const eceDomains = detectDomains(eceResume, '');
assert(eceDomains.has('ECE') && !eceDomains.has('CSE'), 'ECE candidate with C/C++/Python/Linux detects ECE without leaking CSE web dev');

// -------------------------------------------------------------
// Test 3: Evidence Consistency Guard Against Generic SWE Hallucinations
// -------------------------------------------------------------
console.log('\nTest 3: Rejects Generic Frontend/Backend/Java Hallucinations on Non-SWE Resumes');
const processedCyber = processDomainKeywords(cyberResume, '', [], []);
const hallucinatedCyberAI = {
  score: 79,
  candidateProfile: {
    experienceLevel: 'Entry-Level / Fresher',
    primaryFocus: 'SOC monitoring, vulnerability assessment, and penetration testing.',
    strongestSkillCombinations: ['Wireshark + Nmap + Kali Linux', 'SIEM + SOC + OWASP'],
  },
  jobRecommendations: [
    {
      roleTitle: 'SOC Analyst',
      experienceLevelFit: 'Entry-Level',
      skillMatchPercentage: 86,
      reasoning: 'Hands-on SIEM log correlation, Wireshark packet inspection, and SOC lab experience.',
      matchedEvidence: ['SIEM', 'SOC', 'Wireshark'],
      missingSkills: ['Splunk', 'Incident Response'],
    },
    {
      roleTitle: 'Java Developer',
      experienceLevelFit: 'Entry-Level',
      skillMatchPercentage: 60,
      reasoning: 'General programming background.',
      matchedEvidence: ['Python'],
      missingSkills: ['Spring Boot'],
    },
    {
      roleTitle: 'Frontend Developer',
      experienceLevelFit: 'Entry-Level',
      skillMatchPercentage: 55,
      reasoning: 'Technical graduate.',
      matchedEvidence: ['Linux'],
      missingSkills: ['React.js'],
    },
    {
      roleTitle: 'Backend Developer',
      experienceLevelFit: 'Entry-Level',
      skillMatchPercentage: 52,
      reasoning: 'Linux and networking skills.',
      matchedEvidence: ['Linux'],
      missingSkills: ['Node.js'],
    },
  ],
};

const cyberRecResult = normalizeJobRecommendations(hallucinatedCyberAI, cyberResume, processedCyber);
assert(cyberRecResult.jobRecommendations.length === 1, 'Filters out hallucinated Java/Frontend/Backend Developer roles when unsupported by resume');
assert(cyberRecResult.jobRecommendations[0].roleTitle === 'SOC Analyst', 'Preserves authentic Cybersecurity role (SOC Analyst)');

// -------------------------------------------------------------
// Test 4: Senior ML Engineer Resume (Allows Senior Roles)
// -------------------------------------------------------------
console.log('\nTest 4: Senior ML Engineer Resume');
const seniorMLResume = `
Jane Doe
6+ years of experience as Senior Machine Learning Engineer.
Skills: Python, PyTorch, TensorFlow, LLM, RAG, NLP, Docker, Kubernetes, AWS.
Experience:
Senior Machine Learning Engineer at AI Labs (2021 - Present)
Machine Learning Engineer at DataCorp (2019 - 2021)
`;

const processedML = processDomainKeywords(seniorMLResume, '', [], []);
const rawMLAI = {
  score: 91,
  candidateProfile: {
    experienceLevel: 'Senior',
    primaryFocus: 'Production LLM, RAG, and deep learning systems architecture with 6+ years of experience.',
    strongestSkillCombinations: ['Python + PyTorch + LLM', 'RAG + Kubernetes + AWS'],
  },
  jobRecommendations: [
    {
      roleTitle: 'Senior Machine Learning Engineer',
      experienceLevelFit: 'Senior',
      skillMatchPercentage: 94,
      reasoning: '6+ years of industry ML experience with PyTorch, TensorFlow, LLM, and AWS.',
      matchedEvidence: ['PyTorch', 'TensorFlow', 'LLM', 'AWS'],
      missingSkills: ['MLflow'],
    },
  ],
};

const mlResult = normalizeJobRecommendations(rawMLAI, seniorMLResume, processedML);
assert(mlResult.jobRecommendations.length === 1, 'Retains ML recommendation');
assert(mlResult.jobRecommendations[0].roleTitle === 'Senior Machine Learning Engineer', 'Preserves Senior title when candidate actually has 6+ years senior experience');
assert(mlResult.candidateProfile.experienceLevel === 'Senior', 'Preserves Senior candidate profile level');

// -------------------------------------------------------------
// Test 5: Sparse / Insufficient Resume Content (No Static Defaults)
// -------------------------------------------------------------
console.log('\nTest 5: Sparse Resume (No Static Fallback Roles)');
const sparseResume = 'John Smith\nEmail: john@example.com';
const processedSparse = processDomainKeywords(sparseResume, '', [], []);
const sparseResult = normalizeJobRecommendations({ score: 25 }, sparseResume, processedSparse);
assert(Array.isArray(sparseResult.jobRecommendations) && sparseResult.jobRecommendations.length === 0, 'Returns 0 recommendations instead of static/predefined defaults when resume lacks evidence');

console.log(`\n========================================`);
console.log(`TEST RESULTS: ${passCount} PASSED, ${failCount} FAILED`);
console.log(`========================================\n`);

if (failCount > 0) {
  process.exit(1);
}
