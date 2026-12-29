-- Job, som virksomheder selv opretter. Alt nyt og ændret skal godkendes af en administrator (public.er_admin() fra init.gl), før det vises.
create table public.virksomhedsjob (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  titel text not null check (char_length(btrim(titel)) between 3 and 120),
  firma text not null check (char_length(btrim(firma)) between 2 and 120),
  cvr text not null default '' check (cvr ~ '^([0-9]{8})?$'),
  by text not null default '' check (char_length(by) <= 60),
  kommune text not null default '' check (kommune in ('', 'Avannaata', 'Qeqertalik', 'Qeqqata', 'Sermersooq', 'Kujalleq')),
  branche text not null check (branche in ('handel', 'skole', 'sundhed', 'teknik', 'hav', 'hotel', 'kontor', 'sikkerhed')),
  beskrivelse text not null check (char_length(btrim(beskrivelse)) between 30 and 6000),
  ansoeg text not null check (char_length(ansoeg) <= 300 and (ansoeg ~ '^https://[^[:space:]]+$' or ansoeg ~ '^[^[:space:]@/:?&]+@[^[:space:]@/:?&]+\.[^[:space:]@/:?&]+$')),
  frist date not null,
  bolig boolean not null default false,
  deltid boolean not null default false,
  midlertidig boolean not null default false,
  laerling boolean not null default false,
  status text not null default 'afventer' check (status in ('afventer', 'godkendt', 'afvist', 'lukket')),
  afvist_grund text not null default '' check (char_length(afvist_grund) <= 500),
  oprettet timestamptz not null default now(),
  godkendt_tid timestamptz
);
create index on public.virksomhedsjob (user_id);
create index on public.virksomhedsjob (status, frist);

create function public.virksomhedsjob_vagt() returns trigger language plpgsql set search_path = '' as $$
declare admin boolean := coalesce(public.er_admin(), false);
begin
  if tg_op = 'INSERT' then
    if (select count(*) from public.virksomhedsjob where user_id = new.user_id and status in ('afventer', 'godkendt')) >= 30 then raise exception 'Højst 30 åbne job pr. bruger'; end if;
    new.status := 'afventer'; new.afvist_grund := ''; new.godkendt_tid := null;
  elsif not admin then
    new.status := case when new.status = 'lukket' then 'lukket' else 'afventer' end;
    new.afvist_grund := ''; new.godkendt_tid := null;
  elsif new.status = 'godkendt' and old.status <> 'godkendt' then
    new.godkendt_tid := now(); new.afvist_grund := '';
  end if;
  if new.status in ('afventer', 'godkendt') and (new.frist < current_date or new.frist > current_date + 185) then raise exception 'Fristen skal ligge inden for de næste 6 måneder'; end if;
  return new;
end $$;
create trigger virksomhedsjob_vagt before insert or update on public.virksomhedsjob for each row execute function public.virksomhedsjob_vagt();

alter table public.virksomhedsjob enable row level security;
create policy "alle ser godkendte" on public.virksomhedsjob for select to anon, authenticated using (status = 'godkendt' and frist >= current_date);
create policy "egne job" on public.virksomhedsjob for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "admin ser og retter" on public.virksomhedsjob for select to authenticated using ((select public.er_admin()));
create policy "admin godkender" on public.virksomhedsjob for update to authenticated using ((select public.er_admin())) with check ((select public.er_admin()));

revoke all on public.virksomhedsjob from anon, authenticated;
grant select (id, titel, firma, by, kommune, branche, beskrivelse, ansoeg, frist, bolig, deltid, midlertidig, laerling, godkendt_tid) on public.virksomhedsjob to anon;
grant select, delete on public.virksomhedsjob to authenticated;
grant insert (titel, firma, cvr, by, kommune, branche, beskrivelse, ansoeg, frist, bolig, deltid, midlertidig, laerling) on public.virksomhedsjob to authenticated;
grant update (titel, firma, cvr, by, kommune, branche, beskrivelse, ansoeg, frist, bolig, deltid, midlertidig, laerling, status, afvist_grund) on public.virksomhedsjob to authenticated;
grant all on public.virksomhedsjob to service_role;

