# Changes in the completion phase
Verified the delivered ZIP against the earlier audit claims (all 12 file-level claims confirmed), then:
- Added Programmes and Exam Preparation pages (built from published courses; no invented content) and put them in the navigation. Catalogue now filters by level.
- Lesson reordering: Move up / Move down, done by an atomic database function (`move_lesson`, admin only).
- Certificates: real downloadable PDF (`/certificate/[id]/pdf`), dependency-free generator, access limited by RLS to the owner or an admin.
- Admin: search and pagination (courses, learners, enquiries; paging for enrolments with status filter, certificates), clear success/error messages for every action, validated inputs, confirmations on destructive actions. Admin check now runs before input parsing.
- Security/bug fixes found: enrolled learners crashed the dashboard if their course was unpublished (new policy `c_enrolled`, dashboard guard); storage buckets now have 4 MB limit and evidence MIME-type limits server-side.
- Tests: 9 unit tests (was 5); SQL RLS test script extended (materials, payments, drafts, reorder).
- Docs: rewritten README, LAUNCH_CHECKLIST.md. Removed stray `tsconfig.tsbuildinfo` from the package.

# Redesign phase
New design system (Playfair Display + Source Sans 3, navy/forest/white), sticky header with mobile menu, navy footer, public marketing homepage (hero, programmes, latest published courses, CEFR pathway, exam preparation, teaching approach, why SALVERA, enrolment steps, enquiry form), rebuilt Exam Preparation page (DELF, DALF, TCF, TCF Canada, TEF / TEF Canada, IELTS, TOEFL), restyled Programmes, Catalogue, About, How It Works, Contact and account pages. Enquiry form now collects name, email, language, level, programme/exam and goals; it posts to Netlify Forms and saves to Supabase.
No changes to: authentication, server actions for enrolment/payments/lessons/certificates, database schema or RLS, environment variable names.
