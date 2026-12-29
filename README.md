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
Brugere og jobagenter ligger i samme Supabase-projekt som init.gl (`cozygdgasiigkujiuknr`) og deler login med det. Tabeller: `jobagenter`, `gemte_job`, `jobagent_sendt`.
Funktionen `jobagent` er lagt op som én fil: indholdet af `match.ts` er sat ind i `index.ts`. Ret begge steder.

## Opsætning af jobagent
1. Kør SQL-filen i `supabase/migrations/` i Supabase.
2. Udgiv funktionen `jobagent` (uden JWT-krav) med hemmelighederne `RESEND_API_KEY`, `MAIL_FRA` og `SITE_URL`.
3. Sæt `SUPABASE_URL` og nøglen i `src/config.ts` og repo-variablen `SUPABASE_URL` i GitHub Actions.
