# SALVERA Academy

Online English and French language academy: public catalogue, learner portal, admin dashboard, manual payment verification, sequential lessons, progress tracking, PDF certificates.
Stack: Next.js 14 (App Router), TypeScript, Tailwind, Supabase (Auth, Postgres, Storage, RLS), Resend (optional email), Netlify.

This is a **separate project**. It never touches any existing SALVERA site or database. Use a NEW (development) Supabase project first.

## What you need (accounts that are yours)
- Supabase account: create a NEW project (free tier is fine for testing).
- GitHub account: a NEW repository for this project.
- Netlify account: to host it.
- Resend account (optional): only needed for email. Without it the site works and emails are skipped.

## 1. Run it on your computer (needs Node 20 or newer; tests need Node 22+)
```
npm install
cp .env.example .env.local
```
Open `.env.local` and fill in your NEW Supabase project's values (Supabase > Project Settings > API):
`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `NEXT_PUBLIC_SITE_URL=http://localhost:3000`.
Leave `SUPABASE_SERVICE_ROLE_KEY` empty at first (it only adds learner emails to the admin Learners page).

## 2. Create the database
Supabase > SQL Editor > New query > paste the whole of `supabase/schema.sql` > Run.
(If you already ran an earlier version of the SQL in a development project, run only `supabase/patch.sql`. It is safe to run twice.)

## 3. Supabase Auth settings
Authentication > URL Configuration: set Site URL to your site address and add `http://localhost:3000/auth/callback` and `https://YOUR-SITE/auth/callback` to Redirect URLs.
Without this, email confirmation and password reset links will fail.

## 4. Start and create the first admin
```
npm run dev
```
Open http://localhost:3000/register and register. Then in the Supabase SQL Editor run (use your own user id from Authentication > Users):
```
update profiles set role='admin' where id='PASTE-USER-ID-HERE';
```
Log in and open /admin.

## 5. Check quality
```
npm run typecheck
npm test
npm run build
```
Then run `supabase/tests/rls_test.sql` in the SQL Editor of the DEV project. It must end with the notice `RLS TESTS PASSED` and rolls everything back.

## 6. Deploy (Netlify)
1. Push this folder to a NEW GitHub repository (`.env.local` is ignored by git; never upload it).
2. Netlify > Add new site > Import from GitHub. Build command `npm run build` (already in `netlify.toml`).
3. Netlify > Site settings > Environment variables: add every name from `.env.example`. Set `NEXT_PUBLIC_SITE_URL` to your Netlify address. `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY` stay server-side (no `NEXT_PUBLIC_` prefix).
4. Add the Netlify address `/auth/callback` to Supabase redirect URLs (step 3 above). Deploy.
Do not point this at a production database until the checklist in `LAUNCH_CHECKLIST.md` is done on a development project.

## 7. Content
Admin > Courses > New course. Add lessons (use Move up/down to order), upload materials (tick "Learners may download" or learners will not see the file), then tick Published. Replace `public/logo.svg` with your logo.

## How the main workflow works
Learner requests enrolment (no access) > you send payment instructions privately > learner submits reference/evidence > you approve or reject in Admin > Payments > approval activates the course > lessons unlock one at a time > when all are complete you issue the certificate in Admin > Enrolments > learner downloads the PDF.
Security is enforced in the database (Row Level Security), not just in the pages.

## Enquiry emails (Netlify Forms, no Resend needed)
The enquiry form posts to Netlify Forms (static form in `public/__forms.html`) AND saves a copy in Supabase (Admin > Enquiries).
One-time setup in Netlify after the first deploy of this version:
1. Netlify > your site > Forms: confirm a form named `enquiry` is listed (it appears after the deploy; if not, redeploy with "Clear cache and deploy").
2. Netlify > Project configuration > Notifications > Emails and webhooks > Form submission notifications > Add notification > Email notification.
3. Email to notify: `verbaacademy.enq@gmail.com`; Form: `enquiry`. Save.
4. Send a test enquiry from the live site, then check Netlify > Forms and the Gmail inbox (also the spam folder the first time).
Netlify's free plan includes 100 form submissions per month. Every enquiry is also kept in Supabase.

## Editing content
- Exams: `lib/exams.ts`. Navigation and levels: `lib/site.ts`. Public email in the footer: `SITE.publicEmail` (empty by default).
- Affiliations: add verified entries to `SITE.affiliations` in `lib/site.ts`; a section appears on the Exam Preparation page only when the list is not empty.
- Logo: replace `public/logo.svg`.


## Paystack per-lesson payments

Paystack checkout is server-initialized at `/api/paystack/initialize`; callbacks and webhooks both re-query Paystack before recording verification. Verified transactions remain pending SALVERA approval. The learner interface retains the manual bank/mobile-money reference and evidence route. Configure `PAYSTACK_SECRET_KEY` only as a server-side Netlify environment variable, and configure the Paystack webhook URL as `https://YOUR-SITE/api/paystack/webhook` with the `charge.success` event. Set `NEXT_PUBLIC_SITE_URL` to the canonical deployed site URL.

Apply `supabase/per_lesson_paystack.sql` only after confirming the live database already has the per-lesson schema from `supabase/per_lesson_payments.sql` (including `lesson_id`, `sequence_no`, `required_to_complete`, `lesson_completions`, `amount`, and the current payment status values). The Paystack migration is an extension, not a replacement for the per-lesson migration. Test in a separate Supabase project and with Paystack test keys before production.
