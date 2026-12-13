# Launch checklist (honest status)

## Tests that actually ran and passed (in the build environment, no internet)
- Redesign phase: 17 unit tests total (8 new): all nav/footer/static links resolve to pages, homepage is public, all 7 required exams present and grouped, no affiliation claimed by default, Netlify form markup matches what the browser submits, no secrets in client files.
- 9 unit tests via `npm test` equivalent: redirect safety, upload validation, price parsing, progress maths, pagination/search sanitising, certificate PDF structure and escaping.
- Generated certificate PDF independently validated with qpdf, pypdf and pdftotext (accented names preserved).
- TypeScript compiler run: no syntax errors and no type errors other than those caused by packages that could not be installed. This is NOT a full type check.
- Internal link check: every static link points to an existing page.
- Secrets scan of the package: no keys found.

## Tests that FAILED
- None known. (One of my own tests failed during development because of a test bug, fixed.)

## Could NOT be run here (no internet, no Postgres)
- `npm install`, full `npm run typecheck`, `npm run build`.
- `supabase/schema.sql`, `patch.sql` and `tests/rls_test.sql` have never been executed. SQL typos are possible. Run them in a DEV project first and tell me any error.
- Registration, login, email confirmation, password reset, enrolment, payment approval, lesson unlocking, uploads/downloads, certificates end to end.
- Resend email, Netlify deployment, mobile layout on a real phone.

## Your steps (one at a time)
1. `npm install`, then `npm run typecheck` and `npm run build`. Send me any error text.
2. Create a NEW Supabase dev project; run `supabase/schema.sql`; then run `supabase/tests/rls_test.sql` (expect "RLS TESTS PASSED").
3. Set Auth redirect URLs; register; make yourself admin (README step 4).
4. Add one real test course with 2 lessons and a material; test as a second learner account: request, pay (fake reference), approve, complete, certificate PDF.
5. Check on your Android phone.
6. Replace logo, About/Privacy/Terms text (legal review), set up Resend domain.
7. Only then create/point a production Supabase project and Netlify site.

## Known limitations
- Admin lists have no sorting; payments page shows the oldest 50 pending items.
- Certificate PDF uses standard fonts (no logo, basic design); no public verification page.
- Uploads limited to 4 MB. No refunds tracking. Lessons are plain text.
- Reordering lessons after learners have progress changes which lessons are locked for them.
- No automated browser (end-to-end) tests.

## Redesign: NOT verified here
- Visual appearance has not been rendered in a browser or on a phone; check every page on your Android device.
- `npm run build` (including Google font download) and the live Netlify Forms delivery to the Gmail inbox are untested until you deploy and send a test enquiry (README: Enquiry emails).
