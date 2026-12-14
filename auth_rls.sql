-- =========================================================
--  إقفال قاعدة البيانات: القراءة والكتابة للأعضاء المسجَّلين فقط
--  ينفَّذ في Supabase → SQL Editor → Run
--  ⚠️ نفّذيه بعد أن تتأكدي أن الدخول بالحساب الجديد يعمل في الموقع
-- =========================================================

-- إلغاء صلاحيات الزائر غير المسجَّل
drop policy if exists "app_select" on public.app_docs;
drop policy if exists "app_insert" on public.app_docs;
drop policy if exists "app_update" on public.app_docs;
drop policy if exists "app_delete" on public.app_docs;

-- صلاحيات الأعضاء المسجَّلين فقط
create policy "members_select" on public.app_docs for select to authenticated using (true);
create policy "members_insert" on public.app_docs for insert to authenticated with check (true);
create policy "members_update" on public.app_docs for update to authenticated using (true) with check (true);
create policy "members_delete" on public.app_docs for delete to authenticated using (true);

-- بعد التنفيذ: أي شخص يفتح الرابط دون تسجيل دخول لا يرى أي بيان —
-- لا أسماء الأنساب ولا الأرقام المالية.
