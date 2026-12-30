import test from 'node:test'
import assert from 'node:assert/strict'
import { branche, dato, erSamme, findBy, firma, samlDubletter } from './fakta.mjs'
import { laesMindkey, laesMindkeyNy, laesSjob } from './kilder.mjs'
import { adminMail, sager } from '../supabase/functions/jobagent/admin.ts'
import { rssDato, relevant, saml } from './nyheder.mjs'
import { datoKl, laesEmply, laesSide } from './virksomheder.mjs'

test('datoer', () => {
  assert.equal(dato('03. februar 2027 kl. 12:00 GRL tid', '2026-12-23'), '2027-02-03')
  assert.equal(dato('15. januar', '2026-12-18'), '2027-01-15')
  assert.equal(dato('07-01-2027'), '2027-01-07')
  assert.equal(dato('snarest muligt'), null)
  assert.equal(dato('31. februar 2027'), null)
})
test('byer gættes kun, når én by er nævnt', () => {
  assert.equal(findBy('Pædagog til Paarsisor i Ittoqqortoormiit'), 'Ittoqqortoormiit')
  assert.equal(findBy('Nuuk / Sisimiut'), '')
  assert.equal(findBy('Sundhedsassistent'), '')
})
test('firma og branche', () => {
  assert.equal(firma('HOTEL HANS EGEDE A/S'), 'Hotel Hans Egede')
  assert.equal(firma('PISIFFIK A/S'), 'Pisiffik')
  assert.equal(branche('Rådgivningslærer'), 'skole')
  assert.equal(branche('Departementschef i Formandens Departement'), 'kontor')
  assert.equal(branche('Kontorchef til Bolig- og Ejendomsområdet'), 'kontor')
  assert.equal(branche('ILVA i Sarfaarsuit Center søger to salgsmedarbejdere'), 'handel')
  assert.equal(branche('Tømrer'), 'teknik')
  assert.equal(branche('Specialkonsulent', ['social og sundhed']), 'sundhed')
})
const j = (navn, titel, ekstra) => ({ titel, firma: 'Kommuneqarfik Sermersooq', by: 'Nuuk', frist: '2027-01-18', kilder: [{ navn, url: navn + titel }], ...ekstra })
test('dubletter på tværs af kilder samles', () => {
  const r = samlDubletter([j('suli.gl', 'Souschef', { under: 'Souschef søges til Paarsisoq' }), j('Sermersooq', 'Souschef søges til Paarsisoq'), j('Sermersooq', 'Souschef til Nukariit')])
  assert.equal(r.length, 2); assert.equal(r[0].kilder.length, 2)
})
test('forskellige byer er forskellige job', () => assert.equal(erSamme(j('a', 'Lærer til skole'), j('b', 'Lærer til skole', { by: 'Paamiut' })), false))
test('SJOB-side', () => {
  const r = laesSjob('<meta property="og:title" content="IT-supporter Campus Kujalleq"><meta property="article:published_time" content="2026-12-23T11:15:56Z"><meta property="article:tag" content="kujalleq"><p>FAKTA</p><b>Stillingstype</b>: IT-supporter <b>Virksomhed</b>:&nbsp;Campus Kujalleq <b>Ansøgningsfrist</b>: 15 januar 2027, kl. 13 <b>Kontakt</b>: X <p>CAK i Qaqortoq søger</p>')
  assert.deepEqual([r.firma, r.frist, r.by, r.kommune], ['Campus Kujalleq', '2027-01-15', 'Qaqortoq', 'Kujalleq'])
})
test('MindKey-liste', () => {
  const r = laesMindkey('<tr class="even"><td><div class="startDate">18-12-2026</div></td><td><div class="title"><A href="Details.aspx?VID=1">L&#230;rer i Ilulissat</a></div><div class="text">x</div></td><td><div class="endDate">07-01-2027</div></td></tr>', 'https://x.net/da-dk/default.aspx', 'Avannaata Kommunia')
  assert.deepEqual([r[0].titel, r[0].by, r[0].frist, r[0].url], ['Lærer i Ilulissat', 'Ilulissat', '2027-01-07', 'https://x.net/da-dk/Details.aspx?VID=1'])
})

