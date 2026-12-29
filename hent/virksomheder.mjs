// Arbejdsgivernes egne jobsider. Et job er med, så længe arbejdsgiveren selv viser det, og ryger ud ved næste hentning, når det er taget ned.
import { afkod, hent, pause, tekst } from './net.mjs'
import { dato, findBy, rens } from './fakta.mjs'

const UOPFORDRET = /uopfordre|unsolicited|kajumissaar/i
const dag = s => s?.slice(0, 10) || null
const nuuk = s => s ? new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Nuuk', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(s)) : null // "01.59 UTC" er dagen før i Nuuk
const json = async (url, init) => (await hent(url, init)).json()
const liste = (v, navn) => { if (!Array.isArray(v)) throw new Error(`${navn}: ukendt svar`); return v }

// --- Tusass
export const laesTusass = (da, kl = []) => {
  const paaKl = new Map(kl.map(x => [x.id, rens(x.description)]))
  return da.filter(x => !x.unsolicited && x.externalAccess !== false && x.id !== 'PRAKSPEC').map(x => {
    const titel = rens(x.description), k = paaKl.get(x.id)
    return { titel, ...(k && k !== titel && { titelKl: k }), firma: 'Tusass', by: findBy(titel), opslaaet: dag(x.startDate), frist: dag(x.endDate), aaben: true, url: `https://www.tusass.gl/da/karriere/job/?id=${encodeURIComponent(x.id)}` }
  })
}
const tusass = async () => laesTusass(liste(await json('https://www.tusass.gl/api/jobs?lang=da'), 'Tusass'), await json('https://www.tusass.gl/api/jobs?lang=kl').catch(() => []))

// --- Greenland Airports
export const laesLufthavne = l => l.filter(x => !x.unsolicited && x.externalAccess !== false).map(x => {
  const titel = rens(x.description ?? x.title)
  return { titel, firma: 'Greenland Airports, Mittarfeqarfiit', by: findBy((x.locations ?? []).map(y => y.description).join(' ')) || findBy(titel), opslaaet: dag(x.startDate), frist: dag(x.endDate), aaben: true, url: `https://www.airports.gl/vacancy/?vacancyId=${encodeURIComponent(x.id)}` }
})
const lufthavne = async () => laesLufthavne(liste(await json('https://recruiting.mindkey.com/api/397904c0-2a29-4708-9b21-0581e47ea21d/vacancies/detailed?access=external'), 'Greenland Airports'))

// --- Grønlands Selvstyre (Emply)
export const laesEmply = (l, base) => l.filter(v => !v.talentPool).map(v => {
  const t = k => rens(v.translations?.find(x => new RegExp(k, 'i').test(`${x.languageKey} ${x.languageTitle}`))?.title)
  const titel = t('\\bda(-|\\b)|dansk|danish') || rens(v.title), kl = t('\\bkl(-|\\b)|kalaallisut|greenlandic|grønlandsk')
  const afd = rens(v.department).split(' / ')[0]
  return { titel, ...(kl && kl !== titel && { titelKl: kl }), firma: /Namminersorlutik/i.test(afd) ? 'Grønlands Selvstyre' : afd, by: findBy(titel) || findBy(v.location), opslaaet: dag(v.published), frist: nuuk(v.deadline), selvstyre: true, aaben: true, url: `${base}/ad/${v.titleAsUrl}/${v.shortId}/da` }
})
async function selvstyret() {
  const base = 'https://naalakkersuisut.career.emply.com'
  const d = await json(`${base}/api/integration/vacancy/get-page`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ count: 300, filters: [], langCode: 'da', offset: 0, searchText: '', sectionId: '292576d5-d7a5-4428-af77-76ece644e125', sortByProjectDataId: '', sortAscending: false, light: false, isJobAgent: false, siteId: null }) })
  return laesEmply(liste(d.vacancies, 'Selvstyret'), base)
}

