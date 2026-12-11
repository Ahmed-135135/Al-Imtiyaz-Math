-- الامتياز v201 — تقرير ولي الأمر الجديد
-- يرسل للتقرير لكل اختبار/واجب: أرقام الأسئلة وإجابات الطالب ودرجات المقالي (بدون صور الحل)،
-- ليظهر لولي الأمر: الدرجة، الأسئلة التي أخطأ فيها، ومستوى كل درس — ونص السؤال والإجابة الصحيحة عند الطلب.
-- الاختبار يظهر بعد انتهاء موعده، والواجب يظهر بعد انتهاء موعده أو بعد تصحيحه.
-- نفّذه مرة واحدة في Supabase ← SQL Editor ← Run.

create or replace function public.parent_report(tok uuid, days int default 7)
returns json language sql stable security definer set search_path = public as $$
  with s as (select * from public.students_info where token = tok),
  cm as (select m.class_id from public.class_members m, s where m.code = s.code),
  a as (select a.* from public.attempts a, s
        where a.code = s.code and (days <= 0 or a.created_at >= now() - make_interval(days => days))),
  asg as (select x.* from public.assignments x
          where (x.class_id is null or x.class_id in (select class_id from cm))
            and (x.due_at <= now()
                 or (x.kind = 'hw' and exists (select 1 from public.assignment_subs u2, s where u2.assignment_id = x.id and u2.code = s.code
                                                and u2.submitted_at is not null and not u2.pending)))
            and (days <= 0 or x.due_at >= now() - make_interval(days => days))),
  res as (select g.id, g.kind, g.title, g.due_at, g.qids as aq,
            (select json_agg(json_build_object('attempt', u.attempt, 'score', u.score, 'c', u.correct, 'n', u.total, 'late', u.late, 'pend', u.pending,
                      'at', u.submitted_at, 'qids', u.qids, 'ans', u.answers,
                      'rv', (select jsonb_object_agg(e.key, e.value -> 'sc') from jsonb_each(coalesce(u.review, '{}'::jsonb)) e)) order by u.attempt)
               from public.assignment_subs u, s where u.assignment_id = g.id and u.code = s.code and u.submitted_at is not null) as subs
          from asg g)
  select case when not exists (select 1 from s) then null else json_build_object(
    'name', (select name from s),
    'note', (select note from s),
    'cls', (select c.name from public.classes c where c.id in (select class_id from cm) limit 1),
    'days', days,
    'now', now(),
    'assign', (select coalesce(json_agg(json_build_object('kind', kind, 'title', title, 't', due_at, 'qids', aq, 'subs', subs) order by due_at), '[]'::json) from res),
    'rows', (select coalesce(json_agg(json_build_object('t', created_at, 'l', lesson, 'i', idea, 'k', kind, 'c', correct, 'm', meta) order by created_at), '[]'::json)
             from a where grading = 'auto' and not coalesce(saw_first, false))
  ) end;
$$;
revoke all on function public.parent_report(uuid, int) from public;
grant execute on function public.parent_report(uuid, int) to anon, authenticated;