test('samme job hos to kilder med forskelligt arbejdsgivernavn', () => {
  const a = j('SJOB', 'Vikar konsulent i Angerlarsimaffik Uulineq', { firma: 'Angerlarsimaffik Uulineq' }), b = j('Selvstyret', 'Vikar konsulent i Angerlarsimaffik Uulineq', { firma: 'Grønlands Selvstyre' })
  assert.equal(erSamme(a, b), true)
  assert.equal(erSamme(j('a', 'Regnskabschef', { by: '', firma: 'X' }), j('b', 'Regnskabschef', { firma: 'Y' })), false)
})
test('MindKey uden frist og sted (Air Greenland)', () => {
  const r = laesMindkeyNy('<tr><td class="start-date"><span>13. juli 2026</span></td><td><a class="title-link" href="da-DK/vacancy/1">Mekaniker</a><p class="teaser-text"> Værkstedet i Nuuk </p></td></tr><tr><td><a class="title-link" href="x">Uopfordrede ansøgning</a></td></tr>', 'https://a.dk/', 'Air Greenland')
  assert.equal(r.length, 1); assert.deepEqual([r[0].by, r[0].opslaaet, r[0].frist, r[0].url], ['Nuuk', '2026-07-13', null, 'https://a.dk/da-DK/vacancy/1'])
})
test('Emply: frist i grønlandsk tid og titel på begge sprog', () => {
  const [r] = laesEmply([{ title: 'X', titleAsUrl: 'x', shortId: 'q', department: 'Namminersorlutik Oqartussat', location: 'Nuuk, Greenland', published: '2026-12-16T10:00:00Z', deadline: '2027-01-18T01:59:00Z', translations: [{ languageKey: 'da', title: 'Projektleder' }, { languageKey: 'kl', title: 'Suliniutinut aqutsisoq' }] }], 'https://b')
  assert.deepEqual([r.titel, r.titelKl, r.frist, r.firma, r.by], ['Projektleder', 'Suliniutinut aqutsisoq', '2027-01-17', 'Grønlands Selvstyre', 'Nuuk'])
})
test('grønlandske datoer', () => { assert.equal(datoKl('decembari 29-at 2026'), '2026-12-29'); assert.equal(datoKl('juuli 1-at 2027'), '2027-07-01'); assert.equal(datoKl('juuni 5-at 2027'), '2027-06-05') })
test('almindelige sider: titel fra overskrift, listepunkt eller tabel', () => {
  const k = { side: 'https://f.gl/job/', navn: 'F', link: /\.pdf|\/kok/ }
  const r = laesSide('<h4>Tømrer i Nuuk</h4><p>Tekst</p><p><a href="/a.pdf">Læs stillingsopslag her</a></p><ul><li>Maler til Narsaq, se mere <a href="/uploads/2026/10/b.pdf">her</a></li></ul><table><tr><td>Kok søges</td><td><a href="/kok">Se stillingsopslag</a></td></tr></table><a href="/c.pdf">Uopfordret ansøgning</a>', k)
  assert.deepEqual(r.map(x => [x.titel, x.by, x.opslaaet]), [['Tømrer i Nuuk', 'Nuuk', null], ['Maler til Narsaq', 'Narsaq', '2026-10-01'], ['Kok søges', '', null]])
})
test('nyheder', () => {
  assert.equal(rssDato('tir, 29 dec 2026 12:03:39 -0200'), '2026-12-29')
  assert.equal(relevant('KNI ansætter ny administrerende direktør'), true); assert.equal(relevant('USA har angrebet Cuba'), false)
  assert.equal(saml({ A: [{ titel: 'x', url: 'u', dato: '2026-12-01' }], B: [{ titel: 'x', url: 'u', dato: '2026-12-01' }, { titel: 'gl', url: 'v', dato: '2026-01-01' }] }, '2026-12-30').length, 1)
})

test('mail til administratoren', () => {
  const nu = Date.parse('2026-12-30T12:00:00Z'), k = t => ({ navn: 'SJOB', ok: false, fejl: 'HTTP 500', fejlSiden: `2026-12-30T${t}:00:00Z` })
  assert.equal(sager([], [], [k('11'), { navn: 'KNI', ok: true }], nu).length, 0) // kort udfald giver ingen mail
  const s = sager([{ id: '1', titel: 'Kok <b>', firma: 'Café' }], [{ id: '2', emne: 'fjern' }], [k('05')], nu)
  assert.deepEqual(s.map(x => x.noegle), ['job:1', 'besked:2', 'kilde:SJOB'])
  const m = adminMail(s, 'https://www.suliffiit.gl')
  assert.equal(m.emne, 'Suliffiit: 1 job til godkendelse, 1 ny besked, 1 kilde fejler')
  assert.ok(m.html.includes('Kok &lt;b&gt;') && m.text.includes('https://www.suliffiit.gl/#admin'))
})
