# Suliffiit

Ledige job i hele Grønland samlet ét sted, med fakta og link til det originale opslag.

Adresse: www.suliffiit.gl (domænet er ikke købt endnu, og siden er ikke udgivet).

- `hent/` henter alle kilder og samler dubletter. `npm run hent` skriver `data/jobs.json`. `npm test` tester reglerne.
- `.github/workflows/hent-job.yml` kører hentningen hver time.
- `src/` er hjemmesiden (React + Vite). Den læser `data/jobs.json` direkte fra GitHub, så den skal ikke udgives igen, når der kommer nye job.
- `supabase/` er databasen til brugere og jobagenter samt funktionen, der sender mails.

## Kilder
suli.gl, SJOB, Alfreð, kommunerne og arbejdsgivernes egne jobsider (Selvstyret, Sundhedsvæsenet, Tusass, Nukissiorfiit, Air Greenland, Greenland Airports, Royal Arctic Line, Royal Greenland, KNI, Pisiffik, Brugseni, KNR, INI, Ilisimatusarfik og flere hoteller og entreprenører). HireMe og Jobindex er bevidst udeladt.
En almindelig hjemmeside tilføjes med én linje i `SIDER` i `hent/virksomheder.mjs`.
Der gemmes kun fakta (titel, arbejdsgiver, sted, frist). Annoncetekst, billeder og kontaktpersoner gemmes ikke.
Et job fjernes ved næste hentning, når fristen er gået, eller kilden ikke længere viser det. Svarer en kilde ikke, vises dens seneste liste i højst to døgn. Falder antallet brat, ventes et døgn, før jobbene fjernes, i tilfælde af at siden bare er bygget om. En kilde fjernes ved at slette dens linje i `KILDER` nederst i `hent/kilder.mjs`.

## Nyheder
`npm run nyheder` skriver `data/nyheder.json`: overskrift, dato, kilde og link fra Grønlands Erhverv, Sermitsiaq (emnerne SIK, overenskomst, arbejdsmarked og erhverv) og KNR. SIK's egen side har en robotspærre, som vi ikke går uden om. GE's feed afviser nogle gange hentningen; så vises de GE-nyheder, vi allerede har.

## Database
Jobsiden har sit eget Supabase-projekt (`uayykpeszaokzyeajjoh`), adskilt fra init.gl. Kør filerne i `supabase/migrations/` i rækkefølge.
Administratorer styres af tabellen `admin_emails`: en adresse derfra bliver administrator, når den har en bruger med bekræftet e-mail.
Funktionen `jobagent` er lagt op som én fil: indholdet af `match.ts` og `admin.ts` er sat ind i `index.ts`. Ret begge steder.

## Job fra virksomheder og statistik
Virksomheder opretter job på `#opret`. En administrator godkender dem på `#admin`, hvor besøgstallene også ligger. Administratoren kan også fremhæve job, skjule opslag, som en kilde vil have fjernet, og læse beskeder fra kontaktformularen.
Tabeller: `virksomhedsjob`, `jobside_log`, `skjulte_job`, `beskeder`. Besøgstal gemmes uden cookies, IP-adresser og id.

## Skift af administrator
Administratoren skal skifte fra info@angallatit.gl til info@suliffiit.gl med `supabase/senere/skift_administrator.sql`, men først når domænet er købt, og indbakken virker.

## Mails til administratoren
Funktionen `jobagent` sender også én samlet mail, når et virksomhedsjob venter på godkendelse, nogen har skrevet, eller en kilde har fejlet i 6 timer. Hver sag giver kun én mail. Mangler at blive lagt op: `20261230010000_adminmails.sql` og den nye udgave af funktionen.

## Opsætning af jobagent
1. Kør SQL-filen i `supabase/migrations/` i Supabase.
2. Udgiv funktionen `jobagent` (uden JWT-krav) med hemmelighederne `RESEND_API_KEY`, `MAIL_FRA`, `SITE_URL` og `ADMIN_MAIL` (info@suliffiit.gl, som også bruges, hvis den mangler).
3. Sæt `SUPABASE_URL` og nøglen i `src/config.ts` og repo-variablen `SUPABASE_URL` i GitHub Actions.

