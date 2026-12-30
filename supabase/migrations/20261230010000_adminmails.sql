-- Hvad administratoren allerede har fået mail om. En række forsvinder, når sagen er løst, så en ny sag giver en ny mail.
create table public.adminmails (noegle text primary key, sendt timestamptz not null default now());
alter table public.adminmails enable row level security; -- ingen regler: kun funktionen har adgang
revoke all on public.adminmails from anon, authenticated;
grant all on public.adminmails to service_role;
grant select on public.beskeder to service_role;
