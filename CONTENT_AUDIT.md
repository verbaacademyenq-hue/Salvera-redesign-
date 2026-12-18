# SALVERA lesson content audit and repair report

## 1. Evidence available to me
| Course (public catalogue) | Lessons claimed in its public description |
|---|---|
| French Pre-A1 | 5 |
| French A1 | 39 |
| French A2 | 48 |
| French B1 | 48 |
| French B2 | 48 |
| English A1 | 12 |
| English A2 | 12 |
| English B1 | 60 |
| English B2 | 48 |
English Pre-A1 is not published (the Programmes page shows "Coming soon"). Nine courses are published, as you described.
Observation (not proof): English A1 and A2 claim 12 lessons each while English B1/B2 claim 60/48 and every French course 39-48. If A1/A2 were meant to be full-length, they are the first candidates for shortening.

## 2. What I could NOT verify (be clear)
- The lessons themselves: they are locked to enrolled learners, so I cannot read them from outside, and I have no database access.
- Original sources: the project available to me contains NO DOCX, JSON, CSV or import-SQL course files (only code and the platform SQL). I therefore could not compare, and I restored nothing. I will not guess or reconstruct lessons.

## 3. Causes found in the code
1. RAW HTML: the lesson page printed the stored text as plain text, so any lesson stored as HTML displayed as tags. FIXED (section 4).
2. SHORTENING: saving a lesson in the admin editor silently cut it to 50,000 characters, with no warning. Any lesson longer than that, once edited or re-saved there, lost its tail. FIXED: nothing is cut any more.
3. Course description / overview fields refused long text (5,000 / 10,000 characters) with a generic error. Raised to 20,000 / 100,000.
4. Lesson numbering showed the stored position, so gaps (after deletes or imports) appeared as missing lessons. Lists now number 1, 2, 3 in order.
Import scripts are the other possible cause of shortening; they are not in what I can see.

## 4. Repairs made (code only, no data touched)
- lib/richtext.ts + components/LessonBody.tsx: lessons stored as HTML render as formatted content (headings, lists, tables, emphasis, audio, images, lang tags). HTML stored escaped (shown as raw tags) is decoded once. Plain text is shown exactly as written. Scripts, event handlers, unsafe links and styles are removed. Code examples inside <pre>/<code> stay readable as text.
- app/globals.css: lesson typography in the existing brand colours (no redesign).
- Admin editor: no truncation; lessons over 400,000 characters are refused with a message; each lesson shows its character count and a "Preview as a learner" link.
- Unchanged: authentication, payments, pricing, RLS policies, sequential unlocking, branding. Tests confirm the unlock and access code paths are intact.
- Backups of every edited file: backup-before-content-fix/.

## 5. What I need to restore lessons (nothing else will work)
A. Run supabase/audit-content.sql (read-only) and send me QUERY A and QUERY B results.
B. Send the original source files (DOCX/JSON/SQL/scripts), or the output of the Termux commands in my message, so I can compare lesson by lesson and prepare a restore script (as a NEW file, reviewed by you; nothing runs against production without your approval).
