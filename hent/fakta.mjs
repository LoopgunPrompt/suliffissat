// Fælles regler: byer, brancher, datoer, navne og dubletter. Ingen netværkskald her, så alt kan testes.
export const BYER = [ // navn, bredde, længde, kommune, andre navne
  ['Qaanaaq', 77.47, -69.23, 'Avannaata'], ['Pituffik', 76.53, -68.7, 'Avannaata', 'thule air base'],
  ['Upernavik', 72.79, -56.15, 'Avannaata'], ['Uummannaq', 70.67, -52.13, 'Avannaata'],
  ['Ilulissat', 69.22, -51.1, 'Avannaata'], ['Qeqertarsuaq', 69.25, -53.54, 'Qeqertalik'],
  ['Qasigiannguit', 68.82, -51.19, 'Qeqertalik'], ['Aasiaat', 68.71, -52.87, 'Qeqertalik'], ['Kangaatsiaq', 68.31, -53.46, 'Qeqertalik'],
  ['Kangerlussuaq', 67.01, -50.69, 'Qeqqata'], ['Sisimiut', 66.94, -53.67, 'Qeqqata'], ['Sarfannguit', 66.9, -52.86, 'Qeqqata'],
  ['Itilleq', 66.58, -53.5, 'Qeqqata'], ['Kangaamiut', 65.82, -53.34, 'Qeqqata'], ['Maniitsoq', 65.42, -52.9, 'Qeqqata'],
  ['Atammik', 64.8, -52.18, 'Qeqqata'], ['Napasoq', 65.04, -52.38, 'Qeqqata'],
  ['Nuuk', 64.18, -51.72, 'Sermersooq', 'nuussuaq', 'qinngorput', 'nuummi', 'nuukullak'], ['Kapisillit', 64.43, -50.27, 'Sermersooq'],
  ['Kangerluarsoruseq', 63.7, -51.55, 'Sermersooq'], ['Qeqertarsuatsiaat', 63.09, -50.68, 'Sermersooq'], ['Paamiut', 61.99, -49.67, 'Sermersooq', 'frederikshåb'],
  ['Narsarsuaq', 61.16, -45.43, 'Kujalleq'], ['Narsaq', 60.91, -46.05, 'Kujalleq'], ['Igaliku', 60.99, -45.42, 'Kujalleq'],
  ['Qaqortoq', 60.72, -46.04, 'Kujalleq', 'qaqortumi'], ['Alluitsup Paa', 60.46, -45.57, 'Kujalleq'], ['Nanortalik', 60.14, -45.24, 'Kujalleq'],
  ['Tasiilaq', 65.61, -37.64, 'Sermersooq'], ['Kulusuk', 65.57, -37.18, 'Sermersooq'], ['Ittoqqortoormiit', 70.48, -21.97, 'Sermersooq'],
].map(([navn, , , kommune, ...alias]) => ({ navn, kommune, ord: [navn.toLowerCase(), ...alias] }))
const KOMMUNER = ['Avannaata', 'Qeqertalik', 'Qeqqata', 'Sermersooq', 'Kujalleq']

const bogstav = 'a-zæøåéðüö'
const harOrd = (t, o) => new RegExp(`(?<![${bogstav}])${o}(?:s|mi|mut|imi)?(?![${bogstav}])`, 'i').test(t)
/** Find by i en tekst. Kun når præcis én by nævnes, så "Nuuk eller Sisimiut" ikke gættes forkert. */
export function findBy(tekst) {
  const f = BYER.filter(b => b.ord.some(o => harOrd(tekst ?? '', o)))
  return f.length === 1 ? f[0].navn : ''
}
export const kommuneFor = by => BYER.find(b => b.navn === by)?.kommune ?? ''
export const findKommune = t => KOMMUNER.find(k => (t ?? '').toLowerCase().includes(k.toLowerCase())) ?? ''

