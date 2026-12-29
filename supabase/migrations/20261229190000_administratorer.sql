-- Hvem der må godkende job og se statistik. Rækker oprettes kun her fra SQL-editoren, aldrig fra siden.
create table public.admins (
  user_id uuid primary key references auth.users on delete cascade,
  oprettet timestamptz not null default now()
);
alter table public.admins enable row level security;
revoke all on public.admins from anon, authenticated;
create function public.er_admin() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;
revoke all on function public.er_admin() from public, anon;
grant execute on function public.er_admin() to authenticated;
