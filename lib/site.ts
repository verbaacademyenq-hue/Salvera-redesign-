// Single place for navigation, levels and (optional) public contact details. Pure data: safe to import anywhere.
export const SITE = {
  name: "SALVERA",
  tagline: "Online English & French Language Academy",
  // Optional: set to an address to show it publicly in the footer and contact section. Left empty on purpose.
  publicEmail: "" as string,
  // Add VERIFIED affiliations only. Nothing renders while this list is empty.
  // Example: { name: "Name of institution", description: "What the relationship is", url: "https://..." }
  affiliations: [] as { name: string; description?: string; url?: string }[],
};
export const NAV: [string, string][] = [
  ["About", "/about"], ["Programmes", "/programmes"], ["Catalogue", "/catalogue"],
  ["Exam Preparation", "/exam-preparation"], ["How It Works", "/how-it-works"], ["Contact", "/contact"],
];
export const FOOTER_LEGAL: [string, string][] = [["Privacy Policy", "/privacy"], ["Terms and Conditions", "/terms"]];
export const ACCOUNT_LINKS: [string, string][] = [["Log in", "/login"], ["Register", "/register"]];
export const LEVELS = [
  { code: "Pre-A1", name: "Foundation", blurb: "First words, sounds and everyday phrases for absolute beginners." },
  { code: "A1", name: "Beginner", blurb: "Understand and use familiar expressions; introduce yourself and ask simple questions." },
  { code: "A2", name: "Elementary", blurb: "Handle routine exchanges and describe your background and immediate needs." },
  { code: "B1", name: "Intermediate", blurb: "Cope with most everyday situations; describe experiences, plans and opinions." },
  { code: "B2", name: "Upper intermediate", blurb: "Interact fluently and spontaneously; follow complex texts and argue a point of view." },
] as const;
