// Henter alle kilder og skriver data/jobs.json. Kør: npm run hent
import { createHash } from 'node:crypto'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { KILDER } from './kilder.mjs'
import { branche, firma, findBy, kommuneFor, rens, samlDubletter } from './fakta.mjs'

const laes = async (f, d) => { try { return JSON.parse(await readFile(f, 'utf8')) } catch { return d } }
const idag = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Nuuk', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
const for30 = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10)
const for180 = new Date(Date.now() - 180 * 864e5).toISOString().slice(0, 10)

const gammel = await laes('data/raa.json', {}), cache = await laes('data/cache.json', {}), sidst = await laes('data/jobs.json', { jobs: [] })
const raa = {}, status = [], fejlSiden = cache._fejlSiden ?? {}, nu = Date.now(), timer = n => (nu - Date.parse(fejlSiden[n] ?? new Date(nu).toISOString())) / 36e5
for (const [navn, fn] of KILDER) {
  let liste = null, fejl = ''
  try { liste = await fn(cache) } catch (e) { fejl = e.message }
  const foer = gammel[navn]?.length ?? 0, brat = liste && foer >= 10 && liste.length < foer * 0.4
  if (liste && !brat) delete fejlSiden[navn]; else fejlSiden[navn] ??= new Date(nu).toISOString()
  // Falder antallet brat, kan kilden være bygget om. Er tallet stadig lavt efter et døgn, er jobbene faktisk taget ned.
  if (brat && timer(navn) >= 24) delete fejlSiden[navn]
  else if (brat) { fejl = `kun ${liste.length} opslag mod ${foer} sidst`; liste = null }
  // Svarer kilden ikke, beholdes listen i to døgn. Derefter kan vi ikke længere vide, om jobbene findes, og så fjernes de.
  raa[navn] = liste ?? (timer(navn) < 48 ? gammel[navn] ?? [] : [])
  status.push({ navn, antal: raa[navn].length, ok: !fejl, ...(fejl && { fejl, fejlSiden: fejlSiden[navn] }) })
  console.log(fejl ? 'FEJL' : 'ok  ', navn, raa[navn].length, fejl)
}
cache._fejlSiden = fejlSiden
if (status.every(s => !s.ok)) { console.error('Ingen kilder svarede. Intet er ændret.'); process.exit(1) }

const alle = Object.entries(raa).flatMap(([navn, l]) => l.map(j => {
  const by = findBy(`${j.titel} ${j.under ?? ''}`) || j.by // overskriften er mere præcis end arbejdsgiverens adresse
  return { titel: rens(j.titel), under: rens(j.under), ...(j.titelKl && { titelKl: j.titelKl }), ...(j.underKl && { underKl: j.underKl }), firma: firma(j.firma), by, kommune: kommuneFor(by) || j.kommune || '', branche: branche(`${j.titel} ${j.under ?? ''}`, j.tags),
    opslaaet: j.opslaaet ?? null, frist: j.frist ?? null, bolig: !!j.bolig, laerling: !!j.laerling || /lærling|elev\b|lærepl/i.test(j.titel), deltid: !!j.deltid || /deltid/i.test(j.titel),
    midlertidig: !!j.midlertidig || /vikar|sommerjob|sæson/i.test(j.titel), selvstyre: !!j.selvstyre, aaben: !!j.aaben, kilder: [{ navn, url: j.url }] }
})).filter(j => j.titel && (j.frist ? j.frist >= idag : j.aaben || !j.opslaaet || j.opslaaet >= for180)) // uden frist: med, når arbejdsgiverens eget jobsystem viser det, ellers højst et halvt år

const kendteKilder = new Set((sidst.kilder ?? []).map(k => k.navn)) // job fra en helt ny kilde er ikke nye job
const setFoer = new Map(sidst.jobs.flatMap(j => j.kilder.map(k => [k.url, j])))
const jobs = samlDubletter(alle).map(({ selvstyre, aaben, ...j }) => {
  const kendt = j.kilder.map(k => setFoer.get(k.url)).find(Boolean) // samme id og "set første gang", selv om et job får flere kilder
  return { id: kendt?.id ?? createHash('sha1').update(j.kilder[0].url).digest('hex').slice(0, 10), ...j, set: kendt?.set ?? (kendteKilder.has(j.kilder[0].navn) ? new Date().toISOString() : `${j.opslaaet ?? for30}T00:00:00.000Z`) }
}).sort((a, b) => (b.opslaaet ?? b.set).slice(0, 10).localeCompare((a.opslaaet ?? a.set).slice(0, 10)) || a.titel.localeCompare(b.titel, 'da'))

const vaek = sidst.jobs.filter(j => !jobs.some(x => x.id === j.id)), kendte = new Set(sidst.jobs.map(j => j.id))
console.log(`Nye: ${jobs.filter(j => !kendte.has(j.id)).length}. Fjernet: ${vaek.length}`)
await mkdir('data', { recursive: true })
await writeFile('data/jobs.json', JSON.stringify({ hentet: new Date().toISOString(), kilder: status, jobs }, null, 1))
await writeFile('data/raa.json', JSON.stringify(raa)); await writeFile('data/cache.json', JSON.stringify(cache))
console.log(`${alle.length} opslag -> ${jobs.length} forskellige job`)
