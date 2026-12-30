-- KØR FØRST, når suliffiit.gl er købt, og indbakken info@suliffiit.gl virker. Ellers kan en anden ejer af domænet blive administrator.
-- Trin 1: den nye adresse må blive administrator. Opret derefter brugeren info@suliffiit.gl, og bekræft mailen.
insert into public.admin_emails values ('info@suliffiit.gl') on conflict do nothing;
insert into public.admins (user_id) select id from auth.users where lower(email) = 'info@suliffiit.gl' and email_confirmed_at is not null on conflict do nothing;

-- Trin 2: kør hele filen igen, når du har logget ind med den nye. Den gamle fjernes kun, hvis den nye er administrator og har været logget ind.
do $$
begin
  if exists (select 1 from public.admins a join auth.users u on u.id = a.user_id where lower(u.email) = 'info@suliffiit.gl' and u.last_sign_in_at is not null) then
    delete from public.admin_emails where email = 'info@angallatit.gl';
    delete from public.admins where user_id in (select id from auth.users where lower(email) = 'info@angallatit.gl');
  end if;
end $$;
