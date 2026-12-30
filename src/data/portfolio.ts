/**
 * Single centralized, strongly typed portfolio data source.
 * Edit hubs, satellite subnodes, project links, gallery imageUrl paths, and contact URLs here
 * without touching 3D scene or layout components.
 */

export type HubShape =
  | 'core'
  | 'starburst'
  | 'icosahedron'
  | 'concentric-rings'
  | 'octahedron'
  | 'dual-rings';

export type NodeKind =
  | 'center'
  | 'projects'
  | 'project-item'
  | 'skills'
  | 'skill-group'
  | 'achievements'
  | 'achievement-item'
  | 'gallery'
  | 'gallery-item'
  | 'contact';

export interface StatBlock {
  value: string;
  label: string;
}

export interface ProjectLinks {
  live: string;
  github: string;
}

export interface ContactChannel {
  id: 'email' | 'github' | 'linkedin' | 'resume';
  label: string;
  handle: string;
  href: string;
}

export interface FeaturedHubLink {
  targetId: string;
  title: string;
  note: string;
}

export interface SatelliteSubnode {
  id: string;
  parentId: string;
  kind: NodeKind;
  label: string;
  position: [number, number, number];
  subtitle?: string;
  description: string;
  stat?: StatBlock;
  aiPrompt?: string;
  tags?: string[];
  // Project-specific fields
  badge?: string;
  summary?: string;
  stack?: string[];
  tag?: string;
  links?: ProjectLinks;
  // Skill-group specific fields
  skills?: string[];
  // Achievement-specific fields
  rank?: string;
  detail?: string;
  // Gallery-specific fields
  title?: string;
  category?: string;
  caption?: string;
  imageUrl?: string;
}

export interface PortfolioHub {
  id: string;
  kind: NodeKind;
  label: string;
  shortLabel: string;
  story: boolean;
  isCenter?: boolean;
  shape: HubShape;
  position: [number, number, number];
  scale: number;
  subtitle: string;
  stat?: StatBlock;
  description: string;
  tags?: string[];
  aiPrompt: string;
  featuredLinks?: FeaturedHubLink[];
  contactChannels?: ContactChannel[];
  children: SatelliteSubnode[];
}

export type PortfolioNode = PortfolioHub | SatelliteSubnode;

export interface ConstellationEdge {
  id: string;
  from: string;
  to: string;
  arcHeight: number;
  subtle?: boolean;
}

export const PORTFOLIO_COPYRIGHT =
  '© 2026 Utkarsh Srivastava — Built with precision in Delhi.';

/** The 4 primary story hubs tracked in the Top HUD ("0 of 4 stories"). */
export const STORY_HUB_IDS: readonly string[] = [
  'projects',
  'skills',
  'achievements',
  'gallery',
];

export const TOUR_SEQUENCE: readonly string[] = [
  'utkarsh',
  'projects',
  'skills',
  'achievements',
  'gallery',
  'contact',
];

export const VISITOR_NODE = {
  id: 'you',
  label: 'You',
  position: [-6.85, -3.65, 1.95] as [number, number, number],
  isVisitor: true,
};

