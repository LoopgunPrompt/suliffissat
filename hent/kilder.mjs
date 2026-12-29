// Én funktion pr. kilde. Hver returnerer en liste af rå job: { titel, under, firma, by, kommune, opslaaet, frist, url, ... }
// Der hentes kun fakta. Annoncetekst, billeder og kontaktpersoner gemmes aldrig.
import { dato, findBy, findKommune, rens } from './fakta.mjs'

const UA = 'SuliffissatBot/1.0 (+https://github.com/LoopgunPrompt/suliffissat)'
const pause = ms => new Promise(r => setTimeout(r, ms))
async function hent(url, init = {}, forsoeg = 2) {
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(url, { ...init, headers: { 'user-agent': UA, ...init.headers }, signal: AbortSignal.timeout(30000) })
      if (!r.ok) throw new Error(`HTTP ${r.status}`)
      return r
    } catch (e) { if (i >= forsoeg) throw new Error(`${new URL(url).host}: ${e.message}`); await pause(2000 * (i + 1)) }
  }
}
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', aelig: 'æ', oslash: 'ø', aring: 'å', AElig: 'Æ', Oslash: 'Ø', Aring: 'Å', eacute: 'é', ndash: '–', mdash: '—', rsquo: '’', rdquo: '”', ldquo: '“', bdquo: '„' }
export const afkod = s => s.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d)).replace(/&(\w+);/g, (m, n) => ENT[n] ?? m)
export const tekst = h => rens(afkod((h ?? '').replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ')))

async function suliSide(side, culture) {
  return (await hent('https://suli.gl/api/job-advertisements/search', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ query: '*', culture, paginationSettings: { pageNumber: side, pageSize: 100 } }),
  })).json()
}
async function suliAlle(culture) {
  const ud = []
  for (let side = 1, sider = 1; side <= sider && side <= 20; side++) {
    const d = await suliSide(side, culture); sider = d.totalPages; ud.push(...d.items); await pause(400)
  }
  return ud
}
export async function suli() {
  const [da, kl] = [await suliAlle('da'), await suliAlle('kl')]
  const klTitel = new Map(kl.map(x => [x.umbracoContentNodeKey, x]))
  return da.filter(x => x.status === 'published').map(x => {
    const under = rens(x.heading), titel = rens(x.title), type = x.employmentType?.nameDA ?? '', k = klTitel.get(x.umbracoContentNodeKey)
    const titelKl = rens(k?.title), underKl = rens(k?.heading)
    return {
      titel, under: under.toLowerCase() === titel.toLowerCase() ? '' : under, firma: x.companyName,
      ...(titelKl && titelKl !== titel && { titelKl }), ...(underKl && underKl !== under && { underKl }),
      by: findBy(x.city), kommune: findKommune(x.municipality?.name),
      opslaaet: x.applicationPosted?.slice(0, 10) ?? null, frist: x.applicationDeadline?.slice(0, 10) ?? null,
      bolig: !!x.housingAvailable, laerling: !!x.isApprenticeship || /lærling/i.test(type), deltid: /deltid/i.test(type), midlertidig: /tidsbegr/i.test(type), url: x.url,
    }
  })
}

