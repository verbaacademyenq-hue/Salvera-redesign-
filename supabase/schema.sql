-- SALVERA Academy FINAL schema (fresh install). Includes the security patch at the end. Run in a NEW/dev Supabase project first, not production.
create extension if not exists pgcrypto;
create type user_role as enum ('learner','admin');
create type cefr as enum ('Pre-A1','A1','A2','B1','B2');
create type pay_status as enum ('pending','approved','rejected');
create type enrol_status as enum ('requested','active','suspended','completed');

create table profiles(id uuid primary key references auth.users on delete cascade,
  full_name text, role user_role not null default 'learner', created_at timestamptz default now());
create table courses(id uuid primary key default gen_random_uuid(), title text not null,
  language text not null check (language in ('English','French')), level cefr not null,
  description text, objectives text[] default '{}', content_overview text,
  price_minor int, currency text default 'GHS', published boolean default false, created_at timestamptz default now());
create table lessons(id uuid primary key default gen_random_uuid(), course_id uuid not null references courses on delete cascade,
  position int not null, title text not null, body text, unique(course_id, position));
create table materials(id uuid primary key default gen_random_uuid(), course_id uuid not null references courses on delete cascade,
  lesson_id uuid references lessons on delete cascade, title text not null, storage_path text not null,
  downloadable boolean default false, created_at timestamptz default now());
create table enrolments(id uuid primary key default gen_random_uuid(), learner_id uuid not null references profiles on delete cascade,
  course_id uuid not null references courses on delete cascade, status enrol_status not null default 'requested',
  created_at timestamptz default now(), unique(learner_id, course_id));
create table payments(id uuid primary key default gen_random_uuid(), enrolment_id uuid not null references enrolments on delete cascade,
  reference text, evidence_path text, status pay_status not null default 'pending',
  reviewed_by uuid references profiles, reviewed_at timestamptz, note text, created_at timestamptz default now());
create table lesson_progress(learner_id uuid references profiles on delete cascade, lesson_id uuid references lessons on delete cascade,
  completed_at timestamptz default now(), primary key(learner_id, lesson_id));
create table certificates(id uuid primary key default gen_random_uuid(), enrolment_id uuid unique references enrolments on delete cascade,
  code text unique not null default encode(gen_random_bytes(8),'hex'), issued_by uuid references profiles, issued_at timestamptz default now());
create table enquiries(id uuid primary key default gen_random_uuid(), name text not null, email text not null,
  message text not null, resolved boolean default false, created_at timestamptz default now());

create or replace function is_admin() returns boolean language sql stable security definer set search_path=public as
$$ select exists(select 1 from profiles where id=auth.uid() and role='admin') $$;

create or replace function has_access(cid uuid) returns boolean language sql stable security definer set search_path=public as
$$ select exists(select 1 from enrolments where course_id=cid and learner_id=auth.uid() and status in ('active','completed')) $$;

-- Sequential unlock: lesson n is readable only if all earlier lessons are completed.
create or replace function lesson_unlocked(lid uuid) returns boolean language sql stable security definer set search_path=public as
$$ select is_admin() or exists(select 1 from lessons l where l.id=lid and has_access(l.course_id)
  and not exists(select 1 from lessons p where p.course_id=l.course_id and p.position<l.position
    and not exists(select 1 from lesson_progress lp where lp.lesson_id=p.id and lp.learner_id=auth.uid()))) $$;

create or replace function handle_new_user() returns trigger language plpgsql security definer set search_path=public as
$$ begin insert into profiles(id,full_name) values(new.id,new.raw_user_meta_data->>'full_name'); return new; end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function handle_new_user();

-- Stop learners promoting themselves.
create or replace function block_role_change() returns trigger language plpgsql as
$$ begin if new.role<>old.role and not is_admin() then raise exception 'role change not allowed'; end if; return new; end $$;
create trigger profiles_role_guard before update on profiles for each row execute function block_role_change();

