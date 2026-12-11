-- حذف «طالب تجريبي» نهائياً مع كل نتائجه (يحتاج أن يكون ملف supabase_delete_student.sql قد نُفّذ من قبل).
select public.teacher_delete_student(code) from public.students where trim(name) = 'طالب تجريبي';
select public.teacher_purge_name('طالب تجريبي');