export function laesSjob(h) { // én annonceside
  const meta = n => afkod(h.match(new RegExp(`property="${n}" content="([^"]*)"`))?.[1] ?? '')
  const tags = [...h.matchAll(/property="article:tag" content="([^"]*)"/g)].map(m => afkod(m[1]).toLowerCase())
  const t = tekst(h), fakta = t.slice(Math.max(0, t.indexOf('FAKTA')), t.indexOf('FAKTA') + 700)
  const felt = (a, b) => fakta.match(new RegExp(`${a}\\s*:\\s*(.*?)\\s*(?:${b})\\s*:`, 'i'))?.[1] ?? ''
  const opslaaet = meta('article:published_time').slice(0, 10) || null, titel = rens(meta('og:title'))
  const brod = t.slice(t.indexOf('FAKTA'), t.indexOf('Flere stillinger') > 0 ? t.indexOf('Flere stillinger') : undefined)
  return {
    titel, firma: rens(felt('Virksomhed', 'Ansøgningsfrist|Kontakt|Tiltrædelse|Arbejdssted')), tags,
    by: findBy(titel) || findBy(brod.slice(0, 1200)), kommune: tags.map(findKommune).find(Boolean) ?? '',
    opslaaet, frist: dato(felt('Ansøgningsfrist', 'Kontakt|Tiltrædelse|Arbejdssted|Virksomhed') || fakta.match(/ansøgningsfrist\s*:?\s*(.{0,60})/i)?.[1], opslaaet),
    selvstyre: tags.includes('grønlands selvstyre'),
  }
}
export async function sjob(cache) {
  const h = await (await hent('https://www.sjob.gl/tag/job%20dk')).text()
  const urls = [...new Set([...h.matchAll(/https:\/\/www\.sjob\.gl\/job-dk\/[^"?\s]+\/\d+/g)].map(m => m[0]))]
  const ud = []
  for (const url of urls) { // hver annonce hentes kun én gang, derefter bruges cachen
    if (!cache[url]) { cache[url] = laesSjob(await (await hent(url)).text()); await pause(400) }
    ud.push({ ...cache[url], url })
  }
  for (const u of Object.keys(cache)) if (u.includes('sjob.gl') && !urls.includes(u)) delete cache[u]
  return ud
}

export async function alfred(cache) {
  const h = await (await hent('https://alfred.gl/')).text()
  const urls = [...new Set([...h.matchAll(/"\/job\/([a-z0-9-]+)"/g)].map(m => `https://alfred.gl/job/${m[1]}`))]
  const ud = []
  for (const url of urls) {
    if (!cache[url]) {
      const s = await (await hent(url)).text(), ld = s.match(/application\/ld\+json[^>]*>([\s\S]*?)<\/script>/)?.[1]
      if (!ld) continue
      const d = JSON.parse(ld), a = d.jobLocation?.address ?? {}
      cache[url] = {
        titel: rens(d.title), firma: d.hiringOrganization?.name ?? '', by: findBy(a.addressLocality) || findBy(d.title), kommune: '',
        opslaaet: d.datePosted?.slice(0, 10) ?? null, frist: d.validThrough?.slice(0, 10) ?? null, deltid: d.employmentType === 'PART_TIME',
      }
      await pause(400)
    }
    ud.push({ ...cache[url], url })
  }
  return ud
}

export function laesMindkey(h, base, navn) { // liste-siderne som kommuner, Pisiffik og KNR indlejrer på egne hjemmesider
  return [...h.matchAll(/<tr class="(?:even|odd)">([\s\S]*?)<\/tr>/g)].flatMap(([, r]) => {
    const a = r.match(/class="title"[^>]*>\s*<a[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i); if (!a) return []
    const titel = tekst(a[2]), uddrag = tekst(r.match(/class="text">([\s\S]*?)<\/div>/)?.[1])
    if (!titel || /uopfordret/i.test(titel)) return []
    return [{
      titel, firma: navn, by: findBy(titel) || findBy(uddrag), kommune: findKommune(navn),
      opslaaet: dato(tekst(r.match(/class="startDate">([\s\S]*?)<\/div>/)?.[1])), frist: dato(tekst(r.match(/class="endDate">([\s\S]*?)<\/div>/)?.[1])),
      url: new URL(afkod(a[1]), base).href,
    }]
  })
}
const mindkey = (id, navn) => async () => {
  const base = `https://mkjob${id}.azurewebsites.net/da-dk/default.aspx`
  return laesMindkey(await (await hent(base)).text(), base, navn)
}
export function laesMindkeyNy(h, base, navn, kunGL) {
  return [...h.matchAll(/title-link" href="([^"]+)">([\s\S]*?)<\/a>(?:<p class="teaser-text">([\s\S]*?)<\/p>)?[\s\S]*?data-label="Ansøgningsfrist">([\s\S]*?)<\/td>/g)].flatMap(([, u, t, sted, frist]) => {
    const titel = tekst(t), s = tekst(sted)
    if (/uopfordre/i.test(titel) || (kunGL && !/grønland|greenland/i.test(s) && !findBy(titel))) return []
    return [{ titel, firma: navn, by: findBy(s) || findBy(titel), kommune: '', opslaaet: null, frist: dato(tekst(frist)), url: new URL(afkod(u), base).href }]
  })
}
const mindkeyNy = (id, navn, kunGL) => async () => {
  const base = `https://${id}.recruiting.mindkey-app.com/`
  return laesMindkeyNy(await (await hent(base + 'da-DK/open-vacancies')).text(), base, navn, kunGL)
}

// Rækkefølgen bestemmer, hvilken kildes tekst der vises, når et job findes flere steder.
export const KILDER = [
  ['suli.gl', suli], ['SJOB', sjob],
  ['Kommuneqarfik Sermersooq', mindkey('sermersooq', 'Kommuneqarfik Sermersooq')], ['Avannaata Kommunia', mindkey('avannaata', 'Avannaata Kommunia')],
  ['Qeqqata Kommunia', mindkey('qeqqata', 'Qeqqata Kommunia')], ['Kommune Qeqertalik', mindkey('qeqertalik', 'Kommune Qeqertalik')],
  ['Kommune Kujalleq', mindkey('kujalleq', 'Kommune Kujalleq')], ['Pisiffik', mindkey('pisiffik', 'Pisiffik')], ['KNR', mindkey('knr', 'KNR')],
  ['Royal Greenland', mindkeyNy('royalgreenland', 'Royal Greenland', true)], ['INI', mindkeyNy('ini', 'INI')], ['Alfreð', alfred],
]
