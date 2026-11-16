/**
 * Single source of truth for all portfolio content.
 * Everything here is taken from the CV (public/CV/Abdessamad_BOUIH_FlowCV_Resume_2026-11-10.pdf).
 * Do not add facts that are not on the CV. Optional fields (stack, context) stay
 * undefined until there is something verified to put in them.
 */

export const person = {
  name: "Abdessamad Bouih",
  firstName: "Abdessamad",
  lastName: "Bouih",
  role: "Front-End / Full-Stack Developer",
  // Most of the CV (training + internships) is in Ouarzazate.
  base: "Ouarzazate, Morocco",
  baseShort: "Ouarzazate, MA",
  coordinates: { lat: "30.92°N", lon: "6.89°W" },
  timezone: "Africa/Casablanca",
  cv: "/CV/Abdessamad_BOUIH_FlowCV_Resume_2026-11-10.pdf",
} as const;

export const contact = {
  email: "bouihabdessamad5@gmail.com",
  linkedin: {
    label: "linkedin.com/in/abdessamadbouih",
    href: "https://www.linkedin.com/in/abdessamadbouih",
  },
  github: {
    label: "github.com/abdessamad10bouih",
    href: "https://github.com/abdessamad10bouih",
  },
} as const;

export type TimelineEntry = {
  kind: "work" | "education";
  title: string;
  org: string;
  start: string; // MM/YYYY as on the CV
  end?: string; // omit when not known
  location?: string;
  summary: string;
};

/** Sorted newest first. Copy is condensed from the CV, not extended. */
export const timeline: TimelineEntry[] = [
  {
    kind: "work",
    title: "Front-End Next.js Intern",
    org: "IMFA Solutions",
    start: "03/2026",
    end: "06/2026",
    location: "Oujda (Remote)",
    summary:
      "Built the interface, forms and conversation-management features of an AI-based web application in React and Next.js — keeping it simple to use, fast, and close to what users need.",
  },
  {
    kind: "work",
    title: "Front-End React Intern",
    org: "Algorium Academy",
    start: "10/2025",
    end: "02/2026",
    location: "Ouarzazate",
    summary:
      "Created user interfaces and shipped new features for web applications, working closely with design and development teams on functionality, quality and ease of use.",
  },
  {
    kind: "education",
    title: "Bootcamp — Front-End React Developer",
    org: "JobInTech",
    start: "10/2025",
    end: "02/2026",
    location: "Ouarzazate",
    summary:
      "Specialized front-end training in React. Built responsive web interfaces and reusable components for web applications.",
  },
  {
    kind: "work",
    title: "Full-Stack React.js Intern",
    org: "OFPPT Ouarzazate",
    start: "01/2025",
    end: "02/2025",
    summary:
      "Built internal applications to streamline administrative operations: dashboards, forms and management interfaces with secure access, used to organize and track tasks.",
  },
  {
    kind: "education",
    title: "Specialized Technician — Full-Stack Web Development",
    org: "OFPPT",
    start: "09/2023",
    end: "07/2025",
    location: "Ouarzazate",
    summary:
      "Full-stack training across front end, back end and databases, with several hands-on projects covering each stage of building a web application.",
  },
];

export const certifications = [
  { date: "11/2025", issuer: "Codecademy", title: "Learn React JS" },
  { date: "11/2025", issuer: "Codecademy", title: "Learn JavaScript" },
  { date: "11/2025", issuer: "Codecademy", title: "Learn TypeScript" },
  { date: "10/2025", issuer: "Codecademy", title: "Learn HTML" },
  { date: "10/2025", issuer: "Codecademy", title: "Learn CSS" },
] as const;

export type Project = {
  id: string;
  name: string;
  role: string;
  summary: string;
  stack?: string[]; // only when the CV names it
  context?: string;
  /** Short label that fits inside an orb. */
  short: string;
  /** Fill these in when ready. Empty strings render as "coming soon". */
  links: { live: string; code: string };
  /** Preview image path, e.g. "/images/projects/lfahem.jpg" (landscape works best). Empty = placeholder. */
  image: string;
};

