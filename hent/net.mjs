// Netværk og afkodning af HTML, fælles for alle kilder.
import { rens } from './fakta.mjs'

const UA = 'SuliffiitBot/1.0 (+https://github.com/LoopgunPrompt/suliffissat)'
export const pause = ms => new Promise(r => setTimeout(r, ms))
export async function hent(url, init = {}, forsoeg = 2) {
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
