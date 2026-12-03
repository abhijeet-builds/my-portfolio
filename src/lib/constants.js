// ─────────────────────────────────────────
//  SITE DATA — edit this file to update
//  the entire portfolio content
// ─────────────────────────────────────────

export const SITE = {
  name:           'Abhijeet Verma',
  initials:       'AV',
  role:           'Software Engineer — Full Stack Engineer',
  company:        'LTIMindtree',
  location:       'Pune, Maharashtra, India',
  email:          'contact.abhijeetverma@gmail.com',
  linkedin:       'https://www.linkedin.com/in/abhijeet-verma-dev/',
  github:         'https://github.com/abhijeet-builds',
  githubUsername: 'abhijeet-builds',     // ← update when you rename
  portfolio:      'https://abhijeetbuilds.netlify.app',
  openToWork:     true,
}

// ⚡ Update this whenever you pick up something new
// Shown as a live animated badge near the hero
export const CURRENTLY_LEARNING = [
  'System Design',
  'LLM Systems',
]

export const TYPED_PHRASES = [
  'Software Engineer @ LTIMindtree',
  'React · Java · Node.js',
  'Full-Stack & AI/LLM Systems',
  'Open to Software Engineering Roles',
]

export const EXPERIENCE = [
  {
    id:      'ltimindtree',
    date:    'Sep 2024 — Present · Pune, Maharashtra, India',
    role:    'Software Engineer — Full Stack Engineer',
    company: 'LTIMindtree · Full-time · Hybrid',
    current: true,
    progression: [
      { role: 'Graduate Apprentice', date: 'Sep 2024 — Dec 2024' },
      { role: 'Software Engineer', date: 'Dec 2024 — Jun 2025' },
      { role: 'Software Engineer — Full Stack Engineer', date: 'Jun 2025 — Present' },
    ],
    bullets: [
      'Built and maintained production React features for an enterprise banking onboarding platform.',
      'Developed component architecture, hooks, and state management; integrated frontend features with Java/Spring Boot REST APIs.',
      'Worked with role-based access control and secure customer-data handling.',
      'Contributed to an approximately 25% page-load improvement through lazy loading, API response caching, and component re-render optimization.',
      'Contributed to an approximately 30% reduction in support tickets through real-time validation and automated error handling.',
      'Collaborated with product managers and designers in Agile/Scrum delivery and peer code reviews.',
    ],
  },
  {
    id:      'education',
    date:    'Nov 2020 — Jun 2024 · Bhopal, Madhya Pradesh, India',
    role:    'B.Tech, Computer Science & Engineering',
    company: 'LNCT Group of Colleges · AI & ML specialization · CGPA 8.5/10',
    current: false,
    bullets: [
      'Second place, Backend Development Final Challenge — Sheryians Coding School.',
    ],
  },
]

export const SKILLS = [
  { category: 'Frontend',               tags: ['React', 'JavaScript', 'HTML', 'CSS', 'GSAP'] },
  { category: 'Backend',                tags: ['Java', 'Spring Boot', 'Node.js', 'Python', 'REST APIs'] },
  { category: 'Data & Infrastructure', tags: ['PostgreSQL', 'SQLite', 'Redis', 'Supabase', 'Git', 'CI/CD'] },
  { category: 'Systems Engineering',   tags: ['Asynchronous workflows', 'Role-based access control', 'Testing', 'Failure recovery', 'Performance optimization'] },
  { category: 'AI Systems',             tags: ['LLM integration', 'Model routing', 'Prompt engineering', 'NLP/ML fundamentals'] },
]

// Tech particles for the gravity attractor (Experience section)
export const GRAVITY_SKILLS = [
  { label: 'React',      color: 0x63b3ff },
  { label: 'JavaScript', color: 0xfbbf24 },
  { label: 'Java',       color: 0xa78bfa },
  { label: 'Spring Boot',color: 0x4ade80 },
  { label: 'Node.js',    color: 0x4ade80 },
  { label: 'Python',     color: 0xfbbf24 },
  { label: 'PostgreSQL', color: 0x63b3ff },
  { label: 'SQLite',     color: 0x22d3ee },
  { label: 'Redis',      color: 0xef4444 },
  { label: 'Supabase',   color: 0x4ade80 },
  { label: 'REST API',   color: 0x22d3ee },
  { label: 'GSAP',       color: 0x63b3ff },
  { label: 'Git',        color: 0xfb923c },
  { label: 'CI/CD',      color: 0x63b3ff },
  { label: 'LLM routing',color: 0xa78bfa },
]

