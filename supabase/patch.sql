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
