-- الامتياز v196 — كل فصل لطلابه فقط
-- الطالب يرى اختبارات وواجبات فصله فقط.
-- الاختبارات القديمة التي أُرسلت «لكل الطلاب» لا تظهر له إلا إن كان قد حلّها (لتبقى نتيجته ظاهرة).
-- v198: درجة الواجب تظهر للطالب بعد التصحيح مباشرة (الاختياري فوراً، والمقالي بعد تصحيح الأستاذ) — والاختبار بعد انتهاء الموعد كما هو.
-- v199: في الواجب الذي فيه مقالي، يرى الطالب درجة الاختيارات فوراً (auto_c) حتى يكتمل تصحيح المقالي.
-- نفّذه مرة واحدة في Supabase ← SQL Editor ← Run.

create or replace function public.my_assignments(p_code text)
returns json language plpgsql stable security definer set search_path = public as $$
declare st public.students; cid uuid;
begin
  select * into st from public.students where code = p_code;
  if not found or st.status <> 'approved' or coalesce(st.kind, 'student') = 'guest' then return '[]'::json; end if;
  select class_id into cid from public.class_members where code = p_code;
  return (select coalesce(json_agg(x order by x.due_at desc), '[]'::json) from (
    select a.id, a.kind, a.title, a.lessons, a.nq, a.minutes, a.opens_at, a.due_at, a.qids, now() as now,
      (p_code = any(a.retake_codes)) as retake,
      (select json_agg(json_build_object('attempt', s.attempt, 'started_at', s.started_at, 'submitted_at', s.submitted_at,
                'score', case when (a.kind = 'hw' or now() > a.due_at) and not s.pending then s.score end, 'pending', s.pending, 'late', s.late,
                'auto_c', case when a.kind = 'hw' and s.pending then s.auto_c end) order by s.attempt)
         from public.assignment_subs s where s.assignment_id = a.id and s.code = p_code) as subs
    from public.assignments a
    where ((cid is not null and a.class_id = cid)
           or (a.class_id is null and exists (select 1 from public.assignment_subs s2 where s2.assignment_id = a.id and s2.code = p_code)))
      and a.opens_at <= now()
      and a.due_at > now() - interval '60 days') x);
end $$;

revoke all on function public.my_assignments(text) from public;
grant execute on function public.my_assignments(text) to anon, authenticated;
