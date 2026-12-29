import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { BYER } from './byer'
import { KontoForm } from './Dialoger'
import { sb, type Konto } from './konto'
import { BRANCHER, type Tekst } from './tekst'
import type { EgetJob, JobFelter, Opslag } from './virksomhed'

const TIL = ['bolig', 'deltid', 'midlertidig', 'laerling'] as const
const dag = (n: number) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10)
const TOM: JobFelter = { titel: '', firma: '', cvr: '', by: '', kommune: '', branche: '', beskrivelse: '', ansoeg: '', frist: '', bolig: false, deltid: false, midlertidig: false, laerling: false }

/** Selve opslaget, som alle kan læse. */
export function OpslagVis({ o, t, frist }: { o: Pick<Opslag, 'firma' | 'by' | 'beskrivelse' | 'ansoeg'>; t: Tekst; frist: string }) {
  const mail = !o.ansoeg.startsWith('https://')
  return (
    <div className="opslag">
      <p className="hvem">{[o.firma, o.by].filter(Boolean).join(', ')}</p><p><strong>{t.frist} {frist}</strong></p>
      <p className="brod">{o.beskrivelse}</p>
      <a className="knap" href={mail ? `mailto:${o.ansoeg}` : o.ansoeg} target={mail ? undefined : '_blank'} rel="noopener noreferrer">{mail ? t.job.soegMail : t.job.soeg}</a>
      {mail && <p className="hvem">{o.ansoeg}</p>}
    </div>
  )
}