// --- Sundhedsvæsenet
const MDR_KL = ['jan', 'feb', 'mar', 'apr', 'ma[aj]', 'juun|jun', 'juul|jul', 'a[gu]', 'sep', 'okt', 'nov', 'dec']
export function datoKl(s) { // "decembari 29-at 2026"
  const m = (s ?? '').toLowerCase().match(/([a-z]+)\s+(\d{1,2})[^\d]*(\d{4})/); if (!m) return dato(s)
  const i = MDR_KL.findIndex(r => new RegExp(`^(${r})`).test(m[1])); return i < 0 ? null : `${m[3]}-${String(i + 1).padStart(2, '0')}-${m[2].padStart(2, '0')}`
}
export const laesSundhed = h => [...h.matchAll(/<a href="(\/kl-gl\/suliffissarsiorit\/\d[^"]*)"[^>]*>([\s\S]*?)<\/a>/g)].flatMap(([, u, r]) => {
  const [titel, sted, frist] = [...r.matchAll(/<span[^>]*>([\s\S]*?)<\/span>/g)].map(m => tekst(m[1]))
  return titel && !UOPFORDRET.test(titel) ? [{ titel, firma: 'Sundhedsvæsenet', by: findBy(sted) || findBy(titel) || (/DIH|Dronning Ingrid/.test(`${titel} ${sted}`) ? 'Nuuk' : ''), kommune: '', tags: ['social og sundhed'], opslaaet: null, frist: datoKl(frist), aaben: true, url: `https://peqqik.gl${afkod(u)}` }] : []
})
const sundhed = async () => {
  const h = await (await hent('https://peqqik.gl/kl-gl/suliffissarsiorit')).text()
  if (!h.includes('JobsList_')) throw new Error('Sundhedsvæsenet: siden er bygget om')
  return laesSundhed(h)
}

// --- Ilisimatusarfik (regneark, som universitetets egen jobside viser)
export function laesCsv(t) {
  const ud = [[]]; let f = '', i = 0, q = false
  for (; i < t.length; i++) { const c = t[i]
    if (q) { if (c === '"' && t[i + 1] === '"') { f += '"'; i++ } else if (c === '"') q = false; else f += c }
    else if (c === '"') q = true; else if (c === ',') { ud.at(-1).push(f); f = '' } else if (c === '\n') { ud.at(-1).push(f.trim()); f = ''; ud.push([]) } else f += c }
  ud.at(-1).push(f.trim()); return ud.filter(r => r.some(Boolean))
}
async function universitet() {
  const r = laesCsv(await (await hent('https://docs.google.com/spreadsheets/d/1zpStoUuPqgqjlDrwpt8DFgaRNG3A4oL5dEqMxAKYCgU/gviz/tq?tqx=out:csv&gid=0')).text())
  if (!/titel/i.test(r[0]?.[0])) throw new Error('Ilisimatusarfik: ukendt svar')
  return r.slice(1).filter(x => x[0] && /^https:/.test(x[2])).map(([titel, frist, url]) => ({ titel: rens(titel), firma: 'Ilisimatusarfik', by: 'Nuuk', opslaaet: null, frist: dato(frist), selvstyre: true, aaben: true, url }))
}

// --- Brugseni (HR-ON)
export const laesHrOn = (h, navn) => h.split('<div class="jobposting">').slice(1).flatMap(r => {
  const url = r.match(/href="([^"]+\/show-job\/\d+)"/)?.[1], titel = tekst(r.match(/<h2>([\s\S]*?)<\/h2>/)?.[1]), t = tekst(r)
  if (!url || !titel || UOPFORDRET.test(titel)) return []
  return [{ titel, firma: navn, by: findBy(titel) || findBy(t), opslaaet: null, frist: dato(t.match(/(?:ansøgningsfrist|deadline)\D{0,40}(\d{1,2}\.? ?[a-zæøå]+\.? ?(?:\d{4})?|\d{1,2}[-./]\d{1,2}[-./]\d{4})/i)?.[1]), aaben: true, url }]
})
const hrOn = (id, navn) => async () => {
  const h = await (await hent(`https://${id}.hr-on.com/`)).text()
  if (!h.includes('siteWrapper')) throw new Error(`${navn}: siden er bygget om`)
  return laesHrOn(h, navn)
}

