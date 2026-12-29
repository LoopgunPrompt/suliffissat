-- Brugernes jobagenter og gemte job. Hver bruger kan kun se og ændre sine egne rækker.
create table public.jobagenter (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  navn text not null check (char_length(navn) between 1 and 120),
  soegning jsonb not null default '{}' check (jsonb_typeof(soegning) = 'object' and pg_column_size(soegning) < 2000),
  hyppighed text not null default 'daglig' check (hyppighed in ('straks', 'daglig', 'ugentlig')),
  sprog text not null default 'da' check (sprog in ('da', 'en')),
  aktiv boolean not null default true,
  oprettet timestamptz not null default now(),
  sidst_sendt timestamptz,
  afmeld uuid not null default gen_random_uuid() unique
);
create index on public.jobagenter (user_id);
create table public.gemte_job (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  job_id text not null check (char_length(job_id) <= 20),
  gemt timestamptz not null default now(),
  primary key (user_id, job_id)
);
create table public.jobagent_sendt (
  agent_id uuid not null references public.jobagenter on delete cascade,
  job_id text not null,
  sendt timestamptz not null default now(),
  primary key (agent_id, job_id)
);
alter table public.jobagenter enable row level security;
alter table public.gemte_job enable row level security;
alter table public.jobagent_sendt enable row level security; -- ingen regler: kun serveren har adgang

create policy "egne agenter" on public.jobagenter for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "egne gemte job" on public.gemte_job for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

revoke all on public.jobagenter, public.gemte_job, public.jobagent_sendt from anon, authenticated;
grant select, delete on public.jobagenter to authenticated;
grant insert (navn, soegning, hyppighed, sprog) on public.jobagenter to authenticated;
grant update (navn, soegning, hyppighed, sprog, aktiv) on public.jobagenter to authenticated;
grant select, delete on public.gemte_job to authenticated;
grant insert (job_id) on public.gemte_job to authenticated;
grant all on public.jobagenter, public.gemte_job, public.jobagent_sendt to service_role;

create function public.max_agenter() returns trigger language plpgsql set search_path = '' as $$
begin
  if (select count(*) from public.jobagenter where user_id = new.user_id) >= 20 then raise exception 'Højst 20 jobagenter pr. bruger'; end if;
  return new;
end $$;
create trigger max_agenter before insert on public.jobagenter for each row execute function public.max_agenter();

-- Brugeren kan slette sig selv og alle sine data.
create function public.slet_min_bruger() returns void language sql security definer set search_path = '' as $$
  delete from auth.users where id = auth.uid();
$$;
revoke all on function public.slet_min_bruger() from public, anon;
grant execute on function public.slet_min_bruger() to authenticated;
