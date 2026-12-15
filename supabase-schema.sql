-- Jalankan seluruh SQL ini di Supabase > SQL Editor > New query.
-- Semua pengguna yang berhasil login berbagi tabel inventaris yang sama.
create table if not exists public.motor_inspections (
  id text primary key,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.motor_inspections enable row level security;
drop policy if exists "authenticated users can read motor inspections" on public.motor_inspections;
drop policy if exists "authenticated users can insert motor inspections" on public.motor_inspections;
drop policy if exists "authenticated users can update motor inspections" on public.motor_inspections;
drop policy if exists "authenticated users can delete motor inspections" on public.motor_inspections;
create policy "authenticated users can read motor inspections" on public.motor_inspections for select to authenticated using (true);
create policy "authenticated users can insert motor inspections" on public.motor_inspections for insert to authenticated with check (true);
create policy "authenticated users can update motor inspections" on public.motor_inspections for update to authenticated using (true) with check (true);
create policy "authenticated users can delete motor inspections" on public.motor_inspections for delete to authenticated using (true);
grant select, insert, update, delete on public.motor_inspections to authenticated;
