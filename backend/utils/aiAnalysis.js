const Groq = require('groq-sdk');

const client = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

/**
 * ─────────────────────────────────────────────────────────────
 * AI CALL WITH RETRIES
 * ─────────────────────────────────────────────────────────────
 */
const callAI = async (
  prompt,
  maxTokens = 1800,
  retries = 3
) => {
  for (let i = 0; i < retries; i++) {
    try {
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(
          () => reject(new Error('AI request timeout')),
          30000
        )
      );

      const responsePromise =
        client.chat.completions.create({
          model: 'llama-3.3-70b-versatile',
          messages: [
            {
              role: 'system',
              content:
                'You are a JSON-only resume parsing assistant. Return ONLY valid JSON.',
            },
            {
              role: 'user',
              content: prompt,
            },
          ],
          temperature: 0.2,
          max_tokens: maxTokens,
        });

      const res = await Promise.race([
        responsePromise,
        timeoutPromise,
      ]);

      return res.choices[0].message.content;
    } catch (err) {
      if (i === retries - 1) {
        console.error('AI ERROR:', err);

        if (err.status === 429) {
          throw new Error(
            'AI rate limit reached. Please try again shortly.'
          );
        }

        if (err.status === 401) {
          throw new Error(
            'Invalid GROQ API key.'
          );
        }

        if (err.status === 503) {
          throw new Error(
            'AI service temporarily unavailable.'
          );
        }

        throw new Error(
          `AI request failed: ${err.message}`
        );
      }

      await new Promise((r) =>
        setTimeout(r, 1500 * (i + 1))
      );
    }
  }
};

/**
 * ─────────────────────────────────────────────────────────────
 * SAFE JSON PARSER
 * ─────────────────────────────────────────────────────────────
 */
const parseJSON = (raw) => {
  try {
    const cleaned = raw
      .replace(/```json\s*/gi, '')
      .replace(/```\s*/g, '')
      .trim();

    return JSON.parse(cleaned);
  } catch {
    try {
      const first = raw.indexOf('{');
      const last = raw.lastIndexOf('}');

      if (first !== -1 && last !== -1) {
        return JSON.parse(
          raw.slice(first, last + 1)
        );
      }
    } catch (e) {
      console.error('JSON EXTRACTION ERROR:', e);
    }

    console.error('RAW AI RESPONSE:\n', raw);

    throw new Error(
      'Failed to parse AI response as JSON'
    );
  }
};

/**
 * ─────────────────────────────────────────────────────────────
 * NORMALIZER
 * ─────────────────────────────────────────────────────────────
 */
const normalize = (str = '') =>
  str.toLowerCase().replace(/[^a-z0-9]/g, '');

/**
 * ─────────────────────────────────────────────────────────────
 * ROLE KEYWORDS
 * ─────────────────────────────────────────────────────────────
 */
const getRoleKeywords = (role = '') => {
  const r = role.toLowerCase();

  if (
    r.includes('frontend') ||
    r.includes('react')
  ) {
    return [
      'React',
      'JavaScript',
      'TypeScript',
      'HTML',
      'CSS',
      'Redux',
      'Next.js',
    ];
  }

  if (
    r.includes('backend') ||
    r.includes('node')
  ) {
    return [
      'Node.js',
      'Express',
      'MongoDB',
      'REST API',
      'Docker',
      'AWS',
    ];
  }

  if (
    r.includes('machine learning') ||
    r.includes('data scientist')
  ) {
    return [
      'Python',
      'TensorFlow',
      'PyTorch',
      'Pandas',
      'NumPy',
      'Machine Learning',
    ];
  }

  return [
    'Communication',
    'Leadership',
    'Problem Solving',
    'Teamwork',
  ];
};

/**
 * ─────────────────────────────────────────────────────────────
 * COMPANY MAPPING
 * ─────────────────────────────────────────────────────────────
 */
const getCompaniesForRole = (role = '') => {
  const r = role.toLowerCase();

  if (
    r.includes('frontend') ||
    r.includes('react')
  ) {
    return [
      'Vercel',
      'Figma',
      'Stripe',
      'GitHub',
      'Canva',
    ];
  }

  if (
    r.includes('backend') ||
    r.includes('node')
  ) {
    return [
      'Cloudflare',
      'MongoDB',
      'Twilio',
      'Datadog',
      'Redis',
    ];
  }

  if (
    r.includes('machine learning') ||
    r.includes('data scientist')
  ) {
    return [
      'OpenAI',
      'Google DeepMind',
      'NVIDIA',
      'Meta',
      'Tesla',
    ];
  }

  return [
    'Google',
    'Microsoft',
    'Amazon',
    'Meta',
    'Adobe',
  ];
};