const BRANCHER = [
  // Klare titler først, så ord som "Formandens Departement" og "Ejendomsområdet" ikke trækker jobbet over i teknik
  ['kontor', /departementschef|kontorchef|afdelingschef|fuldmægtig|jurist|økonom(?!a)|bogholder|sekretær|hr-|regnskab/i],
  ['handel', /salgsmed|salgskons|butikschef|sælger/i],
  ['skole', /lærer|pædagog|skole|undervis|børnehave|vuggestue|daginstitution|dagtilbud|fritid|institution|atuarfi|meeqq|perorsaa|ilinniartits|studievejled|uddannelse|barnehjælp|støtteperson|censor|akuleri|kulturskole/i],
  ['sundhed', /læge|syge|sundhed|social|omsorg|pleje|plejer|terapeut|tandl|jordemoder|behandler|psykolog|rådgiver.*(familie|børn)|familie|hjemmehjælp|hjemmesyge|støttekorps|flyver|pension|handicap|bosted|alderdom|døgn|massør|portør|bioanalyt|napparsi/i],
  ['hotel', /gastronomi/i],
  ['skole', /adjunkt|ph\.?d|videnskabelig/i],
  ['sikkerhed', /politi|betjent|fængsel|anstalt|brand|redning|beredskab|security|vagt|kriminal/i],
  ['teknik', /lufthavn|airport|mittarfik|commander|sensoroperat|danmarkshavn/i],
  ['hav', /fisk|skipper|sømand|matros|styrmand|trawler|produktionsmedarb|fabrik|havn|maskinchef|skib|laks|reje|tunisass|stevedor|terminal/i],
  ['hotel', /hotel|restaurant|kok\b|kokke|køkken|tjener|café|cafe|cater|bager|stuepige|reception|housekeep|guide|turis|waiter|chef de|bartender|hovmester|opvask|burger|smørrebrød|take-?away|ernæring|\bchef – kitchen|head chef|sunset boulevard|kantine|konditor|cook/i],
  ['teknik', /tømrer|elektrik|vvs|murer|maler|mekaniker|maskin|teknik|ingeniør|smed|svejs|montør|håndværk|entrepr|bygge|pedel|ejendom|vicevært|chauffør|lager|drift|projektleder|konstruk|landmål|worker|labourer|electric|millwright|beton|aircraft|strukt|operator|handyman|værksted|flymek|camp|technician|construction|rigger|welder|mining|mine|anlæg|rørlæg|kran|glarmester|bådeb|renovation|miljøarbejd|flight|pilot|materiale|forsyning|maintenance|carpenter|ironwork|formand/i],
  ['handel', /butik|salg|sælger|kasse|indkøb|detail|delikatesse|slagter|varem|retail|torrak|jysk|ilva|spar |pisattat|produktchef|kunde|shop|afdelingsleder.*(pisiffik|brugsen)|frisør|barber|rengør|cleaning|service|postbud|ekspedient/i],
]
const TAG = { undervisning: 'skole', 'social og sundhed': 'sundhed', 'ingeniør og teknik': 'teknik', 'industri og håndværk': 'teknik', 'handel og service': 'handel', 'salg og kommunikation': 'handel' }
export function branche(titel, tags = []) {
  for (const [b, re] of BRANCHER) if (re.test(titel)) return b
  for (const t of tags) if (TAG[t]) return TAG[t]
  return 'kontor'
}