export const projects: Project[] = [
  {
    id: "lfahem",
    short: "Lfahem",
    name: "Lfahem",
    role: "Contributor — UI development",
    summary:
      "Worked on the Lfahem application's interface: conversation screens, reusable components and web features, built together with the project's other teams.",
    stack: ["React", "Next.js"],
    links: { live: "", code: "" },
    image: "",
  },
  {
    id: "HonoAgency",
    short: "HonoAgency",
    name: "HonoAgency",
    role: "Designed & developed",
    summary:
      "A landing page for an agency offering AI-powered social media content creation, user-generated content (UGC), and website design and development.",
    stack: ["React", "Next.js"],
    links: { live: "https://honoagency.vercel.app/", code: "" },
    image: "",
  },
  {
    id: "Noire",
    short: "Noire",
    name: "Noire",
    role: "Designed & developed",
    summary:
      "A landing page for Noiré, a fashion brand, showcasing its collections and visual identity through a polished, editorial-inspired experience.",
    stack: ["React", "Next.js"],
    links: { live: "https://noire-lovat.vercel.app/", code: "" },
    image: "/images/projects/noire.jpg",
  },
  {
    id: "sgp-spa",
    short: "SGP_SPA",
    name: "SGP_SPA",
    role: "Contributor",
    summary:
      "An internal OFPPT platform for managing official certificates. I implemented management interfaces, forms and tools that make the administrative work easier to organize.",
    context: "Internal — OFPPT",
    links: { live: "", code: "" },
    image: "",
  },
  {
    id: "inkovera",
    short: "Inkovera",
    name: "Inkovera",
    role: "Designed & developed",
    summary:
      "A tool that generates academic project reports automatically. It produces structured documents so students and project owners spend less time assembling technical reports.",
    links: { live: "https://www.inkovera.com/", code: "" },
    image: "",
  },
  {
    id: "quicko",
    short: "Quicko",
    name: "Quicko",
    role: "Designed & developed",
    summary:
      "A bidding platform developed as a freelance project, bringing clients and service providers together to post and manage bids.",
    links: { live: "https://qwicko.vercel.app/", code: "" },
    image: "",
  },
  {
    id: "spalune",
    short: "Spalune",
    name: "Spalune",
    role: "Contributor",
    summary:
      "A spa-management platform. I implemented web interfaces, online booking and the management tools used to track activity and appointments.",
    links: { live: "https://spalune.vercel.app/", code: "" },
    image: "",
  },
  {
    id: "pandastore",
    short: "PandaStore",
    name: "PandaStore",
    role: "Developed",
    summary:
      "An e-commerce site with product management, a shopping cart and search, in a simple interface that adapts to any device.",
    links: { live: "", code: "" },
    image: "",
  },
  {
    id: "valorant",
    short: "Valorant",
    name: "Valorant Landing Page",
    role: "Built",
    summary:
      "An interactive page inspired by the Valorant game universe — animations, visual transitions and interactive elements, made to hold up across devices.",
    stack: ["React", "GSAP"],
    links: { live: "https://valorant-green.vercel.app/", code: "" },
    image: "",
  },
  {
    id: "portfolio",
    short: "Portfolio",
    name: "Portfolio",
    role: "Designed & developed",
    summary:
      "My personal site for showing projects and skills — the one you are on, rebuilt as an ASCII archive.",
    stack: ["Next.js", "GSAP"],
    links: { live: "", code: "" },
    image: "",
  },
];

/** Everything below comes straight from the CV's Technical Skills list. */
export type SkillCategory = {
  id: string;
  label: string;
  items: { name: string; mark: string }[];
};

export const skills: SkillCategory[] = [
  {
    id: "frontend",
    label: "Frontend",
    items: [
      { name: "React", mark: "</>" },
      { name: "Next.js", mark: "N" },
      { name: "TypeScript", mark: "TS" },
      { name: "JavaScript (ES6+)", mark: "JS" },
      { name: "HTML", mark: "<>" },
      { name: "CSS", mark: "{}" },
      { name: "Tailwind CSS", mark: "tw" },
    ],
  },
  {
    id: "interface",
    label: "UI & Motion",
    items: [
      { name: "Design Systems", mark: "Aa" },
      { name: "Shadcn UI", mark: "/" },
      { name: "Chakra UI", mark: "C" },
      { name: "Framer Motion", mark: "~" },
      { name: "GSAP", mark: "→" },
      { name: "React Hook Form", mark: "[_]" },
    ],
  },
  {
    id: "backend",
    label: "Backend",
    items: [
      { name: "REST API", mark: "GET" },
      { name: "Express", mark: "ex" },
      { name: "Laravel (PHP)", mark: "L" },
    ],
  },
  {
    id: "data",
    label: "Databases",
    items: [
      { name: "MongoDB", mark: "{ }" },
      { name: "MySQL", mark: "SQL" },
      { name: "Supabase", mark: "DB" },
    ],
  },
  {
    id: "tools",
    label: "Tools",
    items: [{ name: "Git & GitHub", mark: "git" }],
  },
];

export const languages = [
  { name: "Arabic", level: "Native" },
  { name: "English", level: "Fluent" },
  { name: "French", level: "Intermediate" },
] as const;

export const interests = ["Artificial intelligence", "Vibe coding", "Learning new technologies"] as const;

export const sections = [
  { id: "index", label: "Index" },
  { id: "about", label: "About" },
  { id: "work", label: "Work" },
  { id: "experience", label: "Experience" },
  { id: "stack", label: "Stack" },
  { id: "process", label: "Process" },
  { id: "contact", label: "Contact" },
] as const;
