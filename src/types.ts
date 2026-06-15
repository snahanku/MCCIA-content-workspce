export type ContentType = "html-template" | "website" | "slide" | "document";

export interface TemplatePreset {
  id: string;
  name: string;
  description: string;
  iconName: string;
  defaultPrompt: string;
}

export interface SlideData {
  title: string;
  subtitle?: string;
  layout: "title" | "bullets" | "split" | "stats" | "quote";
  scheme: "brand" | "light" | "dark";
  bullets?: string[];
  stats?: { value: string; label: string }[];
  splitText?: { left: string; right: string };
  quote?: { text: string; author: string };
}

export interface WorkspaceProject {
  id: string;
  title: string;
  type: ContentType;
  prompt: string;
  modeDetail: string;
  content: string; // HTML source, JSON string, or Markdown text
  createdAt: string;
  presetId?: string;
  slideCount?: number;
}

export const STYLE_VIBES = [
  { id: "modern-minimal", name: "Modern Minimalist", description: "Generates visual designs with clean negative space, off-white aesthetics, and high-end geometric borders." },
  { id: "vibrant-tech", name: "Vibrant Tech", description: "Uses rich neon-blue gradients, high contrast controls, dark backgrounds, and futuristic accents." },
  { id: "sleek-slate", name: "Sleek Slate", description: "Clean industrial aesthetic with deep dark slate/charcoal tones, thin light borders, and elegant layout grids." },
  { id: "warm-organic", name: "Warm Editorial", description: "Emphasizes soft sepia/earthy tones, exquisite serif headlines, ample letter-spacing, and highly thoughtful spacing." }
];

export const CONTENT_TYPE_METADATA = {
  "html-template": {
    label: "Transactional HTML",
    shortLabel: "Emails",
    description: "Responsive transactional emails, marketing digests, newsletters, and system notifications.",
    templates: [
      {
        id: "saas-welcome",
        name: "SaaS Welcome Greeting",
        description: "Elegant onboarding email greeting newly registered users.",
        iconName: "Check",
        defaultPrompt: "Create a beautiful, modern welcome email for newly onboarded customers of our cloud finance tool 'TrustLedger'. Include a personalized hero banner, 3 clear starting step checklists, a prominent login button, and contact details."
      },
      {
        id: "newsletter-weekly",
        name: "Weekly Technology Digest",
        description: "Curated clean marketing newsletter style.",
        iconName: "Mail",
        defaultPrompt: "Draft a highly readable weekly digest newsletter for 'NextGen Tech'. Include a lead article section with bold typography, a grid format for 2 secondary articles, custom bullet points, button CTAs, and a social footer."
      },
      {
        id: "password-reset",
        name: "Security Transactional Alert",
        description: "Clear, trustworthy transactional verification alert.",
        iconName: "Lock",
        defaultPrompt: "Generate a secure password reset transactional email notify alert for 'VaultGate Secure'. Outline clear security alerts, a custom security code card section, a primary call-to-action button, and security tips warning details."
      }
    ]
  },
  "website": {
    label: "Website Lander",
    shortLabel: "Websites",
    description: "Responsive web layouts, agency mainpages, single-page profiles, and service pages with CSS.",
    templates: [
      {
        id: "saas-lander",
        name: "AI Landing Page",
        description: "High-converting modern landing page.",
        iconName: "Globe",
        defaultPrompt: "Build a single page SaaS corporate layout for 'OptimaFlow', an AI calendar assistant. Include a grand header, interactive looking features grid, pricing tier cards, FAQ accordion, and footer."
      },
      {
        id: "dev-portfolio",
        name: "Minimalist Portfolio",
        description: "Exquisite visual profile for developers & creators.",
        iconName: "User",
        defaultPrompt: "Create an ultra-premium professional portfolio website page for an elite design architect. Highlight sections for works, projects, philosophy quote, testimonials, and a custom contact form."
      },
      {
        id: "startup-page",
        name: "FinTech Landing Page",
        description: "Secure, highly trustworthy financial app landing page.",
        iconName: "DollarSign",
        defaultPrompt: "Generate a beautiful modern fintech landing page focusing on cash flows and security tracking. Detail interactive product modules, statistics grid, trust indicators, and visual CTA."
      }
    ]
  },
  "slide": {
    label: "PowerPoint Deck",
    shortLabel: "Slides",
    description: "C-suite presentations, investor pitch decks, team reviews, or launch sequences (JSON structured).",
    templates: [
      {
        id: "investor-pitch",
        name: "Investor Pitch Deck",
        description: "A high-stakes venture capital funding deck.",
        iconName: "Presentation",
        defaultPrompt: "Draft a modern investor presentation slide deck for a modular green energy startup 'Helios'. Cover problem definition, solution, market size metrics slide, core product technology, business model, team showcase, and the funding request."
      },
      {
        id: "product-launch",
        name: "Product Launch Deck",
        description: "Exquisite product launch & feature presentation deck.",
        iconName: "Tv",
        defaultPrompt: "Synthesize an interactive slide pitch deck describing the global rollout of our enterprise productivity engine. Keep bullets punchy, include a customer testimonials quote slide, and core statistics."
      },
      {
        id: "sales-deck",
        name: "Premium B2B Sales Deck",
        description: "A customer-ready business solution proposal.",
        iconName: "TrendingUp",
        defaultPrompt: "Formulate a persuasive business-to-business sales pitch deck highlighting return on investment (ROI), client paint points, our service architecture tier splits, trust metrics, and next onboarding steps."
      }
    ]
  },
  "document": {
    label: "Structured Document",
    shortLabel: "Docs",
    description: "Standard strategic proposals, PRDs, detailed project writeups, and standard blogs in Markdown.",
    templates: [
      {
        id: "prd-doc",
        name: "Product Spec (PRD)",
        description: "In-depth functional software specifications.",
        iconName: "FileText",
        defaultPrompt: "Write a complete Product Requirements Document (PRD) for a collaborative Kanban boards engine with offline sync. Include an executive summary table, product scopes, functional user stories, and a detailed Release Timeline."
      },
      {
        id: "strategy-proposal",
        name: "Strategy Proposal",
        description: "High-level strategic initiative outline.",
        iconName: "Compass",
        defaultPrompt: "Draft an analytical corporate expansion strategy proposal tracking global logistics entries. Structure SWOT grids, market timelines checklist block, core risks callout, and projected execution metrics."
      },
      {
        id: "blog-outline",
        name: "SEO Blog Outline",
        description: "Comprehensive SEO-ready longform content roadmap.",
        iconName: "PenTool",
        defaultPrompt: "Generate a highly structured SEO blog outline on 'The Evolution of Design Systems in Post-AI Workflow'. Supply rich headings, section checklists, code references, and an introductory meta card Table."
      }
    ]
  }
};