const MDR = ['jan', 'feb', 'mar', 'apr', 'maj', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec']
const iso = (y, m, d) => {
  const s = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
  const t = new Date(s + 'T00:00:00Z'); return !isNaN(t) && t.toISOString().startsWith(s) ? s : null
}
/** "15. januar", "03. februar 2027 kl. 12", "07-01-2027" -> ISO. Uden årstal vælges første dato efter opslaget. */
export function dato(tekst, opslaaet) {
  const t = (tekst ?? '').toLowerCase()
  let m = t.match(/(\d{1,2})[-./](\d{1,2})[-./](\d{4})/); if (m) return iso(m[3], m[2], m[1])
  m = t.match(/(\d{1,2})\.?\s*(jan|feb|mar|apr|maj|jun|jul|aug|sep|okt|nov|dec)[a-z]*\.?,?\s*(\d{4})?/); if (!m) return null
  const mm = MDR.indexOf(m[2]) + 1; if (m[3]) return iso(m[3], mm, m[1])
  const fra = opslaaet ?? new Date().toISOString().slice(0, 10), y = +fra.slice(0, 4), d = iso(y, mm, m[1])
  return d && d >= fra ? d : iso(y + 1, mm, m[1])
}

export const rens = s => (s ?? '').replace(/\u00a0/g, ' ').replace(/\s*\(copy\)/gi, '').replace(/\s+/g, ' ').trim().replace(/[.\s]+$/, '')
const FAST = { 'Hs Greenland': 'HS Greenland', 'Kpmmune Kujalleq': 'Kommune Kujalleq', 'Permagreen Greenland': 'Permagreen Grønland' }
export function firma(navn) {
  let n = rens(navn).replace(/,?\s*\b(a\/s|aps|i\/s|ltd\.?|p\/s)(?=[\s,]|$)\.?/gi, '').replace(/\s+,/g, ',').trim().replace(/,$/, '')
  if (n.length > 5 && n === n.toUpperCase()) n = n.toLowerCase().replace(/(^|[\s-])\p{L}/gu, x => x.toUpperCase())
  return FAST[n] ?? n
}

const STOP = new Set('til i på og ved for af en et den det der søger søges med eller hos genopslag ny nye stilling stillinger som vil du job the and to in of a'.split(' '))
const ord = s => new Set(rens(s).toLowerCase().replace(/[^a-zæøåéü0-9]+/g, ' ').split(' ').filter(o => o.length > 1 && !STOP.has(o)))
const lighed = (a, b) => { if (!a.size || !b.size) return 0; let f = 0; for (const o of a) if (b.has(o)) f++; return f / Math.min(a.size, b.size) * (f / Math.max(a.size, b.size) > 0.34 ? 1 : 0.6) }
const sammeFirma = (a, b) => { const x = ord(a), y = ord(b); return lighed(x, y) >= 0.99 }
const dage = (a, b) => Math.abs(Date.parse(a) - Date.parse(b)) / 864e5

export function erSamme(a, b) {
  if (a.by && b.by && a.by !== b.by) return false
  if (a.kilder[0].navn === b.kilder[0].navn) return rens(a.titel).toLowerCase() === rens(b.titel).toLowerCase() && (a.under ?? '') === (b.under ?? '') && a.firma === b.firma && a.by === b.by && a.frist === b.frist
  // Præcis samme titel og frist hos to kilder er samme job, også når de skriver arbejdsgiveren forskelligt
  const ta = [...ord(a.titel)].join(' '), ens = ta && ta === [...ord(b.titel)].join(' ')
  if (ens && a.frist === b.frist && (!a.firma || !b.firma || (a.frist && (a.selvstyre || b.selvstyre || ta.split(' ').length >= 3)))) return true
  if (!sammeFirma(a.firma, b.firma) && !(a.selvstyre && b.selvstyre)) return false
  const A = [a.titel, a.under].filter(Boolean).map(ord), B = [b.titel, b.under].filter(Boolean).map(ord)
  const l = Math.max(...A.flatMap(x => B.map(y => lighed(x, y))))
  return l >= (a.frist && b.frist && dage(a.frist, b.frist) > 3 ? 0.99 : 0.75) && !(a.frist && b.frist && dage(a.frist, b.frist) > 21)
}
/** Slå opslag sammen. Alle kilder bevares som links på jobbet. */
export function samlDubletter(liste) {
  const ud = []
  for (const j of liste) {
    const s = ud.find(x => !x.kilder.some(k => k.navn === j.kilder[0].navn && k.url !== j.kilder[0].url && x.kilder.length > 1) && erSamme(x, j))
    if (!s) { ud.push({ ...j, kilder: [...j.kilder] }); continue }
    for (const k of j.kilder) if (!s.kilder.some(x => x.navn === k.navn)) s.kilder.push(k)
    s.by ||= j.by; s.firma ||= j.firma; if (j.titelKl) { s.titelKl ??= j.titelKl; s.underKl ??= j.underKl } s.kommune ||= j.kommune; s.frist ??= j.frist; s.bolig ||= j.bolig; s.under ||= j.under
    if (j.opslaaet && (!s.opslaaet || j.opslaaet < s.opslaaet)) s.opslaaet = j.opslaaet
  }
  return ud
}
