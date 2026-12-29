-- E-mails, der bliver administratorer, så snart de har en bruger med bekræftet e-mail. Kan kun ændres fra SQL-editoren.
create table public.admin_emails (email text primary key check (email = lower(email)));
alter table public.admin_emails enable row level security;
revoke all on public.admin_emails from anon, authenticated;

create function public.giv_admin() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.email_confirmed_at is not null and exists (select 1 from public.admin_emails where email = lower(new.email)) then
    insert into public.admins (user_id) values (new.id) on conflict do nothing;
  end if;
  return new;
end $$;
revoke all on function public.giv_admin() from public, anon, authenticated;
create trigger giv_admin after insert or update of email, email_confirmed_at on auth.users for each row execute function public.giv_admin();

insert into public.admin_emails values ('info@angallatit.gl');
insert into public.admins (user_id) select u.id from auth.users u join public.admin_emails a on a.email = lower(u.email) where u.email_confirmed_at is not null on conflict do nothing;