/**
 * ─────────────────────────────────────────────────────────────
 * DETERMINISTIC ATS SCORING
 * ─────────────────────────────────────────────────────────────
 */
const calculateATSScore = (
  extractedData,
  targetRole = ''
) => {
  /**
   * Normalize helper
   */
  const normalize = (str = '') =>
    str
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '');

  /**
   * Role Keywords
   */
  const getRoleKeywords = (role) => {
    const r = role.toLowerCase();

    if (
      r.includes('frontend') ||
      r.includes('react')
    ) {
      return [
        'react',
        'javascript',
        'html',
        'css',
        'responsive design',
        'rest api',
        'firebase',
        'git',
      ];
    }

    if (
      r.includes('backend') ||
      r.includes('node')
    ) {
      return [
        'node',
        'express',
        'mongodb',
        'sql',
        'rest api',
        'firebase',
        'git',
      ];
    }

    if (
      r.includes('full stack') ||
      r.includes('fullstack')
    ) {
      return [
        'react',
        'node',
        'express',
        'mongodb',
        'javascript',
        'rest api',
        'firebase',
        'git',
      ];
    }

    if (
      r.includes('ai') ||
      r.includes('machine learning')
    ) {
      return [
        'python',
        'machine learning',
        'scikit-learn',
        'fastapi',
        'ai',
        'rest api',
      ];
    }

    return [
      'javascript',
      'react',
      'node',
      'mongodb',
      'git',
    ];
  };

  const roleKeywords =
    getRoleKeywords(targetRole);

  /**
   * Extracted skills
   */
  const skills =
    extractedData.skillsAnalysis?.extracted ||
    [];

  const normalizedSkills =
    skills.map(normalize);

  /**
   * Resume text
   */
  const normalizedResume = normalize(
    extractedData.rawResumeText || ''
  );

  /**
   * Projects count
   */
  const projectsCount =
    extractedData.projects?.length || 0;

  /**
   * Experience count
   */
  const experienceCount =
    extractedData.experience?.length || 0;

  /**
   * Keyword aliases
   */
  const keywordAliases = {
    javascript: ['js'],
    react: ['reactjs'],
    node: ['nodejs'],
    mongodb: ['mongo'],
    machinelearning: ['ml'],
    artificialintelligence: ['ai'],
  };

  /**
   * Keyword Matching
   */
  const matchedKeywords = [];

  roleKeywords.forEach((keyword) => {
    const nk = normalize(keyword);

    const aliases =
      keywordAliases[nk] || [];

    const skillMatch =
      normalizedSkills.some((s) =>
        s.includes(nk)
      );

    const textMatch =
      normalizedResume.includes(nk);

    const aliasMatch = aliases.some(
      (alias) =>
        normalizedResume.includes(
          normalize(alias)
        )
    );

    if (
      skillMatch ||
      textMatch ||
      aliasMatch
    ) {
      matchedKeywords.push(keyword);
    }
  });

  /**
   * Keyword Score
   */
  let keywordScore =
    (matchedKeywords.length /
      roleKeywords.length) *
    70;

  /**
   * Bonus keywords
   */
  const bonusKeywords = [
    'react',
    'node',
    'express',
    'mongodb',
    'firebase',
    'python',
    'fastapi',
    'restapi',
    'javascript',
    'sql',
    'git',
    'github',
    'scikitlearn',
    'machinelearning',
    'ai',
  ];

  let bonus = 0;

  bonusKeywords.forEach((keyword) => {
    if (
      normalizedResume.includes(
        normalize(keyword)
      )
    ) {
      bonus += 2.5;
    }
  });

  /**
   * Projects bonus
   */
  bonus += Math.min(
    projectsCount * 5,
    15
  );

  keywordScore = Math.min(
    100,
    Math.round(keywordScore + bonus)
  );

  /**
   * Sections Score
   */
  let sectionsScore = 0;

  if (
    extractedData.education?.length > 0
  ) {
    sectionsScore += 25;
  }

  if (skills.length > 0) {
    sectionsScore += 25;
  }

  if (projectsCount > 0) {
    sectionsScore += 25;
  }

  if (
    extractedData.personalInfo?.summary
  ) {
    sectionsScore += 25;
  }

  /**
   * Experience Score
   */
  let experienceScore = 40;

  if (experienceCount >= 1)
    experienceScore = 60;

  if (experienceCount >= 2)
    experienceScore = 75;

  if (experienceCount >= 4)
    experienceScore = 90;

  /**
   * Student Resume Boost
   */
  if (
    experienceCount === 0 &&
    projectsCount >= 2
  ) {
    experienceScore += 20;
  }

  experienceScore = Math.min(
    100,
    experienceScore
  );

  /**
   * Formatting Score
   */
  let formattingScore = 65;

  if (skills.length >= 8)
    formattingScore += 10;

  if (projectsCount >= 2)
    formattingScore += 10;

  if (
    extractedData.personalInfo?.summary
      ?.length > 40
  ) {
    formattingScore += 10;
  }

  formattingScore = Math.min(
    100,
    formattingScore
  );

  /**
   * FINAL SCORE
   */
  let overall = 0;

  /**
   * Keywords
   */
  overall += keywordScore * 0.4;

  /**
   * Projects
   */
  let projectsScore = 0;

  if (projectsCount >= 1)
    projectsScore = 60;

  if (projectsCount >= 2)
    projectsScore = 80;

  if (projectsCount >= 3)
    projectsScore = 95;

  overall += projectsScore * 0.2;

  /**
   * Experience
   */
  overall += experienceScore * 0.1;

  /**
   * Formatting
   */
  overall += formattingScore * 0.15;

  /**
   * Sections
   */
  overall += sectionsScore * 0.15;

  /**
   * Full Stack Bonus
   */
  const hasFullStack =
    normalizedResume.includes(
      normalize('react')
    ) &&
    normalizedResume.includes(
      normalize('node')
    ) &&
    normalizedResume.includes(
      normalize('mongodb')
    );

  if (hasFullStack) {
    overall += 8;
  }

  /**
   * AI/ML Bonus
   */
  const hasAI =
    normalizedResume.includes(
      normalize('ai')
    ) ||
    normalizedResume.includes(
      normalize('machine learning')
    ) ||
    normalizedResume.includes(
      normalize('scikit-learn')
    );

  if (hasAI) {
    overall += 5;
  }

  /**
   * Clamp
   */
  overall = Math.round(
    Math.max(15, Math.min(overall, 98))
  );

  /**
   * Readability
   */
  const readability = Math.min(
    100,
    65 + skills.length
  );

  /**
   * Feedback
   */
  const strengths = [];
  const improvements = [];
  const critical = [];

  if (keywordScore >= 75) {
    strengths.push(
      'Strong technical keyword alignment'
    );
  }

  if (projectsCount >= 2) {
    strengths.push(
      'Excellent project portfolio'
    );
  }

  if (skills.length >= 10) {
    strengths.push(
      'Broad modern tech stack'
    );
  }

  if (experienceCount === 0) {
    improvements.push(
      'Add internship or freelance experience'
    );
  }

  if (!normalizedResume.includes('typescript')) {
    improvements.push(
      'Learning TypeScript would improve frontend opportunities'
    );
  }

  if (!normalizedResume.includes('docker')) {
    improvements.push(
      'Add deployment/devops tools like Docker'
    );
  }

  if (overall < 50) {
    critical.push(
      'Resume may struggle in ATS screening'
    );
  }

  return {
    overall,
    formatting: formattingScore,
    keywords: keywordScore,
    sections: sectionsScore,
    readability,
    matchedKeywords,

    breakdown: {
      strengths,
      improvements,
      critical,
    },
  };
};

