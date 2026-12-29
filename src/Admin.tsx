import { useCallback, useEffect, useState } from 'react'
import { KontoForm } from './Dialoger'
import { Drift, type KildeStatus } from './Drift'
import { sb, type Konto } from './konto'
import { OpslagVis } from './Opret'
import type { Job } from '../supabase/functions/jobagent/match'
import type { Tekst } from './tekst'
import type { EgetJob, Statistik } from './virksomhed'

type Raekke = { job: EgetJob; email: string }
const SIDER: Record<string, string> = { '': 'Forsiden', loen: 'Tjek din løn', opret: 'Opret job', 'min-side': 'Min side', kontakt: 'Kontakt', privatliv: 'Privatliv' }
const iDag = (plus = 0) => new Date(Date.now() + plus * 864e5).toISOString().slice(0, 10)
const tal = (n: number) => new Intl.NumberFormat('da-DK').format(n)

function Liste({ titel, data, tom }: { titel: string; data: { navn: string; antal: number }[]; tom: string }) {
  const maks = Math.max(1, ...data.map(d => d.antal))
  return <div><h3>{titel}</h3>{data.length === 0 ? <p className="hvem">{tom}</p> : <ul className="toplist">{data.map((d, i) => <li key={i}><span>{d.navn}</span><b>{tal(d.antal)}</b><i style={{ width: `${(d.antal / maks) * 100}%` }} /></li>)}</ul>}</div>
}

