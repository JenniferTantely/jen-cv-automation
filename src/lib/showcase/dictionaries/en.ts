export const en = {
  meta: {
    title: "jen-cv-automation: your resume, as data",
    description:
      "Write your resume once as YAML. Get validated data, a one-page PDF and a pull request in your portfolio. Open source, built to save what is left of your sanity.",
  },
  nav: {
    label: "Main",
    howItWorks: "How it works",
    why: "Why",
    demo: "Demo",
    github: "GitHub",
    language: "Language",
  },
  hero: {
    eyebrow: "Open-source resume automation",
    titleLead: "Your resume,",
    titleAccent: "as data.",
    subtitle:
      "YAML goes in. A polished one-page PDF and a pull request for your portfolio come out. No Word document, no copy-paste.",
    primary: "See how it works",
    secondary: "View on GitHub",
  },
  how: {
    eyebrow: "How it works",
    title: "From a YAML file to your portfolio",
    steps: [
      {
        title: "Write",
        text: "Edit one YAML file per language. A strict schema rejects a missing, empty or unknown field.",
      },
      {
        title: "Check",
        text: "Both languages must tell the same facts. Tests catch a typo before a recruiter does.",
      },
      {
        title: "Print",
        text: "A real browser prints the page to A4. If the text goes past one page, the build fails.",
      },
      {
        title: "Deliver",
        text: "A GitHub Action opens a pull request in the portfolio. You review it, you merge it.",
      },
    ],
  },
  why: {
    eyebrow: "Why",
    title: "Small on purpose",
    tiles: {
      languages: {
        value: "2",
        label: "languages",
        text: "French and English today, built so more can be added.",
      },
      pages: { value: "1", label: "page", text: "A4, checked on every build." },
      secrets: {
        value: "0",
        label: "secrets in the repository",
        text: "The phone number lives in a git-ignored file and a CI secret.",
      },
      review: {
        value: "PR",
        label: "never auto-merged",
        text: "Every update is a pull request you read first.",
      },
      license: {
        value: "AGPL",
        label: "open code",
        text: "Code under AGPL-3.0. The resume text stays all rights reserved.",
      },
      stack: { label: "Built with" },
    },
    stack: ["Next.js", "TypeScript", "Zod", "Playwright", "Bun", "Biome"],
  },
  demo: {
    eyebrow: "Demo",
    title: "What goes in, what comes out",
    subtitle: "A fictional resume, rendered by the real component.",
    yamlLabel: "content/resume.en.yml",
    pageLabel: "A4 page",
    note: "Fictional data. The real resumes are never published here.",
  },
  cta: {
    eyebrow: "Open source",
    word: "Fork it",
    text: "Clone it, replace the YAML with your own and ship your resume.",
    button: "View the repository",
  },
  footer: {
    made: "Made by",
    linksLabel: "Personal links",
    portfolio: "Portfolio",
    github: "GitHub",
    linkedin: "LinkedIn",
    license: "Code: AGPL-3.0. Personal content: all rights reserved.",
  },
};

export type Dictionary = typeof en;
