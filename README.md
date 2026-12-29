# Suliffik Nutaaq

Ledige job i hele Grønland samlet ét sted, med fakta og link til det originale opslag.

- `hent/` henter alle kilder og samler dubletter. `npm run hent` skriver `data/jobs.json`. `npm test` tester reglerne.
- `.github/workflows/hent-job.yml` kører hentningen hver time.
- `src/` er hjemmesiden (React + Vite). Den læser `data/jobs.json` direkte fra GitHub, så den skal ikke udgives igen, når der kommer nye job.
- `supabase/` er databasen til brugere og jobagenter samt funktionen, der sender mails.

## Kilder
suli.gl, SJOB, Alfreð, kommunerne, Pisiffik, KNR, Royal Greenland og INI. HireMe og Jobindex er bevidst udeladt.
Der gemmes kun fakta (titel, arbejdsgiver, sted, frist). Annoncetekst, billeder og kontaktpersoner gemmes ikke.
Svarer en kilde ikke, vises dens seneste liste. En kilde fjernes ved at slette dens linje i `KILDER` nederst i `hent/kilder.mjs`.

## Database
Jobsiden har sit eget Supabase-projekt (`uayykpeszaokzyeajjoh`), adskilt fra init.gl. Kør filerne i `supabase/migrations/` i rækkefølge.
Administratorer står i tabellen `admins`. Tilføj en, når personen har oprettet en bruger: `insert into admins(user_id) select id from auth.users where email = '...';`
Funktionen `jobagent` er lagt op som én fil: indholdet af `match.ts` er sat ind i `index.ts`. Ret begge steder.

## Job fra virksomheder og statistik
Virksomheder opretter job på `#opret`. En administrator godkender dem på `#admin`, hvor besøgstallene også ligger. Administratoren kan også fremhæve job, skjule opslag, som en kilde vil have fjernet, og læse beskeder fra kontaktformularen.
Tabeller: `virksomhedsjob`, `jobside_log`, `skjulte_job`, `beskeder`. Besøgstal gemmes uden cookies, IP-adresser og id.

## Opsætning af jobagent
1. Kør SQL-filen i `supabase/migrations/` i Supabase.
2. Udgiv funktionen `jobagent` (uden JWT-krav) med hemmelighederne `RESEND_API_KEY`, `MAIL_FRA` og `SITE_URL`.
3. Sæt `SUPABASE_URL` og nøglen i `src/config.ts` og repo-variablen `SUPABASE_URL` i GitHub Actions.

## Før siden udgives
Udfyld `ANSVARLIG` i `src/config.ts`, så privatlivspolitikken viser, hvem der står bag.