alter table profiles enable row level security; alter table courses enable row level security;
alter table lessons enable row level security; alter table materials enable row level security;
alter table enrolments enable row level security; alter table payments enable row level security;
alter table lesson_progress enable row level security; alter table certificates enable row level security;
alter table enquiries enable row level security;

create policy p_self on profiles for select using (id=auth.uid() or is_admin());
create policy p_upd on profiles for update using (id=auth.uid() or is_admin());
create policy c_pub on courses for select using (published or is_admin());
create policy c_adm on courses for all using (is_admin()) with check (is_admin());
create policy l_read on lessons for select using (lesson_unlocked(id));
create policy l_adm on lessons for all using (is_admin()) with check (is_admin());
create policy m_read on materials for select using (has_access(course_id) or is_admin());
create policy m_adm on materials for all using (is_admin()) with check (is_admin());
create policy e_read on enrolments for select using (learner_id=auth.uid() or is_admin());
create policy e_req on enrolments for insert with check (learner_id=auth.uid() and status='requested');
create policy e_adm on enrolments for update using (is_admin());
create policy pay_read on payments for select using (is_admin() or exists(select 1 from enrolments e where e.id=enrolment_id and e.learner_id=auth.uid()));
create policy pay_ins on payments for insert with check (status='pending' and exists(select 1 from enrolments e where e.id=enrolment_id and e.learner_id=auth.uid()));
create policy pay_adm on payments for update using (is_admin());
create policy lp_read on lesson_progress for select using (learner_id=auth.uid() or is_admin());
create policy lp_ins on lesson_progress for insert with check (learner_id=auth.uid() and lesson_unlocked(lesson_id));
create policy cert_read on certificates for select using (is_admin() or exists(select 1 from enrolments e where e.id=enrolment_id and e.learner_id=auth.uid()));
create policy cert_adm on certificates for all using (is_admin()) with check (is_admin());
create policy enq_ins on enquiries for insert with check (true);
create policy enq_adm on enquiries for select using (is_admin());
create policy enq_upd on enquiries for update using (is_admin());

-- Private storage buckets (no public access).
insert into storage.buckets(id,name,public) values('materials','materials',false),('payment-evidence','payment-evidence',false) on conflict do nothing;
create policy mat_obj on storage.objects for select using (bucket_id='materials' and (is_admin() or exists(
  select 1 from materials m where m.storage_path=name and has_access(m.course_id))));
create policy mat_adm on storage.objects for all using (bucket_id='materials' and is_admin()) with check (bucket_id='materials' and is_admin());
create policy ev_ins on storage.objects for insert with check (bucket_id='payment-evidence' and (storage.foldername(name))[1]=auth.uid()::text);
create policy ev_read on storage.objects for select using (bucket_id='payment-evidence' and ((storage.foldername(name))[1]=auth.uid()::text or is_admin()));
-- First admin: after registering, run: update profiles set role='admin' where id='<your user id>';

-- FINAL SECURITY AND LOGIC PATCH (idempotent). Already included at the end of schema.sql.
-- Existing DEV database that ran Stage 1-3 SQL: run only this file.

-- Role guard: block self-promotion by API users, but allow SQL editor / service role to set the first admin.
create or replace function block_role_change() returns trigger language plpgsql as
$$ begin
  if new.role<>old.role and current_user not in ('postgres','supabase_admin','service_role') and not is_admin() then
    raise exception 'role change not allowed'; end if;
  return new; end $$;

drop policy if exists p_upd on profiles;
create policy p_upd on profiles for update using (id=auth.uid() or is_admin()) with check (id=auth.uid() or is_admin());

drop policy if exists e_req on enrolments;
create policy e_req on enrolments for insert with check (learner_id=auth.uid() and status='requested'
  and exists(select 1 from courses c where c.id=course_id and c.published));