export const HUBS: PortfolioHub[] = [
  // CENTER HUB
  {
    id: 'utkarsh',
    kind: 'center',
    label: 'Utkarsh Srivastava',
    shortLabel: 'Utkarsh Srivastava',
    story: false,
    isCenter: true,
    shape: 'core',
    position: [0.0, -0.15, 0.0],
    scale: 1.0,
    subtitle:
      'AI Security (MLSecOps) & Agentic AI | Securing LLMs, RAG and Cloud Pipelines | 2x Hackathon / B-Plan Winner | BCA @ JIMS Rohini | SGFI U-19 National Cricketer',
    stat: {
      value: '5x Podium',
      label: 'national & college hackathons, pitch competitions & coding challenges',
    },
    description: [
      "I'm a first-year BCA (AI & ML) student in Delhi with a straightforward obsession: I like knowing how modern AI actually works under the hood, and what happens when someone tries to push it past its limits. That curiosity pulled me toward AI Security and MLSecOps—specifically securing deployed LLMs, RAG pipelines, autonomous agents, and the cloud infrastructure around them.",
      "Most of what I know comes from building and testing things myself instead of only reading about them. On my own machine, I run local models, fine-tuning experiments, RAG setups, and self-hosted automation workflows with tools like Ollama, Docker, and n8n. On the security side, I'm working my way through TryHackMe's hands-on path and building out a public security portfolio—starting with fundamentals like a custom port scanner and gradually moving into adversarial testing and guardrail tooling.",
      "Outside of labs and late-night debugging, I'm co-authoring research on generative AI risks—adversarial attacks, deepfakes, and digital forensics—and I genuinely enjoy taking messy ideas into hackathons and pitch rooms, where my teams have picked up a few wins along the way. I'm still early in my career, learning in public, and always up for collaborating on security projects, research, or anything that forces me to think like both a builder and an attacker.",
    ].join('\n\n'),
    tags: ['MLSecOps', 'Local AI Infrastructure', 'Full-Stack', 'Digital Forensics', 'Delhi'],
    aiPrompt:
      'Give me an overview of Utkarsh Srivastava, his focus in AI security, local AI infrastructure, and achievements.',
    featuredLinks: [
      { targetId: 'projects', title: 'Projects', note: '6 flagship platforms, CV pipelines & systems' },
      { targetId: 'skills', title: 'Skills & Tooling', note: 'Languages, web, MLSecOps & AI stack' },
      { targetId: 'achievements', title: 'Achievements', note: '5x podium finishes, finals & research' },
      { targetId: 'gallery', title: 'Visual Archive', note: 'Curated dark-mode engineering blueprints' },
      { targetId: 'contact', title: 'Contact', note: 'Email, GitHub, LinkedIn & Resume' },
    ],
    children: [],
  },

  // HUB 1: PROJECTS (upper-right starburst, clear of blue You arc)
  {
    id: 'projects',
    kind: 'projects',
    label: 'Projects',
    shortLabel: 'Projects',
    story: true,
    shape: 'starburst',
    position: [5.15, 3.15, -1.35],
    scale: 1.05,
    subtitle:
      'GovTech compliance platforms, self-hosted local AI infrastructure, computer vision pipelines, and security interfaces.',
    stat: {
      value: '6 Shipped Systems',
      label: 'flagship national winners, local LLM stacks & CV pipelines',
    },
    description:
      'End-to-end engineering builds spanning construction waste compliance, privacy-first local AI orchestration, Legal Metrology verification, citizen DPI navigation, SOC dashboards, and generative computer vision.',
    tags: ['GovTech', 'Local AI-OS', 'Computer Vision', 'CivicTech', 'Security UX'],
    aiPrompt: 'Walk me through Utkarsh’s 6 projects and highlight his flagship competition winners.',
    children: [
      {
        id: 'malbazero',
        parentId: 'projects',
        kind: 'project-item',
        label: 'MalbaZero',
        position: [3.15, 3.95, -1.8],
        badge: 'Flagship — 1st Place, National Business Plan Competition',
        subtitle: 'Flagship — 1st Place, National Business Plan Competition',
        summary:
          "Construction & Demolition (C&D) waste tracking and regulatory compliance platform connecting builders, transporters, and recycling facilities across Delhi-NCR under India's 2025 waste regulations.",
        description:
          "Construction & Demolition (C&D) waste tracking and regulatory compliance platform connecting builders, transporters, and recycling facilities across Delhi-NCR under India's 2025 waste regulations.",
        stack: ['React', 'Supabase', 'Compliance Workflows', 'Full-Stack Architecture'],
        tag: 'GovTech / Sustainability / Winner',
        tags: ['React', 'Supabase', 'Compliance Workflows', 'Full-Stack Architecture'],
        links: { live: '#', github: '#' },
        stat: {
          value: '1st Place',
          label: 'National Business Plan Competition',
        },
        aiPrompt: 'Tell me about MalbaZero and how it handles Delhi-NCR C&D waste compliance.',
      },
      {
        id: 'local-ai-os',
        parentId: 'projects',
        kind: 'project-item',
        label: 'Local AI-OS',
        position: [4.55, 4.85, -2.15],
        badge: 'Self-Hosted Engineering System',
        subtitle: 'Self-Hosted Engineering System',
        summary:
          'Modular local AI operating system orchestrating local LLMs (Qwen coding models via Ollama), Docker containers, n8n automations, Obsidian, and CLI agents for zero-API-cost research, document generation, and automated workflows.',
        description:
          'Modular local AI operating system orchestrating local LLMs (Qwen coding models via Ollama), Docker containers, n8n automations, Obsidian, and CLI agents for zero-API-cost research, document generation, and automated workflows.',
        stack: ['Ollama', 'Docker', 'n8n', 'Obsidian', 'Local LLMs', 'Python'],
        tag: 'AI Infrastructure / MLSecOps',
        tags: ['Ollama', 'Docker', 'n8n', 'Obsidian', 'Local LLMs', 'Python'],
        links: { live: '#', github: '#' },
        stat: {
          value: 'Zero-API-Cost',
          label: 'Self-hosted Qwen + Ollama + Docker + n8n workflows',
        },
        aiPrompt: 'Explain how Local AI-OS orchestrates Ollama, Docker, n8n, and Obsidian.',
      },
      {
        id: 'verifymetro',
        parentId: 'projects',
        kind: 'project-item',
        label: 'VerifyMetro',
        position: [6.75, 4.45, -1.75],
        badge: 'Smart India Hackathon — PS ID 26036',
        subtitle: 'Smart India Hackathon — PS ID 26036',
        summary:
          'Online Legal Metrology verification prototype built to streamline digital compliance checks and inspection transparency.',
        description:
          'Online Legal Metrology verification prototype built to streamline digital compliance checks and inspection transparency.',
        stack: ['React', 'Supabase', 'PostgreSQL'],
        tag: 'CivicTech / SIH',
        tags: ['React', 'Supabase', 'PostgreSQL'],
        links: { live: '#', github: '#' },
        stat: {
          value: 'SIH PS #26036',
          label: 'Digital Legal Metrology verification prototype',
        },
        aiPrompt: 'What problem does VerifyMetro solve for Smart India Hackathon PS ID 26036?',
      },
      {
        id: 'digital-sahayak',
        parentId: 'projects',
        kind: 'project-item',
        label: 'Digital Sahayak',
        position: [7.25, 2.75, -1.15],
        badge: 'Vedathon 2.0 Submission',
        subtitle: 'Vedathon 2.0 Submission',
        summary:
          'Privacy-focused web assistant guiding citizens through Indian government service portals independently without cyber cafes or intermediaries.',
        description:
          'Privacy-focused web assistant guiding citizens through Indian government service portals independently without cyber cafes or intermediaries.',
        stack: ['Web Stack', 'Privacy-First UX', 'Citizen Workflows'],
        tag: 'Accessibility / Digital Public Infrastructure',
        tags: ['Web Stack', 'Privacy-First UX', 'Citizen Workflows'],
        links: { live: '#', github: '#' },
        stat: {
          value: 'Vedathon 2.0',
          label: 'Privacy-first Indian citizen portal guidance',
        },
        aiPrompt: 'How does Digital Sahayak empower citizens to navigate government portals safely?',
      },
      {
        id: 'cyberguard-soc',
        parentId: 'projects',
        kind: 'project-item',
        label: 'Cyberguard SOC',
        position: [5.95, 1.55, -0.95],
        badge: 'UI/UX System',
        subtitle: 'UI/UX System',
        summary:
          'Dark-mode Security Operations Center (SOC) dashboard designed in Figma for rapid threat triage, live telemetry hierarchy, and alert clarity.',
        description:
          'Dark-mode Security Operations Center (SOC) dashboard designed in Figma for rapid threat triage, live telemetry hierarchy, and alert clarity.',
        stack: ['Figma', 'Design Systems', 'Security UX'],
        tag: 'Cybersecurity / UI Design',
        tags: ['Figma', 'Design Systems', 'Security UX'],
        links: { live: '#', github: '#' },
        stat: {
          value: 'SOC UX System',
          label: 'Dark-mode threat triage & alert hierarchy',
        },
        aiPrompt: 'Tell me about the Cyberguard SOC UI/UX design system.',
      },
      {
        id: 'green-wall-ai',
        parentId: 'projects',
        kind: 'project-item',
        label: 'Green Wall AI Visualizer',
        position: [3.85, 1.85, -0.85],
        badge: 'Computer Vision Pipeline',
        subtitle: 'Computer Vision Pipeline',
        summary:
          "Multi-stage generative AI pipeline combining Meta's Segment Anything Model (SAM) and Stable Diffusion inpainting with IP-Adapter to render realistic vertical green walls on indoor and outdoor spaces.",
        description:
          "Multi-stage generative AI pipeline combining Meta's Segment Anything Model (SAM) and Stable Diffusion inpainting with IP-Adapter to render realistic vertical green walls on indoor and outdoor spaces.",
        stack: ['Python', 'PyTorch', 'Meta SAM', 'Stable Diffusion'],
        tag: 'Computer Vision / GenAI',
        tags: ['Python', 'PyTorch', 'Meta SAM', 'Stable Diffusion'],
        links: { live: '#', github: '#' },
        stat: {
          value: 'SAM + SD IP-Adapter',
          label: 'Multi-stage architectural vertical garden inpainting',
        },
        aiPrompt: 'Explain how the Green Wall AI Visualizer combines Meta SAM and Stable Diffusion.',
      },
    ],
  },

  // HUB 2: SKILLS & TOOLING (mid-right icosahedron with 4 child satellites)
  {
    id: 'skills',
    kind: 'skills',
    label: 'Skills & Tooling',
    shortLabel: 'Skills & Tooling',
    story: true,
    shape: 'icosahedron',
    position: [3.9, -0.35, 0.35],
    scale: 0.94,
    subtitle:
      'Core programming languages, modern web interfaces, local AI & security infrastructure, and agentic AI tooling.',
    stat: {
      value: '4 Domains',
      label: '31 languages, frameworks, MLSecOps & agentic tools',
    },
    description:
      'A tightly integrated technical stack spanning low-level languages, production React & Supabase engineering, self-hosted LLM/security labs, and cutting-edge AI builder workflows.',
    tags: ['Python', 'JavaScript', 'React', 'Ollama', 'Docker', 'MLSecOps'],
    aiPrompt: 'Summarize Utkarsh’s skills across languages, web, AI security, and AI tooling.',
    children: [
      {
        id: 'skills-core',
        parentId: 'skills',
        kind: 'skill-group',
        label: 'Core & Languages',
        position: [5.35, 0.45, 0.05],
        subtitle: 'Foundational systems, backend, and scripting languages.',
        description:
          'Strong foundations across typed and systems programming for algorithms, data pipelines, backend services, and security tooling.',
        skills: ['Python', 'Java', 'C', 'SQL', 'JavaScript'],
        tags: ['Python', 'Java', 'C', 'SQL', 'JavaScript'],
        aiPrompt: 'What core programming languages does Utkarsh work with?',
      },
      {
        id: 'skills-web',
        parentId: 'skills',
        kind: 'skill-group',
        label: 'Web & Interfaces',
        position: [5.7, -0.85, 0.45],
        subtitle: 'Responsive frontends, databases, design systems, and cloud deployments.',
        description:
          'Building fast, accessible, high-contrast web interfaces paired with Supabase/Firebase backends and Figma design workflows.',
        skills: [
          'HTML',
          'CSS',
          'Bootstrap',
          'XML',
          'Supabase',
          'Google Cloud',
          'Firebase',
          'Vercel',
          'Figma',
        ],
        tags: [
          'HTML',
          'CSS',
          'Bootstrap',
          'XML',
          'Supabase',
          'Google Cloud',
          'Firebase',
          'Vercel',
          'Figma',
        ],
        aiPrompt: 'What web frameworks, databases, and design tools does Utkarsh use?',
      },
      {
        id: 'skills-ai-security',
        parentId: 'skills',
        kind: 'skill-group',
        label: 'AI, Local Agents & Security',
        position: [4.45, -1.8, 0.65],
        subtitle: 'Computer vision, self-hosted LLM orchestration, and MLSecOps defense.',
        description:
          'Hands-on engineering with PyTorch, Meta SAM, Stable Diffusion, Ollama, Dockerized n8n pipelines, Wazuh SIEM, TryHackMe labs, and LLM/RAG security.',
        skills: [
          'PyTorch',
          'LangChain',
          'Git',
          'GitHub',
          'Ollama',
          'Docker',
          'n8n',
          'Obsidian',
          'Wazuh',
          'Artex',
          'Decepticon',
        ],
        tags: [
          'PyTorch',
          'LangChain',
          'Git',
          'GitHub',
          'Ollama',
          'Docker',
          'n8n',
          'Obsidian',
          'Wazuh',
          'Artex',
          'Decepticon',
        ],
        aiPrompt: 'Tell me about Utkarsh’s AI security, local agents, and MLSecOps tooling.',
      },
      {
        id: 'skills-ai-stack',
        parentId: 'skills',
        kind: 'skill-group',
        label: 'AI Tech-Stack',
        position: [2.55, -1.45, 0.55],
        subtitle: 'CLI coding agents, node-based diffusion graphs, and rapid AI prototyping.',
        description:
          'Leveraging modern AI engineering environments including AntigravityCLI, Claude Code, Google AI Studio, ComfyUI, Google Flow, and NotebookLM.',
        skills: [
          'AntigravityCLI',
          'Claude Code',
          'Google AI Studio',
          'ComfyUI',
          'Google Flow',
          'NotebookLM',
        ],
        tags: ['AntigravityCLI', 'Claude Code', 'Google AI Studio', 'ComfyUI', 'NotebookLM'],
        aiPrompt: 'Which modern AI builder tools are in Utkarsh’s daily AI tech stack?',
      },
    ],
  },

  // HUB 3: ACHIEVEMENTS (upper-center-left concentric orbital rings with 7 child satellites)
  {
    id: 'achievements',
    kind: 'achievements',
    label: 'Achievements',
    shortLabel: 'Achievements',
    story: true,
    shape: 'concentric-rings',
    position: [-2.35, 2.95, -0.65],
    scale: 1.0,
    subtitle:
      'National competition victories, grand finals, athletics, and ongoing MLSecOps conference research.',
    stat: {
      value: '5x Podium + Top 30',
      label: 'national & college wins, 6,000+ finalist & SGFI U-19 cricketer',
    },
    description:
      'A record of high-pressure execution across national business plan competitions, algorithmic hackathons, national-level cricket, and academic AI security research.',
    tags: ['5x Podium', 'Top 30 / 6,000+', 'SGFI U-19', 'MLSecOps Paper'],
    aiPrompt: 'List Utkarsh’s competition awards, athletic honors, and research milestones.',
    children: [
      {
        id: 'ach-bplan',
        parentId: 'achievements',
        kind: 'achievement-item',
        label: '1st Place — National B-Plan',
        rank: '1st Place',
        detail: 'National Business Plan Competition (MalbaZero)',
        position: [-4.05, 3.65, -1.15],
        subtitle: 'National Business Plan Competition (MalbaZero)',
        description:
          'Awarded 1st Place at the National Business Plan Competition pitching MalbaZero — a C&D waste chain-of-custody and compliance platform for Delhi-NCR.',
        stat: { value: '1st Place', label: 'National Business Plan Competition (MalbaZero)' },
        tags: ['1st Place', 'MalbaZero', 'National Competition'],
        aiPrompt: 'Tell me about the 1st Place win at the National Business Plan Competition.',
      },
      {
        id: 'ach-glitch',
        parentId: 'achievements',
        kind: 'achievement-item',
        label: "Top 30 — Corporate Glitch '26",
        rank: 'Top 30 Finalist (out of 6,000+ registrations)',
        detail: "The Corporate Glitch '26 Delhi Edition (Paytm, Google for Developers, Builders Hub)",
        position: [-2.75, 4.65, -1.2],
        subtitle: "The Corporate Glitch '26 Delhi Edition (Paytm, Google for Developers, Builders Hub)",
        description:
          "Selected among the Top 30 Finalists out of 6,000+ national registrations at The Corporate Glitch '26 Delhi Edition hosted with Paytm, Google for Developers, and Builders Hub.",
        stat: { value: 'Top 30 / 6,000+', label: "The Corporate Glitch '26 Delhi Edition" },
        tags: ['Paytm', 'Google for Developers', 'Builders Hub', 'Top 0.5%'],
        aiPrompt: "Tell me about The Corporate Glitch '26 Delhi Edition finalist milestone.",
      },
      {
        id: 'ach-tekqbe',
        parentId: 'achievements',
        kind: 'achievement-item',
        label: '1st Place — Hack the Pattern',
        rank: '1st Place (Team Leader)',
        detail: 'TekQbe Hack the Pattern Coding Challenge',
        position: [-1.05, 4.55, -1.05],
        subtitle: 'TekQbe Hack the Pattern Coding Challenge',
        description:
          'Led the winning team as Team Leader to capture 1st Place in the TekQbe Hack the Pattern Coding Challenge.',
        stat: { value: '1st Place', label: 'Team Leader — TekQbe Hack the Pattern' },
        tags: ['Team Leader', '1st Place', 'Coding Challenge'],
        aiPrompt: 'Tell me about the TekQbe Hack the Pattern 1st Place win.',
      },
      {
        id: 'ach-pitchignite',
        parentId: 'achievements',
        kind: 'achievement-item',
        label: '1st Prize — Pitch Ignite',
        rank: '1st Prize',
        detail: 'Pitch Ignite Business Plan Competition',
        position: [-0.55, 3.4, -0.75],
        subtitle: 'Pitch Ignite Business Plan Competition',
        description:
          'Won 1st Prize at the Pitch Ignite Business Plan Competition presenting product architecture and go-to-market execution.',
        stat: { value: '1st Prize', label: 'Pitch Ignite Business Plan Competition' },
        tags: ['1st Prize', 'Business Plan'],
        aiPrompt: 'Tell me about the Pitch Ignite 1st Prize.',
      },
      {
        id: 'ach-sih',
        parentId: 'achievements',
        kind: 'achievement-item',
        label: '2nd Place — Internal SIH',
        rank: '2nd Place (Team Leader)',
        detail: 'Internal SIH Hackathon',
        position: [-1.25, 1.95, -0.4],
        subtitle: 'Internal SIH Hackathon',
        description:
          'Secured 2nd Place as Team Leader at the Internal Smart India Hackathon, advancing the VerifyMetro compliance prototype.',
        stat: { value: '2nd Place', label: 'Team Leader — Internal SIH Hackathon' },
        tags: ['Team Leader', 'SIH', '2nd Place'],
        aiPrompt: 'Tell me about the Internal SIH Hackathon 2nd Place finish.',
      },
      {
        id: 'ach-sgfi',
        parentId: 'achievements',
        kind: 'achievement-item',
        label: 'National Athlete — SGFI U-19',
        rank: 'National Athlete',
        detail: 'SGFI U-19 National Cricketer',
        position: [-3.35, 1.8, -0.45],
        subtitle: 'SGFI U-19 National Cricketer',
        description:
          'Competed at the national level as an SGFI U-19 National Cricketer, bringing competitive discipline and team leadership into engineering.',
        stat: { value: 'SGFI U-19', label: 'National-level cricketer' },
        tags: ['SGFI U-19', 'National Athlete', 'Cricket'],
        aiPrompt: 'Tell me about Utkarsh’s background as an SGFI U-19 National Cricketer.',
      },
      {
        id: 'ach-research',
        parentId: 'achievements',
        kind: 'achievement-item',
        label: 'Research — MLSecOps Paper',
        rank: 'Research (In Progress)',
        detail: 'AI Security & MLSecOps national conference paper',
        position: [-4.25, 2.55, -0.9],
        subtitle: 'AI Security & MLSecOps national conference paper',
        description:
          'Authoring a national conference research paper examining AI Security, MLSecOps hardening, adversarial threats, and digital forensic resilience.',
        stat: { value: 'In Progress', label: 'AI Security & MLSecOps national conference paper' },
        tags: ['AI Security', 'MLSecOps', 'Conference Paper'],
        aiPrompt: 'What is Utkarsh’s AI Security & MLSecOps conference paper about?',
      },
    ],
  },

  // HUB 4: VISUAL ARCHIVE / GALLERY (mid-left octahedron cleanly ABOVE the electric-blue You arc)
  {
    id: 'gallery',
    kind: 'gallery',
    label: 'Visual Archive',
    shortLabel: 'Visual Archive',
    story: true,
    shape: 'octahedron',
    position: [-5.15, 0.75, 0.1],
    scale: 0.94,
    subtitle:
      'Screen-only curated dark-mode archive of interfaces, architectures, automation graphs, CAD drafting, and security labs.',
    stat: {
      value: '6 Artifacts',
      label: 'interactive dark-mode technical blueprints & UI studies',
    },
    description:
      'Explore technical system diagrams, SOC interfaces, self-hosted n8n/Ollama graphs, 2D AutoCAD landscape drafting, CV inpainting pipelines, and MLSecOps lab notes. Click any artifact to inspect in full-screen lightbox view.',
    tags: ['SOC Telemetry', 'System Architecture', 'n8n Graph', 'AutoCAD', 'SAM + SD', 'MLSecOps'],
    aiPrompt: 'What engineering artifacts are featured in Utkarsh’s Visual Archive?',
    children: [
      {
        id: 'gal-cyberguard',
        parentId: 'gallery',
        kind: 'gallery-item',
        label: 'Cyberguard SOC Telemetry',
        title: 'Cyberguard SOC Dark Telemetry Interface',
        category: 'Security UI / Figma',
        caption:
          'High-contrast dark-mode Security Operations Center layout structured for rapid threat triage, alert severity hierarchy, and real-time endpoint telemetry.',
        description:
          'High-contrast dark-mode Security Operations Center layout structured for rapid threat triage, alert severity hierarchy, and real-time endpoint telemetry.',
        imageUrl: '',
        position: [-6.85, 1.45, -0.3],
        tags: ['SOC UI', 'Dark Telemetry', 'Figma'],
        aiPrompt: 'Describe the Cyberguard SOC Dark Telemetry Interface artifact.',
      },
      {
        id: 'gal-malbazero',
        parentId: 'gallery',
        kind: 'gallery-item',
        label: 'MalbaZero Architecture',
        title: 'MalbaZero System & Compliance Architecture',
        category: 'GovTech Architecture',
        caption:
          'End-to-end chain-of-custody ledger linking Delhi-NCR construction sites, verified waste transporters, and C&D recycling plants under 2025 EPR mandates.',
        description:
          'End-to-end chain-of-custody ledger linking Delhi-NCR construction sites, verified waste transporters, and C&D recycling plants under 2025 EPR mandates.',
        imageUrl: '',
        position: [-5.85, 2.15, -0.45],
        tags: ['EPR Compliance', 'Chain of Custody', 'Supabase'],
        aiPrompt: 'Describe the MalbaZero System & Compliance Architecture diagram.',
      },
      {
        id: 'gal-local-ai',
        parentId: 'gallery',
        kind: 'gallery-item',
        label: 'Local AI-OS Graph',
        title: 'Local AI-OS Automation Graph (n8n + Ollama)',
        category: 'AI Infrastructure',
        caption:
          'Containerized workflow graph routing Obsidian knowledge triggers through Dockerized n8n pipelines into local Qwen models served by Ollama.',
        description:
          'Containerized workflow graph routing Obsidian knowledge triggers through Dockerized n8n pipelines into local Qwen models served by Ollama.',
        imageUrl: '',
        position: [-4.15, 1.95, -0.35],
        tags: ['n8n', 'Ollama', 'Docker', 'Obsidian'],
        aiPrompt: 'Explain the Local AI-OS n8n + Ollama automation graph.',
      },
      {
        id: 'gal-autocad',
        parentId: 'gallery',
        kind: 'gallery-item',
        label: '2D AutoCAD Drafting',
        title: '2D AutoCAD Landscape & Architectural Site Drafting',
        category: 'CAD / Spatial Design',
        caption:
          'Precision 2D technical drafting sheet detailing site geometry, botanical planter elevation zones, circulation paths, and scaled architectural callouts.',
        description:
          'Precision 2D technical drafting sheet detailing site geometry, botanical planter elevation zones, circulation paths, and scaled architectural callouts.',
        imageUrl: '',
        position: [-6.95, 0.15, 0.25],
        tags: ['AutoCAD', '2D Drafting', 'Landscape Site Plan'],
        aiPrompt: 'Tell me about the 2D AutoCAD landscape and architectural drafting archive.',
      },
      {
        id: 'gal-greenwall',
        parentId: 'gallery',
        kind: 'gallery-item',
        label: 'Green Wall SAM Pipeline',
        title: 'Green Wall SAM + Diffusion Inpainting Pipeline',
        category: 'Computer Vision / GenAI',
        caption:
          'Four-stage CUDA inference pipeline from wall classification and Meta SAM polygon masking through Stable Diffusion IP-Adapter foliage synthesis.',
        description:
          'Four-stage CUDA inference pipeline from wall classification and Meta SAM polygon masking through Stable Diffusion IP-Adapter foliage synthesis.',
        imageUrl: '',
        position: [-5.65, -0.45, 0.35],
        tags: ['Meta SAM', 'Stable Diffusion', 'IP-Adapter', 'PyTorch'],
        aiPrompt: 'Explain the Green Wall SAM + Diffusion Inpainting pipeline blueprint.',
      },
      {
        id: 'gal-mlsecops',
        parentId: 'gallery',
        kind: 'gallery-item',
        label: 'TryHackMe & MLSecOps',
        title: 'TryHackMe & MLSecOps Lab Notes',
        category: 'Cybersecurity / Research',
        caption:
          'Structured lab schematics covering RAG prompt-injection guardrails, Wazuh SIEM detection rules, and digital forensic evidence verification.',
        description:
          'Structured lab schematics covering RAG prompt-injection guardrails, Wazuh SIEM detection rules, and digital forensic evidence verification.',
        imageUrl: '',
        position: [-3.85, 0.35, 0.25],
        tags: ['TryHackMe', 'Wazuh', 'MLSecOps', 'RAG Security'],
        aiPrompt: 'What topics are covered in the TryHackMe & MLSecOps Lab Notes?',
      },
    ],
  },

  // HUB 5: CONTACT (bottom-center dual tilted orbital rings, clear of You arc & CommandBar)
  {
    id: 'contact',
    kind: 'contact',
    label: 'Contact',
    shortLabel: 'Contact',
    story: false,
    shape: 'dual-rings',
    position: [0.35, -2.0, 0.75],
    scale: 0.9,
    subtitle: 'Direct channels for AI Security research, engineering roles, and collaborations.',
    stat: {
      value: 'Delhi, India',
      label: 'Open to MLSecOps research, internships & technical collaborations',
    },
    description:
      'Reach out directly via email, inspect codebases on GitHub, connect on LinkedIn, or view the latest resume.',
    tags: ['Email', 'GitHub', 'LinkedIn', 'Resume'],
    aiPrompt: 'How can I contact Utkarsh Srivastava or access his GitHub, LinkedIn, and resume?',
    contactChannels: [
      {
        id: 'email',
        label: 'Email',
        handle: 'utkarsh.tech21@gmail.com',
        href: 'mailto:utkarsh.tech21@gmail.com',
      },
      {
        id: 'github',
        label: 'GitHub',
        handle: 'github.com/Utkarsh21-hub',
        href: 'https://github.com/Utkarsh21-hub',
      },
      {
        id: 'linkedin',
        label: 'LinkedIn',
        handle: 'linkedin.com/in/utkarsh-srivastava-2570b43ab',
        href: 'https://www.linkedin.com/in/utkarsh-srivastava-2570b43ab',
      },
      {
        id: 'resume',
        label: 'Resume',
        handle: '[YOUR_RESUME_LINK]',
        href: '[YOUR_RESUME_LINK]',
      },
    ],
    children: [],
  },
];