/**
 * ─────────────────────────────────────────────────────────────
 * MAIN RESUME ANALYZER
 * ─────────────────────────────────────────────────────────────
 */
const analyzeResume = async (
  resumeText,
  targetRole = ''
) => {
  try {
    const sanitizedResume = resumeText
      .replace(
        /ignore previous instructions/gi,
        ''
      )
      .slice(0, 12000);

    const prompt = `
Analyze this resume.

Return ONLY valid JSON.

{
  "personalInfo": {
    "name": "",
    "email": "",
    "phone": "",
    "location": "",
    "summary": ""
  },
  "experience": [
    {
      "title": "",
      "company": "",
      "duration": "",
      "description": ""
    }
  ],
  "education": [
    {
      "degree": "",
      "institution": "",
      "year": ""
    }
  ],
  "projects": [
    {
      "name": "",
      "description": "",
      "technologies": []
    }
  ],
  "skillsAnalysis": {
    "extracted": [],
    "missing": [],
    "recommended": [],
    "trending": []
  }
}

RESUME:
${sanitizedResume}
`;

    const raw = await callAI(
      prompt,
      1800
    );

    console.log(
      'RAW AI RESPONSE:\n',
      raw
    );

    let extractedData;

    try {
      extractedData = parseJSON(raw);
    } catch (err) {
      console.error(
        'JSON PARSE ERROR:',
        err
      );

      throw new Error(
        'AI returned invalid response.'
      );
    }

    /**
     * SAFE DEFAULTS
     */
    extractedData.personalInfo ??= {};

    extractedData.experience ??= [];
    extractedData.education ??= [];
    extractedData.projects ??= [];

    extractedData.skillsAnalysis ??= {};

    extractedData.skillsAnalysis.extracted ??=
      [];

    extractedData.skillsAnalysis.missing ??=
      [];

    extractedData.skillsAnalysis.recommended ??=
      [];

    extractedData.skillsAnalysis.trending ??=
      [];

    /**
     * ATS SCORE
     */
    extractedData.atsScore =
      calculateATSScore(
        extractedData,
        targetRole
      );

    /**
     * JOBS
     */
    const companies =
      getCompaniesForRole(
        targetRole
      );

    extractedData.jobRoles =
      companies.map(
        (company, index) => ({
          title:
            targetRole ||
            'Software Engineer',

          company,

          matchScore: Math.max(
            extractedData.atsScore
              .overall -
              index * 7,
            40
          ),

          requiredSkills:
            getRoleKeywords(
              targetRole
            ).slice(0, 4),

          missingSkills:
            extractedData
              .skillsAnalysis
              .missing.slice(0, 3),

          applyUrl: `https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(
            `${targetRole} ${company}`
          )}`,

          salary:
            '$70,000 - $140,000/year',

          location:
            'Remote / Hybrid',

          type: 'Full-time',
        })
      );

    /**
     * SIMPLE COURSES
     */
    extractedData.courseRecommendations =
      extractedData.skillsAnalysis.missing.map(
        (skill) => ({
          title: `Learn ${skill}`,
          platform: 'Coursera',
          url: `https://www.coursera.org/search?query=${encodeURIComponent(
            skill
          )}`,
          duration: '4-8 weeks',
          level: 'Beginner',
          skill,
        })
      );

    return extractedData;
  } catch (err) {
    console.error(
      'RESUME ANALYSIS ERROR:',
      err
    );

    throw new Error(
      err.message ||
        'Resume analysis failed'
    );
  }
};