drop policy if exists pay_ins on payments;
create policy pay_ins on payments for insert with check (status='pending' and reviewed_by is null and reviewed_at is null and note is null
  and (evidence_path is null or evidence_path like auth.uid()::text || '/%')
  and exists(select 1 from enrolments e where e.id=enrolment_id and e.learner_id=auth.uid() and e.status='requested'));
create unique index if not exists one_pending_payment on payments(enrolment_id) where status='pending';

-- Materials: only downloadable files, only for unlocked lessons (or enrolled course-level files).
create or replace function can_read_material(p text) returns boolean language sql stable security definer set search_path=public as
$$ select is_admin() or exists(select 1 from materials m where m.storage_path=p and m.downloadable
   and ((m.lesson_id is null and has_access(m.course_id)) or (m.lesson_id is not null and lesson_unlocked(m.lesson_id)))) $$;
drop policy if exists m_read on materials;
create policy m_read on materials for select using (is_admin() or (downloadable and
  ((lesson_id is null and has_access(course_id)) or (lesson_id is not null and lesson_unlocked(lesson_id)))));
drop policy if exists mat_obj on storage.objects;
create policy mat_obj on storage.objects for select using (bucket_id='materials' and can_read_material(name));

alter table enquiries drop constraint if exists enquiry_len;
alter table enquiries add constraint enquiry_len check (char_length(name)<=100 and char_length(email)<=200 and char_length(message) between 10 and 3000);

-- Outline: admins always see lessons unlocked (preview).
create or replace function course_outline(cid uuid)
returns table(id uuid, position int, title text, completed boolean, unlocked boolean)
language sql stable security definer set search_path=public as $$
  select l.id, l.position, l.title,
    exists(select 1 from lesson_progress lp where lp.lesson_id=l.id and lp.learner_id=auth.uid()),
    is_admin() or not exists(select 1 from lessons p where p.course_id=l.course_id and p.position<l.position
      and not exists(select 1 from lesson_progress lp where lp.lesson_id=p.id and lp.learner_id=auth.uid()))
  from lessons l where l.course_id=cid and (has_access(cid) or is_admin()) order by l.position
$$;
revoke execute on function course_outline(uuid) from public, anon;
grant execute on function course_outline(uuid) to authenticated;
revoke execute on function handle_new_user() from public, anon, authenticated;
revoke execute on function block_role_change() from public, anon, authenticated;

-- ===== Completion phase additions (idempotent) =====
-- Enrolled learners keep read access to their course even if it is later unpublished.
drop policy if exists c_enrolled on courses;
create policy c_enrolled on courses for select using (exists(select 1 from enrolments e where e.course_id=courses.id and e.learner_id=auth.uid()));

-- Server-side bucket limits (4 MB; evidence limited to JPG/PNG/PDF).
update storage.buckets set file_size_limit=4194304 where id in ('materials','payment-evidence');
update storage.buckets set allowed_mime_types=array['image/jpeg','image/png','application/pdf'] where id='payment-evidence';

-- Atomic lesson reordering (swap with neighbour). dir < 0 = up, otherwise down. Admin only.
create or replace function move_lesson(lid uuid, dir int) returns void language plpgsql security definer set search_path=public as $$
declare a lessons%rowtype; b lessons%rowtype;
begin
  if not is_admin() then raise exception 'not allowed'; end if;
  select * into a from lessons where id=lid;
  if not found then return; end if;
  if dir < 0 then select * into b from lessons where course_id=a.course_id and position<a.position order by position desc limit 1;
  else select * into b from lessons where course_id=a.course_id and position>a.position order by position asc limit 1; end if;
  if not found then return; end if;
  update lessons set position=-1 where id=a.id;
  update lessons set position=a.position where id=b.id;
  update lessons set position=b.position where id=a.id;
end $$;
revoke execute on function move_lesson(uuid,int) from public, anon;
grant execute on function move_lesson(uuid,int) to authenticated;
