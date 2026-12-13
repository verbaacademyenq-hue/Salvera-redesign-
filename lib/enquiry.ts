// Pure helpers/constants shared by the enquiry form, the server action and the tests.
export const LANGUAGES = ["English", "French", "Both English and French", "Not sure yet"];
export const LEVEL_OPTIONS = ["Complete beginner (Pre-A1)", "A1", "A2", "B1", "B2", "Not sure"];
export const INTERESTS = ["General English course", "General French course", "DELF", "DALF", "TCF", "TCF Canada", "TEF / TEF Canada", "IELTS", "TOEFL", "Other or not sure"];
export const ENQUIRY_FIELDS = ["name", "email", "language", "level", "interest", "message"] as const;
export function composeMessage(f: { language?: string; level?: string; interest?: string; message: string }): string {
  const lines = [f.language && `Language of interest: ${f.language}`, f.level && `Current level: ${f.level}`, f.interest && `Programme or examination: ${f.interest}`].filter(Boolean);
  return `${lines.join("\n")}${lines.length ? "\n\n" : ""}Learning goals:\n${f.message.trim()}`;
}
