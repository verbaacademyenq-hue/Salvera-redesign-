# SALVERA auth repair: what YOU must set (Supabase dashboard, about 5 minutes, no code)

## 1. URL Configuration (Authentication > URL Configuration)
- Site URL: `https://salvera-redesign.netlify.app`  (NOT localhost)
- Redirect URLs: add `https://salvera-redesign.netlify.app/auth/callback` and `https://salvera-redesign.netlify.app/**`
Without this, Supabase sends reset and confirmation links to the wrong place.

## 2. Email templates (Authentication > Email Templates). Recommended on Android.
These links work even when the email opens in a different browser or app than the one you requested it from.
- Reset Password: set the button link to
  `{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=recovery&next=/reset-password`
- Confirm signup: set the button link to
  `{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=signup&next=/dashboard`
(The app also still accepts Supabase's default links.)

## 3. Email sending limit (Authentication > Emails / SMTP)
Supabase's built-in sender allows only a few emails per hour and often lands in spam. If reset emails do not arrive, or the app says "The email limit has been reached", set up custom SMTP (a free Gmail address with an app password works). Enquiry emails use Netlify and are not affected.

## 4. Check the database (SQL Editor)
1. Run QUERY A in `supabase/verify.sql`. Every row should say OK. It only reads.
2. If your admin cannot enter /admin: edit the email in `supabase/fix-admin.sql` and run it once. It repairs missing profile rows and sets that one account to administrator. It deletes nothing.
3. After login, open Dashboard > Account: it shows "Account type: Administrator".