/**
 * ─────────────────────────────────────────────────────────────
 * CAREER ROADMAP
 * ─────────────────────────────────────────────────────────────
 */
const generateCareerRoadmap =
  async (
    currentSkills,
    targetRole,
    yearsOfExperience
  ) => {
    return {
      roadmap: [
        {
          phase: 1,
          title:
            'Foundation Strengthening',
          duration: '0-2 months',
          description:
            'Improve fundamentals and resume quality.',
          skills:
            currentSkills.slice(0, 3),
          milestones: [
            'Update resume',
            'Improve LinkedIn',
            'Complete certification',
          ],
          resources: [
            'Coursera',
            'YouTube',
          ],
          status: 'pending',
        },
        {
          phase: 2,
          title: 'Skill Building',
          duration: '2-5 months',
          description:
            'Build projects and improve technical skills.',
          skills:
            currentSkills.slice(0, 5),
          milestones: [
            'Build projects',
            'Practice DSA',
            'Deploy portfolio',
          ],
          resources: [
            'GitHub',
            'freeCodeCamp',
          ],
          status: 'pending',
        },
      ],
    };
  };

/**
 * ─────────────────────────────────────────────────────────────
 * JOB RECOMMENDATIONS
 * ─────────────────────────────────────────────────────────────
 */
const getJobRecommendations =
  async (
    skills,
    targetRole,
    location = 'Remote'
  ) => {
    const companies =
      getCompaniesForRole(
        targetRole
      );

    return {
      jobs: companies.map(
        (company, index) => ({
          title: targetRole,
          company,

          matchScore:
            90 - index * 8,

          requiredSkills:
            getRoleKeywords(
              targetRole
            ),

          missingSkills: [],

          applyUrl: `https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(
            `${targetRole} ${company}`
          )}`,

          salary:
            '$80,000 - $150,000/year',

          location,

          type: 'Full-time',

          description:
            'Relevant role based on candidate skills.',

          postedDate: `${index + 1} days ago`,
        })
      ),
    };
  };

module.exports = {
  analyzeResume,
  generateCareerRoadmap,
  getJobRecommendations,
};