// --- Almindelige hjemmesider med links til opslag. Tilføj en arbejdsgiver ved at tilføje en linje.
// link: hvilke links er jobopslag. by: hvor jobbet er, når titlen ikke siger det.
const TOMT = /^(her|læs mere.*|læs\s*(hele\s*)?stillingsopslag.*|se (stillings)?opslag.*|se stillingsopslag|read more|mere)?$/i
const SIDER = [
  { navn: 'Hotel Hans Egede', side: 'https://hhe.gl/ledige-stillinger/', link: /hhe\.gl\/ledige_stillinger\/[^/]+/, by: 'Nuuk' },
  { navn: 'Hotel Nordbo', side: 'https://www.hotelnordbo.gl/ledige-stillinger', link: /\/ledige-stillinger\/[^/]+/, by: 'Nuuk' },
  { navn: 'Hotel SØMA', side: 'https://hotelsoma.com/career/', link: /\/job_bank\/[^/]+/ },
  { navn: 'World of Greenland', side: 'https://www.worldofgreenland.com/job-ilulissat', link: /worldofgreenland\.com\/[^/?#]+$/, tekst: /^se stillingsopslag/i, by: 'Ilulissat' },
  { navn: 'EMJ-Atcon', side: 'https://emj-atcon.gl/om-os/job-laereplads/', link: /\/media\/.+\.pdf/ },
  { navn: 'Permagreen Grønland', side: 'https://www.permagreen.gl/job-uddannelse/', link: /\/uploads\/.+\.pdf/ },
  { navn: 'Comby', side: 'https://comby.gl/om-comby/job-karriere/', link: /\/uploads\/.*job.*\.pdf/i },
  { navn: 'Brøndum Grønland', side: 'https://brondum.gl/job/', link: /brondum\.gl\/job\/[^/]+/ },
]
const pynt = s => rens(s.replace(/^stillingsopslag\s*[–:-]\s*/i, '').replace(/,?\s*(se|læs) mere\s*$/i, '').replace(/^genopslag\s*[–:-]\s*/i, ''))
/** Titlen er linkets egen tekst. Står der bare "her" eller "læs mere", bruges teksten lige før eller nærmeste overskrift. */
export function laesSide(h, k) {
  const navngivne = new Set() // links, der også findes med rigtig tekst: så gættes titlen ikke
  const ren = h.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style|svg|noscript)\b[\s\S]*?<\/\1>/gi, ''), fundne = new Map()
  const links = [...ren.matchAll(/<a\b[^>]*?href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)]
  for (const m of links) if (!TOMT.test(tekst(m[2]))) try { navngivne.add(new URL(afkod(m[1]), k.side).href) } catch { continue }
  for (const m of links) {
    let url; try { url = new URL(afkod(m[1]), k.side).href } catch { continue }
    const t = tekst(m[2]); if (url.includes('#') || t.includes('{') || !k.link.test(url) || (k.tekst && !k.tekst.test(t))) continue
    let titel = t
    if (TOMT.test(t)) {
      const foer = ren.slice(Math.max(0, m.index - 4000), m.index)
      const tr = foer.lastIndexOf('<tr'), blok = tekst(foer.slice(tr > foer.lastIndexOf('</tr>') ? tr : Math.max(foer.lastIndexOf('<li'), foer.lastIndexOf('<p'))))
      const over = [...foer.matchAll(/<h[1-6][^>]*>([\s\S]*?)<\/h[1-6]>/gi)].map(x => tekst(x[1])).filter(Boolean).at(-1) ?? ''
      titel = blok.length > 4 ? blok : over
    }
    titel = pynt(titel); if (titel.length < 4 || titel.length > 160 || UOPFORDRET.test(titel)) continue
    if (!(TOMT.test(t) && navngivne.has(url))) fundne.set(TOMT.test(t) ? `${url}|${titel}` : url, { titel, url })
  }
  return [...fundne.values()].map(({ titel, url }) => {
    const d = url.match(/\/uploads\/(\d{4})\/(\d{2})\//) // WordPress viser, hvornår filen er lagt op
    return { titel, firma: k.navn, by: findBy(titel) || findBy(decodeURIComponent(url).replace(/[-_/]/g, ' ')) || k.by || '', opslaaet: d ? `${d[1]}-${d[2]}-01` : null, frist: null, url }
  })
}
const side = k => async () => {
  const ud = []
  for (const j of laesSide(await (await hent(k.side)).text(), k)) { // et opslag, der er slettet bag linket, kommer ikke med
    const r = await fetch(j.url, { method: 'HEAD', signal: AbortSignal.timeout(15000) }).catch(() => null)
    if (r?.status !== 404 && r?.status !== 410) ud.push(j)
    await pause(200)
  }
  return ud
}

export const VIRKSOMHEDER = [
  ['Grønlands Selvstyre', selvstyret], ['Sundhedsvæsenet', sundhed], ['Tusass', tusass], ['Greenland Airports', lufthavne], ['Ilisimatusarfik', universitet],
  ['Brugseni', hrOn('kalaallitnunaannibrugseni', 'Kalaallit Nunaanni Brugseni')],
  ...SIDER.map(k => [k.navn, side(k)]),
]
