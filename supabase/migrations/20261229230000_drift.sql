-- Fremhævede job, skjulte opslag, beskeder, nye job på Min side og klik pr. kilde.

-- Besøgende uden login skal kunne filtrere på status (rækkerne er allerede begrænset til godkendte).
grant select (status) on public.virksomhedsjob to anon;

-- Fremhævning sælges og sættes af administratoren. Virksomheden kan ikke selv ændre den.
alter table public.virksomhedsjob add column fremhaevet_til date;
grant select (fremhaevet_til) on public.virksomhedsjob to anon;
grant update (fremhaevet_til) on public.virksomhedsjob to authenticated;
create function public.virksomhedsjob_fremhaev_vagt() returns trigger language plpgsql set search_path = '' as $$
begin
  if not coalesce(public.er_admin(), false) then new.fremhaevet_til := case when tg_op = 'INSERT' then null else old.fremhaevet_til end; end if;
  return new;
end $$;
create trigger virksomhedsjob_fremhaev_vagt before insert or update on public.virksomhedsjob for each row execute function public.virksomhedsjob_fremhaev_vagt();

-- Opslag, som en kilde har bedt os fjerne.
create table public.skjulte_job (
  url text primary key check (url ~ '^https://' and char_length(url) <= 500),
  titel text not null default '' check (char_length(titel) <= 200),
  skjult timestamptz not null default now()
);
alter table public.skjulte_job enable row level security;
create policy "alle ser" on public.skjulte_job for select to anon, authenticated using (true);
create policy "admin skjuler" on public.skjulte_job for insert to authenticated with check ((select public.er_admin()));
create policy "admin viser igen" on public.skjulte_job for delete to authenticated using ((select public.er_admin()));
revoke all on public.skjulte_job from anon, authenticated;
grant select on public.skjulte_job to anon, authenticated;
grant insert (url, titel), delete on public.skjulte_job to authenticated;
grant all on public.skjulte_job to service_role;

-- Beskeder fra kontaktformularen. Kun administratorer kan læse dem.
create table public.beskeder (
  id uuid primary key default gen_random_uuid(),
  emne text not null check (emne in ('spoergsmaal', 'fjern', 'annonce')),
  email text not null check (char_length(email) <= 200 and email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'),
  besked text not null check (char_length(btrim(besked)) between 5 and 3000),
  modtaget timestamptz not null default now(),
  klaret boolean not null default false
);
alter table public.beskeder enable row level security;
create policy "admin laeser" on public.beskeder for select to authenticated using ((select public.er_admin()));
create policy "admin klarer" on public.beskeder for update to authenticated using ((select public.er_admin())) with check ((select public.er_admin()));
create policy "admin sletter" on public.beskeder for delete to authenticated using ((select public.er_admin()));
revoke all on public.beskeder from anon, authenticated;
grant select, delete, update (klaret) on public.beskeder to authenticated;
create function public.send_besked(p_emne text, p_email text, p_besked text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.beskeder where modtaget > now() - interval '1 hour') >= 40 or (select count(*) from public.beskeder where email = p_email and modtaget > now() - interval '1 day') >= 5 then raise exception 'For mange beskeder'; end if;
  insert into public.beskeder (emne, email, besked) values (p_emne, p_email, p_besked);
end $$;
revoke all on function public.send_besked(text, text, text) from public;
grant execute on function public.send_besked(text, text, text) to anon, authenticated;

-- Nye job siden sidst, vist på Min side.
alter table public.jobagenter add column sidst_set timestamptz not null default now();
grant update (sidst_set) on public.jobagenter to authenticated;

-- Statistik: flere sider, og hvor mange der er sendt videre til hver kilde.
create or replace function public.jobside_log_skriv(p_type text, p_side text default '', p_job text default '', p_kilde text default '', p_enhed text default '') returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_type not in ('besoeg', 'visning', 'klik') or p_side not in ('', 'loen', 'min-side', 'opret', 'kontakt', 'privatliv') or p_enhed not in ('', 'mobil', 'computer') or p_job !~ '^[0-9a-z]{0,20}$' then return; end if;
  if (select count(*) from public.jobside_log where tid > now() - interval '1 minute') >= 1000 then return; end if;
  insert into public.jobside_log (type, side, job_id, kilde, enhed) values (p_type, p_side, p_job, case when p_type = 'klik' then left(p_kilde, 60) when p_kilde ~ '^[0-9a-z.-]{0,80}$' then p_kilde else '' end, p_enhed);
  if random() < 0.002 then delete from public.jobside_log where tid < now() - interval '13 months'; end if;
end $$;
create function public.jobside_kildeklik(p_dage int) returns table (navn text, antal bigint) language plpgsql stable security definer set search_path = '' as $$
begin
  if not coalesce(public.er_admin(), false) then raise exception 'Kun for administratorer' using errcode = '42501'; end if;
  return query select l.kilde, count(*) from public.jobside_log l where l.type = 'klik' and l.kilde <> '' and l.tid >= now() - make_interval(days => least(greatest(coalesce(p_dage, 30), 1), 365)) group by 1 order by 2 desc limit 100;
end $$;
revoke all on function public.jobside_kildeklik(int) from public, anon;
grant execute on function public.jobside_kildeklik(int) to authenticated;