/** Kun for administratorer. Rettighederne håndhæves i databasen, ikke her. */
export function Admin({ t, konto, fmt, titelPaa, aendret, jobs, kilder }: { jobs: Job[]; kilder: KildeStatus[]; t: Tekst; konto: Konto; fmt: (d: string) => string; titelPaa: (id: string) => string; aendret: () => void }) {
  const [dage, setDage] = useState(30), [st, setSt] = useState<Statistik | null>(null), [job, setJob] = useState<Raekke[]>([]), [fejl, setFejl] = useState('')
  const [aaben, setAaben] = useState(''), [grund, setGrund] = useState(''), [peg, setPeg] = useState(-1)
  const admin = konto.admin
  const hentJob = useCallback(async () => { const r = await sb!.rpc('jobside_admin_job'); if (r.error) setFejl('Jobbene kunne ikke hentes. Genindlæs siden.'); else setJob(r.data as Raekke[]) }, [])
  useEffect(() => { if (admin) void hentJob() }, [admin, hentJob])
  useEffect(() => { if (admin) void sb!.rpc('jobside_statistik', { p_dage: dage }).then(r => { if (r.error) setFejl('Statistikken kunne ikke hentes. Genindlæs siden.'); else setSt(r.data as Statistik) }) }, [admin, dage])
  const afgoer = async (id: string, v: Partial<EgetJob>) => { const r = await sb!.from('virksomhedsjob').update(v).eq('id', id); setFejl(r.error ? 'Ændringen blev ikke gemt. Er fristen overskredet?' : ''); if (!r.error) { setAaben(''); setGrund('') } await hentJob(); aendret() }

  if (!konto.bruger) return <main className="wrap minside"><h1>Administrator</h1><div className="smal"><KontoForm t={t} start="login" faerdig={() => undefined} /></div></main>
  if (admin === null) return <main className="wrap minside"><p role="status">Tjekker adgang …</p></main>
  if (!admin) return <main className="wrap minside"><h1>Ingen adgang</h1><p className="hvem">{konto.bruger.email} er ikke administrator. <button type="button" className="link" onClick={() => void konto.logUd()}>Log ud</button></p></main>

  const venter = job.filter(r => r.job.status === 'afventer'), resten = job.filter(r => r.job.status !== 'afventer')
  const besoeg = st?.dage.reduce((n, d) => n + d.besoeg, 0) ?? 0, klik = st?.dage.reduce((n, d) => n + d.klik, 0) ?? 0
  const maks = Math.max(1, ...(st?.dage.map(d => d.besoeg) ?? [])), d = st?.dage[peg]
  return (
    <main className="wrap minside admin">
      <h1>Administrator</h1>
      {fejl && <p role="alert" className="fejl">{fejl}</p>}
      <section><h2>Job til godkendelse ({venter.length})</h2>
        {venter.length === 0 && <p>Der er ingen job, der venter.</p>}
        <ul className="agenter">{venter.map(({ job: j, email }) => (
          <li key={j.id}>
            <div><h3>{j.titel}</h3><p>{[j.firma, j.cvr && `CVR ${j.cvr}`, j.by || 'Flere steder', t.brancher[j.branche]].filter(Boolean).join(', ')}</p><p>Oprettet af {email} den {fmt(j.oprettet)}</p></div>
            <button type="button" className="link" aria-expanded={aaben === j.id} onClick={() => { setAaben(aaben === j.id ? '' : j.id); setGrund('') }}>{aaben === j.id ? 'Luk' : 'Læs og tag stilling'}</button>
            {aaben === j.id && <div className="stilling"><OpslagVis o={j} t={t} frist={fmt(j.frist)} />
              <label>Begrundelse, hvis du afviser<input value={grund} maxLength={500} onChange={e => setGrund(e.target.value)} /></label>
              <p className="goer"><button type="button" className="knap" onClick={() => void afgoer(j.id, { status: 'godkendt' })}>Godkend</button><button type="button" className="fejl" disabled={!grund.trim()} onClick={() => void afgoer(j.id, { status: 'afvist', afvist_grund: grund.trim() })}>Afvis</button></p></div>}
          </li>))}</ul>
      </section>
      <section>
        <div className="bar"><h2>Statistik</h2><label className="periode">Periode<select value={dage} onChange={e => { setDage(Number(e.target.value)); setPeg(-1) }}><option value={7}>7 dage</option><option value={30}>30 dage</option><option value={90}>90 dage</option><option value={365}>1 år</option></select></label></div>
        {!st ? <p role="status">Henter statistik …</p> : <>
          <dl className="noegle"><div><dt>Besøg</dt><dd>{tal(besoeg)}</dd></div><div><dt>Sidevisninger</dt><dd>{tal(st.visninger)}</dd></div><div><dt>Klik på job</dt><dd>{tal(klik)}</dd></div><div><dt>Aktive jobagenter</dt><dd>{tal(st.agenter)}</dd></div></dl>
          <h3>Besøg pr. dag</h3>
          <p className="hvem" aria-live="polite">{d ? `${fmt(d.dag)}: ${tal(d.besoeg)} besøg, ${tal(d.klik)} klik på job` : `Højeste dag: ${tal(Math.max(...st.dage.map(x => x.besoeg)))} besøg`}</p>
          <div className="graf" role="img" aria-label={`Besøg pr. dag de seneste ${dage} dage, i alt ${besoeg}`} onMouseLeave={() => setPeg(-1)}>{st.dage.map((x, i) => <span key={x.dag} className={i === peg ? 'peg' : ''} onMouseEnter={() => setPeg(i)} onClick={() => setPeg(i)}><i style={{ height: `${(x.besoeg / maks) * 100}%` }} /></span>)}</div>
          <p className="akse"><span>{fmt(st.dage[0].dag)}</span><span>{fmt(st.dage[st.dage.length - 1].dag)}</span></p>
          <div className="lister">
            <Liste titel="Mest klikkede job" data={st.job.map(x => ({ ...x, navn: titelPaa(x.navn) || 'Job, der er udløbet' }))} tom="Ingen klik endnu." />
            <Liste titel="Hvor de kommer fra" data={st.kilder.map(x => ({ ...x, navn: x.navn || 'Direkte eller ukendt' }))} tom="Ingen besøg endnu." />
            <Liste titel="Sider" data={st.sider.map(x => ({ ...x, navn: SIDER[x.navn] ?? x.navn }))} tom="Ingen visninger endnu." />
            <Liste titel="Enheder" data={st.enheder.map(x => ({ ...x, navn: x.navn === 'mobil' ? 'Mobil' : 'Computer' }))} tom="Ingen besøg endnu." />
          </div></>}
      </section>
      <Drift {...{ jobs, kilder, dage, fmt, aendret }} />
      {resten.length > 0 && <section><h2>Øvrige virksomhedsjob</h2><ul className="agenter">{resten.map(({ job: j, email }) => (
        <li key={j.id}><div><h3>{j.titel}</h3><p>{j.firma}, {email}, frist {fmt(j.frist)}</p></div><span className={`status ${j.status}`}>{t.job.status[j.status]}</span>{j.status === 'godkendt' && <div className="goer"><button type="button" onClick={() => void afgoer(j.id, { status: 'lukket' })}>Tag jobbet af siden</button>{j.fremhaevet_til && j.fremhaevet_til >= iDag() ? <><span>Fremhævet til {fmt(j.fremhaevet_til)}</span><button type="button" onClick={() => void afgoer(j.id, { fremhaevet_til: null })}>Stop fremhævning</button></> : <><button type="button" onClick={() => void afgoer(j.id, { fremhaevet_til: iDag(14) })}>Fremhæv i 14 dage</button><button type="button" onClick={() => void afgoer(j.id, { fremhaevet_til: iDag(30) })}>Fremhæv i 30 dage</button></>}</div>}</li>))}</ul></section>}
    </main>
  )
}
