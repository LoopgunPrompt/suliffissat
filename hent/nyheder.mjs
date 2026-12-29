// Nyheder om arbejdsliv og erhverv. Der gemmes kun overskrift, dato, kilde og link. Kør: npm run nyheder
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { afkod, hent, pause } from './net.mjs'
import { rens } from './fakta.mjs'

const MDR = { jan: 1, feb: 2, mar: 3, apr: 4, maj: 5, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, okt: 10, oct: 10, nov: 11, dec: 12 }
export const rssDato = s => { const m = (s ?? '').toLowerCase().match(/(\d{1,2}) ([a-z]{3})[a-z]* (\d{4})/); return m && MDR[m[2]] ? `${m[3]}-${String(MDR[m[2]]).padStart(2, '0')}-${m[1].padStart(2, '0')}` : null }

// KNR skriver om alt muligt. Kun overskrifter om job, løn, fagforeninger og erhverv tages med.
const EMNER = /\bSIK\b|\bGE\b|grønlands erhverv|\bIMAK\b|\bPPK\b|fagforening|overenskomst|\bløn|lønn|strejke|lockout|arbejds|\bjob|ansatte|medarbejder|fyre[rst]|fyring|ledig|lærling|erhverv|virksomhed|iværksætter|konkurs|direktør|fiskeri|minen?\b|minedrift|turisme|byggeri|underskud|overskud|\bskat/i
export const relevant = titel => EMNER.test(titel)

const poster = x => x.split('<item>').slice(1).map(r => {
  const felt = n => rens(afkod((r.match(new RegExp(`<${n}>([\\s\\S]*?)</${n}>`))?.[1] ?? '').replace(/<!\[CDATA\[|\]\]>/g, '')))
  return { titel: felt('title'), url: felt('link'), dato: rssDato(felt('pubDate')) }
}).filter(x => x.titel && x.dato)
export const laesGE = x => poster(x).filter(p => p.url.startsWith('https://sulisitsisut.gl/nyheder/')) // feedet har også de grønlandske og engelske udgaver
const ge = async () => {
  const x = await (await hent('https://sulisitsisut.gl/feed/?post_type=nyheder')).text()
  if (!x.includes('<rss')) throw new Error('GE afviser automatisk hentning') // sker af og til. Vi går ikke uden om spærren, men prøver igen næste time
  return laesGE(x)
}
export const laesKNR = x => poster(x).filter(p => p.url.startsWith('https://knr.gl/') && relevant(p.titel))
const knr = async () => laesKNR(await (await hent('https://knr.gl/da/rss')).text())

export const laesTag = h => [...h.matchAll(/"headline":("(?:[^"\\]|\\.)*"),"url":("(?:[^"\\]|\\.)*")/g)].map(m => ({ titel: rens(JSON.parse(m[1])), url: JSON.parse(m[2]) }))
async function sermitsiaq(kendte) {
  const fundne = new Map()
  for (const emne of ['sik', 'overenskomst', 'arbejdsmarked', 'erhverv']) { for (const x of laesTag(await (await hent(`https://www.sermitsiaq.ag/tag/${emne}`)).text()).slice(0, 10)) fundne.set(x.url, x); await pause(400) }
  const ud = []
  for (const x of fundne.values()) { // datoen står kun på selve artiklen, så den hentes én gang
    if (!/^https:\/\/www\.sermitsiaq\.ag\//.test(x.url)) continue
    let dato = kendte[x.url]
    if (!dato) { dato = (await (await hent(x.url)).text()).match(/"datePublished":"(\d{4}-\d{2}-\d{2})/)?.[1]; await pause(400) }
    if (dato) { kendte[x.url] = dato; ud.push({ ...x, dato }) }
  }
  for (const u of Object.keys(kendte)) if (!fundne.has(u)) delete kendte[u]
  return ud
}

export function saml(lister, idag = new Date().toISOString().slice(0, 10)) {
  const fra = new Date(Date.parse(idag) - 120 * 864e5).toISOString().slice(0, 10), set = new Set()
  return Object.entries(lister).flatMap(([kilde, l]) => l.map(x => ({ titel: x.titel, url: x.url, dato: x.dato, kilde })))
    .filter(x => x.dato >= fra && x.dato <= idag && !set.has(x.url) && set.add(x.url)).sort((a, b) => b.dato.localeCompare(a.dato)).slice(0, 40)
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const f = 'data/nyheder.json', gl = await readFile(f, 'utf8').then(JSON.parse).catch(() => ({ nyheder: [], datoer: {} })), datoer = gl.datoer ?? {}, lister = {}
  for (const [navn, fn] of [['Grønlands Erhverv', ge], ['Sermitsiaq', () => sermitsiaq(datoer)], ['KNR', knr]]) {
    let l = []
    try { l = await fn(); console.log('ok  ', navn, l.length) } catch (e) { console.log('FEJL', navn, e.message) }
    lister[navn] = [...l, ...gl.nyheder.filter(x => x.kilde === navn)] // ældre nyheder bliver, til de er 4 måneder gamle
  }
  await mkdir('data', { recursive: true }); await writeFile(f, JSON.stringify({ nyheder: saml(lister), datoer }, null, 1))
}