export const HUB_EDGES: ConstellationEdge[] = [
  { id: 'edge-utkarsh-projects', from: 'utkarsh', to: 'projects', arcHeight: 1.05 },
  { id: 'edge-utkarsh-skills', from: 'utkarsh', to: 'skills', arcHeight: 0.55 },
  { id: 'edge-utkarsh-achievements', from: 'utkarsh', to: 'achievements', arcHeight: 0.85 },
  { id: 'edge-utkarsh-gallery', from: 'utkarsh', to: 'gallery', arcHeight: 0.72 },
  { id: 'edge-utkarsh-contact', from: 'utkarsh', to: 'contact', arcHeight: 0.35 },
  { id: 'edge-skills-projects', from: 'skills', to: 'projects', arcHeight: 0.45, subtle: true },
  { id: 'edge-gallery-achievements', from: 'gallery', to: 'achievements', arcHeight: 0.5, subtle: true },
];

export const ALL_NODES: PortfolioNode[] = HUBS.flatMap((hub) => [hub, ...hub.children]);

export const NODE_MAP: Record<string, PortfolioNode> = Object.fromEntries(
  ALL_NODES.map((node) => [node.id, node])
);

export const GALLERY_ITEMS: SatelliteSubnode[] =
  HUBS.find((h) => h.id === 'gallery')?.children ?? [];

export function isSatelliteNode(node: PortfolioNode | null | undefined): node is SatelliteSubnode {
  return Boolean(node && 'parentId' in node);
}

export function getNodeById(id: string | null | undefined): PortfolioNode | null {
  if (!id) return null;
  return NODE_MAP[id] ?? null;
}

export function getHubById(id: string | null | undefined): PortfolioHub | null {
  if (!id) return null;
  return HUBS.find((h) => h.id === id) ?? null;
}

export function getParentHub(nodeId: string | null | undefined): PortfolioHub | null {
  const node = getNodeById(nodeId);
  if (!node) return null;
  if (isSatelliteNode(node)) {
    return getHubById(node.parentId);
  }
  return node;
}

export function getRelatedNodeIds(activeNodeId: string | null | undefined): Set<string> {
  if (!activeNodeId) return new Set();
  const related = new Set<string>([activeNodeId]);
  const node = getNodeById(activeNodeId);
  if (!node) return related;

  if (isSatelliteNode(node)) {
    related.add(node.parentId);
  } else if (node.children.length > 0) {
    for (const child of node.children) {
      related.add(child.id);
    }
  }
  return related;
}
