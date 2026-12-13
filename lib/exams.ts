// Examination catalogue. `label` must match an option in lib/enquiry.ts INTERESTS.
export type Exam = { code: string; label: string; name: string; language: "French" | "English"; purpose: string; levels: string; summary: string; forWho: string };
export const EXAMS: Exam[] = [
  { code: "DELF", label: "DELF", name: "Diplôme d’études en langue française", language: "French", purpose: "Official diplomas and general proficiency", levels: "A1 · A2 · B1 · B2",
    summary: "Official French diplomas awarded by the French Ministry of Education to certify the skills of non-native speakers. A DELF diploma does not expire.",
    forWho: "Learners who want a lasting, recognised qualification at levels A1 to B2." },
  { code: "DALF", label: "DALF", name: "Diplôme approfondi de langue française", language: "French", purpose: "Official diplomas and general proficiency", levels: "C1 · C2",
    summary: "The advanced tier of the official French diplomas, certifying independent and expert command of the language.",
    forWho: "Advanced learners aiming at university study or professional contexts that require a high level of French." },
  { code: "TCF", label: "TCF", name: "Test de connaissance du français", language: "French", purpose: "Official diplomas and general proficiency", levels: "A1 – C2",
    summary: "A standardised test of general French proficiency that reports your result on the CEFR scale.",
    forWho: "Candidates who need a scored proof of level for admission, work or personal goals." },
  { code: "TCF Canada", label: "TCF Canada", name: "Test de connaissance du français pour le Canada", language: "French", purpose: "Immigration and professional pathways", levels: "CEFR-reported",
    summary: "The version of the TCF designed for Canadian immigration and citizenship applications, assessing listening, reading, speaking and writing.",
    forWho: "Candidates preparing a Canadian immigration or citizenship application." },
  { code: "TEF / TEF Canada", label: "TEF / TEF Canada", name: "Test d’évaluation de français", language: "French", purpose: "Immigration and professional pathways", levels: "CEFR-reported",
    summary: "A French proficiency test used for study, work and integration, with a dedicated TEF Canada version for Canadian immigration and citizenship.",
    forWho: "Candidates who need a recognised French test result for professional or immigration purposes." },
  { code: "IELTS", label: "IELTS", name: "International English Language Testing System", language: "English", purpose: "Study, work and migration", levels: "Bands 0 – 9",
    summary: "A widely accepted English test, available in Academic and General Training versions, covering listening, reading, writing and speaking.",
    forWho: "Candidates applying to universities, employers or migration programmes that ask for IELTS." },
  { code: "TOEFL", label: "TOEFL", name: "Test of English as a Foreign Language", language: "English", purpose: "University admission", levels: "Scored test",
    summary: "An English proficiency test used for admission to universities, particularly in North America, assessing reading, listening, speaking and writing.",
    forWho: "Candidates applying to institutions that require a TOEFL score." },
];
export const EXAM_LANGUAGES: ("French" | "English")[] = ["French", "English"];
export const examSlug = (code: string) => code.replace(/\W+/g, "-").toLowerCase();
