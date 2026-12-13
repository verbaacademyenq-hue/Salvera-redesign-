-- RLS TEST SCRIPT. Run ONLY in a DEV Supabase project (never production), after schema.sql. Everything is rolled back.
-- Each failed assertion raises an exception. "RLS TESTS PASSED" is raised at the end as a notice.
begin;
create or replace function public.t_as_user(u uuid) returns void language plpgsql as
$$ begin perform set_config('request.jwt.claims', json_build_object('sub',u,'role','authenticated')::text, true); set local role authenticated; end $$;
create or replace function public.t_assert(c boolean, m text) returns void language plpgsql as $$ begin if not coalesce(c,false) then raise exception 'FAILED: %', m; end if; end $$;

insert into auth.users(id,email) values
 ('00000000-0000-0000-0000-0000000000a1','a@test.local'),('00000000-0000-0000-0000-0000000000b2','b@test.local'),('00000000-0000-0000-0000-0000000000ad','admin@test.local');
update profiles set role='admin' where id='00000000-0000-0000-0000-0000000000ad';
insert into courses(id,title,language,level,published) values ('00000000-0000-0000-0000-00000000c001','T','English','A1',true);
insert into lessons(id,course_id,position,title,body) values
 ('00000000-0000-0000-0000-00000000e001','00000000-0000-0000-0000-00000000c001',1,'L1','b1'),
 ('00000000-0000-0000-0000-00000000e002','00000000-0000-0000-0000-00000000c001',2,'L2','b2');
insert into enrolments(id,learner_id,course_id,status) values ('00000000-0000-0000-0000-00000000f001','00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-00000000c001','requested');

select public.t_as_user('00000000-0000-0000-0000-0000000000a1');
select public.t_assert((select count(*) from lessons)=0, 'unpaid learner must not read lessons');
select public.t_assert((select count(*) from course_outline('00000000-0000-0000-0000-00000000c001'))=0, 'unpaid learner must get empty outline');
select public.t_assert((select count(*) from enrolments)=1, 'learner sees own enrolment');
do $$ begin begin update profiles set role='admin' where id=auth.uid(); raise exception 'FAILED: self-promotion succeeded'; exception when others then if sqlerrm like 'FAILED%' then raise; end if; end; end $$;
do $$ begin begin update enrolments set status='active'; if found then raise exception 'FAILED: learner activated own enrolment'; end if; exception when others then if sqlerrm like 'FAILED%' then raise; end if; end; end $$;
reset role;
update enrolments set status='active' where id='00000000-0000-0000-0000-00000000f001';

select public.t_as_user('00000000-0000-0000-0000-0000000000a1');
select public.t_assert((select count(*) from lessons)=1, 'paid learner sees only lesson 1');
do $$ begin begin insert into lesson_progress(learner_id,lesson_id) values (auth.uid(),'00000000-0000-0000-0000-00000000e002'); raise exception 'FAILED: completed locked lesson'; exception when others then if sqlerrm like 'FAILED%' then raise; end if; end; end $$;
insert into lesson_progress(learner_id,lesson_id) values (auth.uid(),'00000000-0000-0000-0000-00000000e001');
select public.t_assert((select count(*) from lessons)=2, 'lesson 2 unlocks after lesson 1');
reset role;

select public.t_as_user('00000000-0000-0000-0000-0000000000b2');
select public.t_assert((select count(*) from lessons)=0, 'other learner sees no lessons');
select public.t_assert((select count(*) from enrolments)=0, 'other learner sees no enrolments');
select public.t_assert((select count(*) from lesson_progress)=0, 'other learner sees no progress');
reset role;

select public.t_as_user('00000000-0000-0000-0000-0000000000ad');
select public.t_assert((select count(*) from enrolments)=1 and (select count(*) from lessons)=2, 'admin sees everything');
reset role;

-- ===== Completion-phase tests: materials, payments, drafts, reorder =====
reset role;
insert into lessons(id,course_id,position,title,body) values ('00000000-0000-0000-0000-00000000e003','00000000-0000-0000-0000-00000000c001',3,'L3','b3');
insert into materials(course_id,lesson_id,title,storage_path,downloadable) values
 ('00000000-0000-0000-0000-00000000c001','00000000-0000-0000-0000-00000000e001','m1','p1',true),
 ('00000000-0000-0000-0000-00000000c001','00000000-0000-0000-0000-00000000e002','m2','p2',true),
 ('00000000-0000-0000-0000-00000000c001',null,'m3','p3',false),
 ('00000000-0000-0000-0000-00000000c001',null,'m4','p4',true),
 ('00000000-0000-0000-0000-00000000c001','00000000-0000-0000-0000-00000000e003','m5','p5',true);
