import { useCallback, useEffect, useState } from 'react'
import { overskrift, type Job } from '../supabase/functions/jobagent/match'
import { sb } from './konto'

export type KildeStatus = { navn: string; antal: number; ok: boolean; fejl?: string }
type Besked = { id: string; emne: string; email: string; besked: string; modtaget: string; klaret: boolean }
type Skjult = { url: string; titel: string }
const EMNE: Record<string, string> = { spoergsmaal: 'Spørgsmål', fjern: 'Fjern eller ret et opslag', annonce: 'Annoncering' }

/** Administratorens drift: beskeder, kilder og opslag, der skal skjules. */
export function Drift({ jobs, kilder, dage, fmt, aendret }: { jobs: Job[]; kilder: KildeStatus[]; dage: number; fmt: (d: string) => string; aendret: () => void }) {
  const [beskeder, setBeskeder] = useState<Besked[]>([]), [klik, setKlik] = useState<Record<string, number>>({}), [skjulte, setSkjulte] = useState<Skjult[]>([]), [q, setQ] = useState(''), [fejl, setFejl] = useState(false)
  const hent = useCallback(async () => {
    const [b, s] = await Promise.all([sb!.from('beskeder').select('*').order('klaret').order('modtaget', { ascending: false }).limit(200), sb!.from('skjulte_job').select('url,titel').order('skjult', { ascending: false })])
    setFejl(!!(b.error || s.error)); if (b.data) setBeskeder(b.data as Besked[]); if (s.data) setSkjulte(s.data)
  }, [])
  useEffect(() => { void hent() }, [hent])
  useEffect(() => { void sb!.rpc('jobside_kildeklik', { p_dage: dage }).then(r => { if (r.data) setKlik(Object.fromEntries((r.data as { navn: string; antal: number }[]).map(x => [x.navn, x.antal]))) }) }, [dage])
  const goer = async (p: PromiseLike<{ error: unknown }>) => { const r = await p; if (r.error) setFejl(true); else { await hent(); aendret() } }
  const s = q.trim().toLowerCase(), fundne = s.length < 3 ? [] : jobs.filter(j => !j.opslag && [overskrift(j), j.firma, ...j.kilder.map(k => k.url)].join(' ').toLowerCase().includes(s)).slice(0, 10)
  const nye = beskeder.filter(b => !b.klaret).length
  return (<>
    {fejl && <p role="alert" className="fejl">Noget gik galt. Genindlæs siden, og prøv igen.</p>}
    <section><h2>Beskeder ({nye} nye)</h2>{beskeder.length === 0 ? <p>Der er ingen beskeder.</p> : <ul className="agenter">{beskeder.map(b => (
      <li key={b.id} className={b.klaret ? 'klaret' : ''}><div><h3>{EMNE[b.emne]}</h3><p>{b.email}, {fmt(b.modtaget)}</p><p className="brod">{b.besked}</p></div>
        <div className="goer"><a href={`mailto:${encodeURIComponent(b.email)}?subject=${encodeURIComponent(`Svar: ${EMNE[b.emne]}`)}`}>Svar på mail</a><button type="button" onClick={() => void goer(sb!.from('beskeder').update({ klaret: !b.klaret }).eq('id', b.id))}>{b.klaret ? 'Markér som ny' : 'Markér som klaret'}</button>{b.klaret && <button type="button" onClick={() => void goer(sb!.from('beskeder').delete().eq('id', b.id))}>Slet</button>}</div></li>))}</ul>}</section>
    <section><h2>Kilder</h2><p className="hvem">Sendt videre er klik til kilden i den valgte periode.</p>
      <table><thead><tr><th>Kilde</th><th>Job nu</th><th>Sendt videre</th><th>Sidste hentning</th></tr></thead><tbody>{kilder.map(k => <tr key={k.navn}><td>{k.navn}</td><td>{k.antal}</td><td>{klik[k.navn] ?? 0}</td><td>{k.ok ? 'Lykkedes' : <span className="fejl">Fejlede: {k.fejl ?? 'ukendt fejl'}</span>}</td></tr>)}</tbody></table></section>
    <section><h2>Skjul et opslag</h2><p className="hvem">Bruges, når en kilde beder om at få et opslag fjernet. Det forsvinder med det samme og kommer ikke tilbage ved næste hentning.</p>
      <input className="soeg" type="search" aria-label="Find opslag" placeholder="Titel, arbejdsgiver eller link" value={q} onChange={e => setQ(e.target.value)} />
      <ul className="agenter">{fundne.flatMap(j => j.kilder.map(k => <li key={k.url}><div><h3>{overskrift(j)}</h3><p>{j.firma}, hos {k.navn}</p></div><button type="button" className="link" onClick={() => void goer(sb!.from('skjulte_job').insert({ url: k.url, titel: overskrift(j).slice(0, 200) }))}>Skjul</button></li>))}</ul>
      {skjulte.length > 0 && <><h3>Skjulte opslag</h3><ul className="agenter">{skjulte.map(x => <li key={x.url}><p><a href={x.url} target="_blank" rel="noopener noreferrer">{x.titel || x.url}</a></p><button type="button" className="link" onClick={() => void goer(sb!.from('skjulte_job').delete().eq('url', x.url))}>Vis igen</button></li>)}</ul></>}
    </section>
  </>)
}
