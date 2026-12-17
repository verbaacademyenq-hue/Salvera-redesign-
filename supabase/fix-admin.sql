-- SALVERA ADMIN REPAIR (data repair only; no tables or policies are dropped or recreated).
-- Edit ONLY the email on the line marked  <<< EDIT >>>  then run the whole file once in the SQL Editor.
-- It is safe to run twice. It does NOT touch courses, lessons, enrolments, payments or any learner data.

-- 1. Lets the SQL Editor promote an administrator (the older guard blocked it). Same function as patch.sql.
create or replace function block_role_change() returns trigger language plpgsql as
$$ begin
  if new.role<>old.role and current_user not in ('postgres','supabase_admin','service_role') and not is_admin() then
    raise exception 'role change not allowed'; end if;
  return new; end $$;

-- 2. Creates the missing profile row for any login that has none (profile rows are what role checks read).
insert into profiles(id, full_name)
select u.id, u.raw_user_meta_data->>'full_name' from auth.users u
where not exists (select 1 from profiles p where p.id = u.id);

-- 3. Makes ONE account an administrator.
update profiles set role = 'admin'
where id = (select id from auth.users where lower(email) = lower('PUT-ADMIN-EMAIL-HERE'));   -- <<< EDIT >>>

-- 4. OPTIONAL: if that account never confirmed its email, remove the leading "--" to confirm it (changes auth.users).
-- update auth.users set email_confirmed_at = now() where lower(email) = lower('PUT-ADMIN-EMAIL-HERE') and email_confirmed_at is null;   -- <<< EDIT >>>

-- Result: shows the account that is now an administrator (should be exactly one row, your email).
select u.email, p.role from auth.users u join profiles p on p.id = u.id where p.role = 'admin';
