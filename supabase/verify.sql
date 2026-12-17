-- SALVERA HEALTH CHECK (READ-ONLY: it only reads, it changes nothing; safe on any project).
-- Supabase SQL Editor shows only the LAST result, so run QUERY A, read it, then run QUERY B.
-- Every row in A should say OK. Send me any row that does not.

-- ===== QUERY A: structure =====
select label, case when ok then 'OK' else 'MISSING / FAIL' end as status from (values
 ('table profiles', to_regclass('public.profiles') is not null),
 ('table courses', to_regclass('public.courses') is not null),
 ('table lessons', to_regclass('public.lessons') is not null),
 ('table materials', to_regclass('public.materials') is not null),
 ('table enrolments', to_regclass('public.enrolments') is not null),
 ('table payments', to_regclass('public.payments') is not null),
 ('table lesson_progress', to_regclass('public.lesson_progress') is not null),
 ('table certificates', to_regclass('public.certificates') is not null),
 ('table enquiries', to_regclass('public.enquiries') is not null),
 ('RLS on profiles', coalesce((select relrowsecurity from pg_class where oid = to_regclass('public.profiles')), false)),
 ('RLS on enrolments', coalesce((select relrowsecurity from pg_class where oid = to_regclass('public.enrolments')), false)),
 ('RLS on payments', coalesce((select relrowsecurity from pg_class where oid = to_regclass('public.payments')), false)),
 ('RLS on lessons', coalesce((select relrowsecurity from pg_class where oid = to_regclass('public.lessons')), false)),
 ('function is_admin', to_regproc('public.is_admin') is not null),
 ('function has_access', to_regproc('public.has_access') is not null),
 ('function lesson_unlocked', to_regproc('public.lesson_unlocked') is not null),
 ('function course_outline', to_regproc('public.course_outline') is not null),
 ('function move_lesson', to_regproc('public.move_lesson') is not null),
 ('function can_read_material', to_regproc('public.can_read_material') is not null),
 ('trigger: profile created on signup', exists(select 1 from pg_trigger where tgname = 'on_auth_user_created')),
 ('trigger: role-change guard', exists(select 1 from pg_trigger where tgname = 'profiles_role_guard')),
 ('role guard allows SQL-editor promotion (needs patch.sql if FAIL)', coalesce(pg_get_functiondef(to_regproc('public.block_role_change')) like '%service_role%', false)),
 ('storage bucket materials is private', coalesce((select not public from storage.buckets where id = 'materials'), false)),
 ('storage bucket payment-evidence is private', coalesce((select not public from storage.buckets where id = 'payment-evidence'), false))
) as t(label, ok)
order by 2, 1;  -- failures first

-- ===== QUERY B: your data (run after A) =====
-- select 'auth users' as item, count(*)::text as value from auth.users
-- union all select 'profile rows', count(*)::text from public.profiles
-- union all select 'users WITHOUT a profile (should be 0)', count(*)::text from auth.users u where not exists (select 1 from public.profiles p where p.id = u.id)
-- union all select 'users with unconfirmed email', count(*)::text from auth.users where email_confirmed_at is null
-- union all select 'administrator profiles (need at least 1)', count(*)::text from public.profiles where role = 'admin'
-- union all select 'administrator email', u.email from auth.users u join public.profiles p on p.id = u.id where p.role = 'admin';
-- (Remove the leading "-- " from the lines of QUERY B, then run it.)
