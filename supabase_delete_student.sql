-- الامتياز v204 — حذف الطالب نهائياً مع كل نتائجه
-- زر «🗑 حذف» في لوحة المعلم صار يحذف الطالب وكل ما يخصه: التدريب، الاختبارات والواجبات، حلول الفصل الذكي،
-- عضويته في الفصل، وبيانات تقرير ولي الأمر. لا يمكن الاسترجاع بعد الحذف.
-- نفّذ هذا الملف مرة واحدة في Supabase ← SQL Editor ← Run.

create or replace function public.teacher_delete_student(p_code text)
returns json language plpgsql security definer set search_path = public as $$
declare t text; n int; out jsonb := '{}'::jsonb;
begin
  if not (public.is_teacher() or current_user in ('postgres', 'supabase_admin')) then raise exception 'not allowed'; end if;
  if coalesce(p_code, '') = '' then raise exception 'no code'; end if;
  foreach t in array array['attempts', 'assignment_subs', 'class_subs', 'class_members', 'students_info', 'progress', 'students'] loop
    if to_regclass('public.' || t) is not null and exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = t and column_name = 'code') then
      execute format('delete from public.%I where code = $1', t) using p_code; get diagnostics n = row_count; out := out || jsonb_build_object(t, n);
    end if;
  end loop;
  return out::json;
end $$;
revoke all on function public.teacher_delete_student(text) from public;
grant execute on function public.teacher_delete_student(text) to authenticated;

-- تنظيف طالب حُذف سابقاً وبقيت نتائجه: بالاسم (لا يمسّ أي طالب مقبول حالياً بنفس الاسم)
create or replace function public.teacher_purge_name(p_name text)
returns json language plpgsql security definer set search_path = public as $$
declare c text; res jsonb := '[]'::jsonb;
begin
  if not (public.is_teacher() or current_user in ('postgres', 'supabase_admin')) then raise exception 'not allowed'; end if;
  for c in select distinct code from (
      select code from public.attempts where trim(name) = trim(p_name)
      union select code from public.students_info where trim(name) = trim(p_name)
      union select code from public.students where trim(name) = trim(p_name) and status <> 'approved') z
    where code not in (select code from public.students where status = 'approved')
  loop
    res := res || jsonb_build_array(jsonb_build_object('code', c, 'deleted', public.teacher_delete_student(c)::jsonb));
  end loop;
  return res::json;
end $$;
revoke all on function public.teacher_purge_name(text) from public;
grant execute on function public.teacher_purge_name(text) to authenticated;

-- ▼ لحذف نتائج «احمد محمد حمدان» القديمة الآن: هذا السطر يُنفَّذ مع الملف.
select public.teacher_purge_name('احمد محمد حمدان');