select public.t_as_user('00000000-0000-0000-0000-0000000000a1');
select public.t_assert(can_read_material('p1') and can_read_material('p2') and can_read_material('p4'), 'paid learner reads unlocked downloadable materials');
select public.t_assert(not can_read_material('p3'), 'non-downloadable material is not readable');
select public.t_assert(not can_read_material('p5'), 'material of a locked lesson is not readable');
select public.t_assert((select count(*) from materials where storage_path='p5')=0, 'locked-lesson material row hidden');
reset role;
select public.t_as_user('00000000-0000-0000-0000-0000000000b2');
select public.t_assert(not (can_read_material('p1') or can_read_material('p4')), 'unpaid learner reads no materials');
reset role;

insert into courses(id,title,language,level,published) values ('00000000-0000-0000-0000-00000000c002','T2','French','A2',true),('00000000-0000-0000-0000-00000000c003','Draft','French','B1',false);
insert into enrolments(id,learner_id,course_id,status) values ('00000000-0000-0000-0000-00000000f002','00000000-0000-0000-0000-0000000000b2','00000000-0000-0000-0000-00000000c002','requested');
select public.t_as_user('00000000-0000-0000-0000-0000000000b2');
select public.t_assert((select count(*) from courses where id='00000000-0000-0000-0000-00000000c003')=0, 'drafts are hidden from learners');
do $$ begin begin insert into enrolments(learner_id,course_id,status) values (auth.uid(),'00000000-0000-0000-0000-00000000c003','requested'); raise exception 'FAILED: enrolled in unpublished course'; exception when others then if sqlerrm like 'FAILED%' then raise; end if; end; end $$;
do $$ begin begin insert into payments(enrolment_id,reference,status,reviewed_by) values ('00000000-0000-0000-0000-00000000f002','r','pending',auth.uid()); raise exception 'FAILED: learner set reviewed_by'; exception when others then if sqlerrm like 'FAILED%' then raise; end if; end; end $$;
do $$ begin begin insert into payments(enrolment_id,reference,evidence_path,status) values ('00000000-0000-0000-0000-00000000f002','r','00000000-0000-0000-0000-0000000000a1/x.png','pending'); raise exception 'FAILED: used another learner folder'; exception when others then if sqlerrm like 'FAILED%' then raise; end if; end; end $$;
insert into payments(enrolment_id,reference,status) values ('00000000-0000-0000-0000-00000000f002','ref-123','pending');
do $$ begin begin insert into payments(enrolment_id,reference,status) values ('00000000-0000-0000-0000-00000000f002','ref-456','pending'); raise exception 'FAILED: duplicate pending payment'; exception when others then if sqlerrm like 'FAILED%' then raise; end if; end; end $$;
do $$ begin begin update payments set status='approved'; if found then raise exception 'FAILED: learner approved own payment'; end if; exception when others then if sqlerrm like 'FAILED%' then raise; end if; end; end $$;
select public.t_assert((select status from enrolments where id='00000000-0000-0000-0000-00000000f002')='requested', 'enrolment still requested');
reset role;

update courses set published=false where id='00000000-0000-0000-0000-00000000c001';
select public.t_as_user('00000000-0000-0000-0000-0000000000a1');
select public.t_assert((select count(*) from courses where id='00000000-0000-0000-0000-00000000c001')=1, 'enrolled learner still sees an unpublished course');
do $$ begin begin perform move_lesson('00000000-0000-0000-0000-00000000e002',-1); raise exception 'FAILED: learner reordered lessons'; exception when others then if sqlerrm like 'FAILED%' then raise; end if; end; end $$;
reset role;
select public.t_as_user('00000000-0000-0000-0000-0000000000ad');
select move_lesson('00000000-0000-0000-0000-00000000e002',-1);
select public.t_assert((select position from lessons where id='00000000-0000-0000-0000-00000000e002')=1 and (select position from lessons where id='00000000-0000-0000-0000-00000000e001')=2, 'admin can reorder lessons');
reset role;
do $$ begin raise notice 'RLS TESTS PASSED'; end $$;
rollback;