export function Opret({ t, konto, fmt, aendret }: { t: Tekst; konto: Konto; fmt: (d: string) => string; aendret: () => void }) {
  const j = t.job, id = konto.bruger?.id
  const [mine, setMine] = useState<EgetJob[]>([]), [f, setF] = useState<JobFelter>(TOM), [ret, setRet] = useState('')
  const [svar, setSvar] = useState<'' | 'venter' | 'ok' | 'fejl'>(''), [slet, setSlet] = useState('')
  const hent = useCallback(async () => { if (sb && id) { const r = await sb.from('virksomhedsjob').select('*').eq('user_id', id).order('oprettet', { ascending: false }); if (r.data) setMine(r.data as EgetJob[]) } }, [id])
  useEffect(() => { void hent() }, [hent])
  const saet = (v: Partial<JobFelter>) => { setF({ ...f, ...v }); if (svar !== 'venter') setSvar('') }

  const send = async (e: FormEvent) => {
    e.preventDefault(); setSvar('venter')
    const a = f.ansoeg.trim(), v = { ...f, titel: f.titel.trim(), firma: f.firma.trim(), cvr: f.cvr.replace(/\s/g, ''), beskrivelse: f.beskrivelse.trim(), ansoeg: a.includes('@') && !a.includes('/') ? a : `https://${a.replace(/^https?:\/\//i, '')}`, kommune: BYER.find(b => b[0] === f.by)?.[3] ?? '' }
    const r = ret ? await sb!.from('virksomhedsjob').update({ ...v, status: 'afventer' }).eq('id', ret) : await sb!.from('virksomhedsjob').insert(v)
    if (r.error) return setSvar('fejl')
    setSvar('ok'); setRet(''); setF({ ...TOM, firma: v.firma, cvr: v.cvr }); await hent(); aendret()
  }
  const begynd = (m: EgetJob) => { const { titel, firma, cvr, by, kommune, branche, beskrivelse, ansoeg, frist, bolig, deltid, midlertidig, laerling } = m; setF({ titel, firma, cvr, by, kommune, branche, beskrivelse, ansoeg, frist, bolig, deltid, midlertidig, laerling }); setRet(m.id); setSvar(''); scrollTo(0, 0) }
  const goer = async (hvad: PromiseLike<unknown>) => { await hvad; setSlet(''); await hent(); aendret() }

  return (
    <main className="wrap minside opret">
      <h1>{ret ? j.retTitel : j.titel}</h1>
      <p className="hvem">{j.intro}</p>
      {!konto.bruger ? <div className="smal"><p>{j.login}</p><KontoForm t={t} start="opret" faerdig={() => undefined} /></div> : <>
        <form className="form jobform" onSubmit={send}>
          <label className="hel">{j.stilling}<input required minLength={3} maxLength={120} value={f.titel} onChange={e => saet({ titel: e.target.value })} /></label>
          <label>{j.firma}<input required minLength={2} maxLength={120} autoComplete="organization" value={f.firma} onChange={e => saet({ firma: e.target.value })} /></label>
          <label>{j.cvr}<input inputMode="numeric" pattern="\s*([0-9]\s*){8}" title={j.cvrKrav} value={f.cvr} onChange={e => saet({ cvr: e.target.value })} /></label>
          <label>{t.by}<select value={f.by} onChange={e => saet({ by: e.target.value })}><option value="">{j.flere}</option>{BYER.map(b => <option key={b[0]}>{b[0]}</option>)}</select></label>
          <label>{j.branche}<select required value={f.branche} onChange={e => saet({ branche: e.target.value })}><option value="">{j.vaelg}</option>{BRANCHER.map(b => <option key={b} value={b}>{t.brancher[b]}</option>)}</select></label>
          <label className="hel">{j.beskrivelse}<textarea required minLength={30} maxLength={6000} rows={9} value={f.beskrivelse} onChange={e => saet({ beskrivelse: e.target.value })} /></label>
          <label>{j.ansoeg}<input required maxLength={290} value={f.ansoeg} onChange={e => saet({ ansoeg: e.target.value })} pattern="\s*([^\s@\/:?&]+@[^\s@\/:?&]+\.[^\s@\/:?&]+|(https?:\/\/)?[^\s@\/]+\.[^\s@]+)\s*" title={j.ansoegKrav} placeholder="job@firma.gl" /></label>
          <label>{t.frist}<input type="date" required min={dag(0)} max={dag(180)} value={f.frist} onChange={e => saet({ frist: e.target.value })} /></label>
          <fieldset className="hel">{TIL.map(k => <label key={k}><input type="checkbox" checked={f[k]} onChange={e => saet({ [k]: e.target.checked })} />{t[k]}</label>)}</fieldset>
          {svar === 'fejl' && <p role="alert" className="fejl hel">{j.fejl}</p>}
          {svar === 'ok' && <p role="status" className="ok hel">{j.sendt}</p>}
          <p className="goer hel"><button className="knap" disabled={svar === 'venter'}>{j.send}</button>{ret && <button type="button" onClick={() => { setRet(''); setF(TOM) }}>{t.fortryd}</button>}</p>
        </form>
        {mine.length > 0 && <section><h2>{j.mine}</h2><ul className="agenter">{mine.map(m => (
          <li key={m.id}>
            <div><h3>{m.titel}</h3><p>{[m.firma, m.by, `${t.frist} ${fmt(m.frist)}`].filter(Boolean).join(', ')}</p>{m.status === 'afvist' && m.afvist_grund && <p className="fejl">{j.grund}: {m.afvist_grund}</p>}</div>
            <span className={`status ${m.status}`}>{j.status[m.status === 'godkendt' && m.frist < dag(0) ? 'udloebet' : m.status]}</span>
            <div className="goer">{slet === m.id ? <><span>{j.sletSikker}</span><button type="button" className="fejl" onClick={() => void goer(sb!.from('virksomhedsjob').delete().eq('id', m.id))}>{t.agent.slet}</button><button type="button" onClick={() => setSlet('')}>{t.fortryd}</button></>
              : <><button type="button" onClick={() => begynd(m)}>{j.ret}</button>{(m.status === 'godkendt' || m.status === 'afventer') && <button type="button" onClick={() => void goer(sb!.from('virksomhedsjob').update({ status: 'lukket' }).eq('id', m.id))}>{j.luk}</button>}<button type="button" onClick={() => setSlet(m.id)}>{t.agent.slet}</button></>}</div>
          </li>))}</ul></section>}
      </>}
    </main>
  )
}