-- Besøgstal uden cookies, IP-adresser eller andet, der peger på en person.
create table public.jobside_log (
  id bigint generated always as identity primary key,
  tid timestamptz not null default now(),
  type text not null check (type in ('besoeg', 'visning', 'klik')),
  side text not null default '',
  job_id text not null default '',
  kilde text not null default '',
  enhed text not null default ''
);
create index on public.jobside_log (tid);
alter table public.jobside_log enable row level security; -- ingen regler: kun funktionerne herunder har adgang
revoke all on public.jobside_log from anon, authenticated;

create function public.jobside_log_skriv(p_type text, p_side text default '', p_job text default '', p_kilde text default '', p_enhed text default '') returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_type not in ('besoeg', 'visning', 'klik') or p_side not in ('', 'loen', 'min-side', 'opret') or p_enhed not in ('', 'mobil', 'computer') or p_job !~ '^[0-9a-z]{0,20}$' then return; end if;
  if (select count(*) from public.jobside_log where tid > now() - interval '1 minute') >= 1000 then return; end if;
  insert into public.jobside_log (type, side, job_id, kilde, enhed) values (p_type, p_side, p_job, case when p_kilde ~ '^[0-9a-z.-]{0,80}$' then p_kilde else '' end, p_enhed);
  if random() < 0.002 then delete from public.jobside_log where tid < now() - interval '13 months'; end if;
end $$;
revoke all on function public.jobside_log_skriv(text, text, text, text, text) from public;
grant execute on function public.jobside_log_skriv(text, text, text, text, text) to anon, authenticated;

create function public.jobside_statistik(p_dage int) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare n int := least(greatest(coalesce(p_dage, 30), 1), 365); i_dag date := (now() at time zone 'America/Nuuk')::date; fra timestamptz;
begin
  if not coalesce(public.er_admin(), false) then raise exception 'Kun for administratorer' using errcode = '42501'; end if;
  fra := (i_dag - (n - 1))::timestamp at time zone 'America/Nuuk';
  return (with l as (select *, (tid at time zone 'America/Nuuk')::date as dag from public.jobside_log where tid >= fra)
    select jsonb_build_object(
      'dage', (select jsonb_agg(jsonb_build_object('dag', d.dag, 'besoeg', coalesce(x.b, 0), 'klik', coalesce(x.k, 0)) order by d.dag)
        from (select i_dag - g as dag from generate_series(0, n - 1) g) d left join (select dag, count(*) filter (where type = 'besoeg') b, count(*) filter (where type = 'klik') k from l group by dag) x using (dag)),
      'visninger', (select count(*) from l where type = 'visning'),
      'job', coalesce((select jsonb_agg(jsonb_build_object('navn', job_id, 'antal', c)) from (select job_id, count(*) c from l where type = 'klik' and job_id <> '' group by 1 order by 2 desc, 1 limit 10) q), '[]'),
      'kilder', coalesce((select jsonb_agg(jsonb_build_object('navn', kilde, 'antal', c)) from (select kilde, count(*) c from l where type = 'besoeg' group by 1 order by 2 desc, 1 limit 8) q), '[]'),
      'sider', coalesce((select jsonb_agg(jsonb_build_object('navn', side, 'antal', c)) from (select side, count(*) c from l where type = 'visning' group by 1 order by 2 desc) q), '[]'),
      'enheder', coalesce((select jsonb_agg(jsonb_build_object('navn', enhed, 'antal', c)) from (select enhed, count(*) c from l where type = 'besoeg' group by 1 order by 2 desc) q), '[]'),
      'agenter', (select count(*) from public.jobagenter where aktiv)));
end $$;
revoke all on function public.jobside_statistik(int) from public, anon;
grant execute on function public.jobside_statistik(int) to authenticated;

-- Alle virksomhedsjob med opretterens e-mail, så administratoren kan se, hvem der står bag.
create function public.jobside_admin_job() returns table (job jsonb, email text) language plpgsql stable security definer set search_path = '' as $$
begin
  if not coalesce(public.er_admin(), false) then raise exception 'Kun for administratorer' using errcode = '42501'; end if;
  return query select to_jsonb(v), u.email::text from public.virksomhedsjob v join auth.users u on u.id = v.user_id order by (v.status = 'afventer') desc, v.oprettet desc limit 300;
end $$;
revoke all on function public.jobside_admin_job() from public, anon;
grant execute on function public.jobside_admin_job() to authenticated;
