-- =========================================================
--  قاعدة بيانات تطبيق التعاضدية — Supabase
--  انسخ هذا الملف كاملا والصقه في: Supabase → SQL Editor → Run
-- =========================================================

create table if not exists public.app_docs (
  coll        text        not null,
  id          text        not null,
  data        jsonb       not null default '{}'::jsonb,
  updated_at  timestamptz not null default now(),
  primary key (coll, id)
);

create index if not exists app_docs_coll_idx on public.app_docs (coll);

alter table public.app_docs enable row level security;

-- صلاحيات الوصول من التطبيق (مفتاح anon العام)
drop policy if exists "app_select" on public.app_docs;
drop policy if exists "app_insert" on public.app_docs;
drop policy if exists "app_update" on public.app_docs;
drop policy if exists "app_delete" on public.app_docs;

create policy "app_select" on public.app_docs for select to anon, authenticated using (true);
create policy "app_insert" on public.app_docs for insert to anon, authenticated with check (true);
create policy "app_update" on public.app_docs for update to anon, authenticated using (true) with check (true);
create policy "app_delete" on public.app_docs for delete to anon, authenticated using (true);

-- =========================================================
--  البيانات الأولية: الأفخاظ + الإعدادات
-- =========================================================
insert into public.app_docs (coll, id, data) values
  ('khs','kh_yahya',        '{"name":"أهل يحي آن أبوبك"}'),
  ('khs','kh_abhanz',       '{"name":"أهل أبهنض"}'),
  ('khs','kh_mhainia',      '{"name":"أهل محينية"}'),
  ('khs','kh_mohamedlamine','{"name":"أهل محمدالأمين"}'),
  ('khs','kh_douf',         '{"name":"أهل الدوف"}'),
  ('khs','kh_messa',        '{"name":"أهل مسه"}')
on conflict (coll, id) do nothing;

insert into public.app_docs (coll, id, data) values
  ('meta','settings','{"tribeName":"تعاضدية القبيلة","currency":"أوقية","fastingAge":15,"monthlyPerFasting":0,"startMonth":"2026-12"}')
on conflict (coll, id) do nothing;
