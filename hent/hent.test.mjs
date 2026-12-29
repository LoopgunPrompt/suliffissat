import test from 'node:test'
import assert from 'node:assert/strict'
import { branche, dato, erSamme, findBy, firma, samlDubletter } from './fakta.mjs'
import { laesMindkey, laesSjob } from './kilder.mjs'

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