export const PROJECTS = [
  {
    id:       'onboarding',
    number:   '01',
    tag:      'Personal · AI systems · Full stack',
    name:     'Chymera',
    desc:     'A multi-provider AI assistant that routes conversational tasks through a React client and server-side functions, with optional account, search, memory, and media workflows.',
    contribution: 'Built the React client and Node.js serverless workflows, integrating model providers and optional persistence and tool services.',
    architecture: 'React 18 · Netlify Functions · Supabase/PostgreSQL',
    stack:    ['React', 'Node.js', 'Netlify Functions', 'Groq', 'Gemini', 'Supabase', 'PostgreSQL', 'Tavily', 'Mem0'],
    links:    [
      { label: 'Live site', url: 'https://chymera.netlify.app' },
      { label: 'GitHub', url: 'https://github.com/abhijeet-builds/chymera-ai' },
    ],
    featured: true,
    highlights: [
      'Classifies queries and routes supported requests across Groq and Gemini models, including tool calls.',
      'Uses Supabase authentication and persists conversations, messages, and usage through Supabase data access.',
      'Includes optional Tavily web search and Mem0 memory, with separate PDF, image-analysis, and audio-transcription flows.',
      'Cycles through configured provider keys and retries Gemini requests on rate limits; the current code does not implement exponential backoff.',
    ],
    note: 'The Netlify handler buffers SSE-formatted chunks before returning; end-to-end live token streaming is not verified.',
  },
  {
    id:       'jarvis',
    number:   '02',
    tag:      'Safety systems · Python core',
    name:     'JARVIS',
    desc:     'A safety-focused foundation for tool execution, built around explicit policy decisions, verifiable steps, durable state, and crash recovery.',
    contribution: 'Implemented the Python standard-library core on the default master branch; this branch intentionally stops before model-driven orchestration.',
    architecture: 'Python standard library · SQLite',
    stack:    ['Python', 'SQLite', 'Default-deny policy', 'Path confinement', 'Independent verification', 'Hash-chained audit log', 'Crash recovery'],
    links:    [
      { label: 'Source (private)', url: 'https://github.com/abhijeet-builds/Jarvis' },
    ],
    featured: true,
    highlights: [
      'Composes ALLOW, CONFIRM, and DENY policy outcomes using a default-deny decision layer.',
      'Constrains filesystem tools to permitted roots and independently verifies completed steps.',
      'Persists task state and audit events in SQLite, with a hash-chained log that detects edits and gaps.',
      'Recovers interrupted steps by observing and verifying outcomes rather than assuming an action succeeded.',
    ],
    note: 'The default branch has no LLM, orchestrator, or shipped side-effecting tools. A separate feature/local-model branch adds optional Ollama and a React/WebSocket UI; the repository is private.',
  },
]

export const FRONTEND_EXPERIMENTS = [
  {
    id:       'digital',
    number:   '01',
    tag:      'Frontend recreation · Live',
    name:     'This Is Digital — Website Recreation',
    desc:     'A frontend study recreating the scroll-led presentation of the This Is Digital agency site. It is a recreation, not client work.',
    contribution: 'Built the interaction layer in vanilla JavaScript and CSS, synchronizing Locomotive Scroll with GSAP ScrollTrigger.',
    architecture: 'Vanilla JavaScript · Locomotive Scroll · GSAP ScrollTrigger · Swiper',
    stack:    ['JavaScript', 'HTML', 'CSS', 'Locomotive Scroll', 'GSAP ScrollTrigger', 'Swiper'],
    links:    [
      { label: 'Live site', url: 'https://thisisdigital.netlify.app/' },
      { label: 'GitHub', url: 'https://github.com/abhijeet-builds/this-is-digital-clone' },
    ],
    highlights: [
      'Bridges virtual scrolling to ScrollTrigger with a scroller proxy and refresh synchronization.',
      'Uses overlapping GSAP timelines for scroll-linked entrances and parallax sections.',
      'Adds a Swiper testimonial carousel and animated navigation interactions.',
    ],
  },
  {
    id:       'lagunitas',
    number:   '02',
    tag:      'Product-page recreation · Scroll study',
    name:     'Lagunitas Brew Ad',
    desc:     'A scroll-driven product-ad recreation focused on pinned bottle motion and layered product storytelling.',
    contribution: 'Built the interaction layer in vanilla JavaScript and synchronized Locomotive Scroll with GSAP ScrollTrigger.',
    architecture: 'Vanilla JavaScript · Locomotive Scroll · GSAP ScrollTrigger',
    stack:    ['JavaScript', 'HTML', 'CSS', 'Locomotive Scroll', 'GSAP ScrollTrigger'],
    links:    [
      { label: 'GitHub', url: 'https://github.com/abhijeet-builds/lagunitas-brew-ad' },
    ],
    highlights: [
      'Proxies Locomotive virtual scroll position into ScrollTrigger and refreshes measurements together.',
      'Pins and scrubs bottle rotation and scale across a long scroll sequence.',
      'Coordinates staged section reveals and layered parallax effects.',
    ],
    note: 'No live deployment was verified; this is presented as a technical recreation, not a commercial project.',
  },
]

export const CERTIFICATIONS = [
  { id: 'ey-azure',        issuer: 'EY',        name: 'Azure Essentials Masterclass',   date: 'Ernst & Young Associates LLP · Nov 2022', verified: false, color: '#ffe600' },
  { id: 'microsoft-ai',   issuer: 'MICROSOFT',  name: 'AI Classroom Series',             date: 'Microsoft India · Dec 2020',              verified: false, color: '#60a5fa' },
  { id: 'helsinki',       issuer: 'HELSINKI',   name: 'Elements of AI (2 ECTS)',          date: 'University of Helsinki · Dec 2021',        verified: false, color: '#a78bfa' },
  { id: 'sheryians-react',issuer: 'SHERYIANS',  name: 'React JS & Next JS Developer',    date: 'Sheryians Coding School · Oct 2023',       verified: false, color: '#63b3ff' },
  { id: 'sheryians-be',   issuer: 'SHERYIANS',  name: 'Back-End Web Development',        date: 'Sheryians Coding School · Apr 2023',       verified: false, color: '#63b3ff' },
  { id: 'sheryians-fe',   issuer: 'SHERYIANS',  name: 'Front-End Web Development',       date: 'Sheryians Coding School · Nov 2022',       verified: false, color: '#63b3ff' },
]
