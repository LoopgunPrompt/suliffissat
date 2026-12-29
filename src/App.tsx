import { useCallback, useEffect, useMemo, useState } from 'react'
import { overskrift, passer, type Job, type Soegning } from '../supabase/functions/jobagent/match'
import { BYER, KOMMUNER } from './byer'
import { DATA_URL, NAVN, SUPABASE_URL } from './config'
import { AgentForm, Dialog, KontoForm } from './Dialoger'
import { lager, useKonto, type Konto } from './konto'
import { BRANCHER, TEKST, type Branche, type Sprog, type Tekst } from './tekst'

type Data = { hentet: string; kilder: { navn: string; antal: number; ok: boolean }[]; jobs: Job[] }
const TIL = ['bolig', 'deltid', 'midlertidig', 'laerling'] as const
const ANTAL = 30

const idagNuuk = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Nuuk', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
const dageTil = (d: string, fra: string) => Math.round((Date.parse(d) - Date.parse(fra)) / 864e5)
const fmt = (d: string, s: Sprog, o: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) => new Intl.DateTimeFormat(s === 'da' ? 'da-DK' : 'en-GB', o).format(new Date(d))

// Søgningen ligger i adressen, så den kan deles, gemmes som bogmærke og klares med tilbage-knappen.
const fraUrl = (): Soegning => {
  const p = new URLSearchParams(location.search), s: Soegning = {}
  for (const k of ['q', 'branche', 'by', 'kommune'] as const) { const v = p.get(k); if (v) s[k] = v }
  for (const k of TIL) if (p.has(k)) s[k] = true
  return s
}
const tilUrl = (s: Soegning) => {
  const p = new URLSearchParams(); for (const [k, v] of Object.entries(s)) if (v) p.set(k, v === true ? '1' : String(v))
  return location.pathname + (p.size ? `?${p}` : '')
}
export const beskriv = (s: Soegning, t: Tekst) =>
  [s.q && `"${s.q}"`, s.branche && t.brancher[s.branche], s.by || (s.kommune && KOMMUNER[s.kommune]), ...TIL.map(k => s[k] && t[k])].filter(Boolean).join(', ') || t.agent.alle

function Hus({ b, lys }: { b: string; lys: boolean }) {
  return (
    <svg viewBox="0 0 100 104" aria-hidden="true" className={`hus ${b}`}>
      <rect x="66" y="8" width="9" height="24" fill="#14262E" /><path d="M10 46 50 10l40 36v58H10z" fill="currentColor" />
      <path d="M4 50 50 8l46 42" fill="none" stroke="#14262E" strokeWidth="7" />
      <g fill={lys ? '#FFD36B' : '#F4F8FA'} stroke="#fff" strokeWidth="3"><rect x="41" y="33" width="18" height="16" /><rect x="20" y="62" width="19" height="20" /></g>
      <path d="M29.5 62v20M20 72h19" stroke="#fff" strokeWidth="2" /><rect x="56" y="62" width="20" height="42" fill="#fff" /><rect x="59" y="65" width="14" height="39" fill="#14262E" />
    </svg>
  )
}

function Kyst({ findes, antal, by, vaelg, t }: { findes: Set<string>; antal: Record<string, number>; by?: string; vaelg: (b: string) => void; t: Tekst }) {
  const { vest, oest, h } = useMemo(() => {
    const med = BYER.filter(b => findes.has(b[0])), v = med.filter(b => b[2] < -42)
    const top = Math.max(...v.map(b => b[1])), bund = Math.min(...v.map(b => b[1])), H = v.length * 27
    let sidst = -99
    const punkter = v.map(([navn, lat, lon], i) => { // halvt breddegrad, halvt rækkefølge, så byerne i syd ikke klumper sammen
      const y = 14 + (0.4 * ((top - lat) / (top - bund || 1)) + 0.6 * (i / Math.max(1, v.length - 1))) * (H - 28), x = 12 + ((lon + 69.3) / 24.1) * 108
      sidst = Math.max(y, sidst + 25); return { navn, x, y, ly: sidst }
    })
    return { vest: punkter, oest: med.filter(b => b[2] >= -42), h: sidst + 14 }
  }, [findes])
  const Knap = ({ navn, top }: { navn: string; top?: number }) => (
    <button type="button" style={top === undefined ? undefined : { top: top - 12 }} aria-pressed={by === navn} disabled={!antal[navn] && by !== navn} onClick={() => vaelg(by === navn ? '' : navn)}><span>{navn}</span><b>{antal[navn] ?? 0}</b></button>
  )
  return (
    <nav className="kyst" aria-label={t.kort}>
      <div style={{ height: h, position: 'relative' }}>
        <svg viewBox={`0 0 300 ${h}`} width="300" height={h} aria-hidden="true">
          <polyline points={vest.map(d => `${d.x},${d.y}`).join(' ')} fill="none" stroke="#9DB4C0" strokeWidth="2" strokeLinejoin="round" />
          {vest.map(d => <g key={d.navn} className={by === d.navn ? 'on' : ''}><path d={`M${d.x} ${d.y}L128 ${d.ly}H138`} fill="none" stroke="#C9D6DC" /><circle cx={d.x} cy={d.y} r={Math.min(12, 3 + Math.sqrt(antal[d.navn] ?? 0))} /></g>)}
        </svg>
        {vest.map(d => <Knap key={d.navn} navn={d.navn} top={d.ly} />)}
      </div>
      {oest.length > 0 && <div className="oest"><h3>{t.oestkyst}</h3>{oest.map(b => <Knap key={b[0]} navn={b[0]} />)}</div>}
    </nav>
  )
}

function Raekke({ j, t, sprog, idag, konto }: { j: Job; t: Tekst; sprog: Sprog; idag: string; konto: Konto }) {
  const titel = overskrift(j), kl = [j.underKl, j.titelKl].find(x => x && x !== titel), gemt = konto.gemte.includes(j.id)
  const n = j.frist ? dageTil(j.frist, idag) : 99, k = j.kilder[0], ny = dageTil(idag, (j.opslaaet ?? j.set).slice(0, 10)) <= 1
  const maerker = [j.bolig && t.bolig, j.deltid && t.deltid, j.midlertidig && t.midlertidig, j.laerling && t.laerling].filter(Boolean)
  return (
    <li>
      <i className={`gavl ${j.branche}`} title={t.brancher[j.branche]} />
      <div className="hvad">
        <h3><a href={k.url} target="_blank" rel="noopener noreferrer">{titel}</a>{ny && <em>{t.ny}</em>}</h3>
        {kl && <p lang="kl" className="kl">{kl}</p>}
        <p>{[j.firma, j.by || (j.kommune && KOMMUNER[j.kommune] !== j.firma && KOMMUNER[j.kommune])].filter(Boolean).join(', ')}</p>
        {maerker.length > 0 && <p className="maerker">{maerker.join(', ')}</p>}
      </div>
      <div className="naar"><span>{j.frist ? `${t.frist} ${fmt(j.frist, sprog)}` : t.loebende}</span>{n <= 7 && <strong>{n === 0 ? t.idag : n === 1 ? t.imorgen : t.dage(n)}</strong>}</div>
      <div className="goer">
        <a href={k.url} target="_blank" rel="noopener noreferrer" aria-label={`${t.se} ${k.navn}: ${titel}`}>{t.se} {k.navn}</a>
        <button type="button" aria-pressed={gemt} aria-label={`${t.gem}: ${titel}`} onClick={() => void konto.skiftGemt(j.id)}>{gemt ? t.gemt : t.gem}</button>
        {j.kilder.length > 1 && <span>{t.ogsaa} {j.kilder.slice(1).map((x, i) => <span key={x.navn}>{i > 0 && ', '}<a href={x.url} target="_blank" rel="noopener noreferrer">{x.navn}</a></span>)}</span>}
      </div>
    </li>
  )
}

function MinSide({ t, sprog, jobs, idag, konto, vis, skiftKode }: { t: Tekst; sprog: Sprog; jobs: Job[]; idag: string; konto: Konto; vis: (s: Soegning) => void; skiftKode: () => void }) {
  const [slet, setSlet] = useState(false), [fejl, setFejl] = useState(false)
  const gemte = jobs.filter(j => konto.gemte.includes(j.id)), vaek = konto.gemte.length - gemte.length
  return (
    <main className="wrap minside">
      <h1>{t.minside}</h1>
      {konto.bruger ? <p className="hvem">{konto.bruger.email} <button type="button" className="link" onClick={skiftKode}>{t.skiftKode}</button> <button type="button" className="link" onClick={() => void konto.logUd()}>{t.logud}</button></p> : <div className="smal"><KontoForm t={t} start="login" faerdig={() => undefined} /></div>}
      {konto.bruger && <section><h2>{t.agent.mine}</h2>
        {konto.agenter.length === 0 ? <p>{t.agent.ingen}</p> : <ul className="agenter">{konto.agenter.map(a => (
          <li key={a.id}>
            <div><h3>{a.navn}</h3><p>{a.aktiv ? t.agent.job(jobs.filter(j => passer(j, a.soegning)).length) : t.agent.paaPause}</p></div>
            <select aria-label={t.agent.hvor} value={a.hyppighed} onChange={e => void konto.retAgent(a.id, { hyppighed: e.target.value as 'daglig' })}>{(['straks', 'daglig', 'ugentlig'] as const).map(h => <option key={h} value={h}>{t.agent[h]}</option>)}</select>
            <div className="goer"><button type="button" onClick={() => vis(a.soegning)}>{t.agent.vis}</button><button type="button" onClick={() => void konto.retAgent(a.id, { aktiv: !a.aktiv })}>{a.aktiv ? t.agent.pause : t.agent.start}</button><button type="button" onClick={() => void konto.sletAgent(a.id)}>{t.agent.slet}</button></div>
          </li>))}</ul>}
      </section>}
      <section><h2>{t.gemte}</h2>
        {gemte.length === 0 && <p>{t.ingenGemte}</p>}
        <ul className="jobs">{gemte.map(j => <Raekke key={j.id} {...{ j, t, sprog, idag, konto }} />)}</ul>
        {vaek > 0 && jobs.length > 0 && <p className="hvem">{t.udloebet(vaek)}</p>}
      </section>
      {konto.bruger && <section>{slet
        ? <><p>{t.sletSikker}</p>{fejl && <p role="alert" className="fejl">{t.konto.fejl}</p>}<p className="goer"><button type="button" className="fejl" onClick={async () => setFejl(!(await konto.sletBruger()))}>{t.sletJa}</button><button type="button" onClick={() => setSlet(false)}>{t.fortryd}</button></p></>
        : <button type="button" className="link" onClick={() => setSlet(true)}>{t.sletBruger}</button>}</section>}
    </main>
  )
}

export default function App() {
  const [sprog, setSprog] = useState<Sprog>(() => (lager.hent<string>('sprog', 'da') === 'en' ? 'en' : 'da'))
  const [data, setData] = useState<Data | null>(null), [fejl, setFejl] = useState(false)
  const [s, setS] = useState<Soegning>(fraUrl), [sorter, setSorter] = useState<'nyest' | 'snart'>('nyest'), [max, setMax] = useState(ANTAL)
  const [minside, setMinside] = useState(location.hash === '#min-side')
  const [dialog, setDialog] = useState<'' | 'login' | 'agent' | 'kode'>('')
  const [afmeld, setAfmeld] = useState(() => new URLSearchParams(location.search).get('afmeld')), [afmeldt, setAfmeldt] = useState(false)
  const konto = useKonto(), t = TEKST[sprog], idag = idagNuuk()

  const hent = useCallback(async () => {
    setFejl(false)
    try { const r = await fetch(DATA_URL); if (!r.ok) throw new Error(String(r.status)); setData(await r.json() as Data) } catch { setFejl(true) }
  }, [])
  useEffect(() => { void hent(); const i = setInterval(() => void hent(), 30 * 6e4); return () => clearInterval(i) }, [hent])
  useEffect(() => { lager.gem('sprog', sprog); document.documentElement.lang = sprog; document.title = `${NAVN} – ${TEKST[sprog].h1}` }, [sprog])
  useEffect(() => { const f = () => { setMinside(location.hash === '#min-side'); setS(fraUrl()) }; addEventListener('popstate', f); return () => removeEventListener('popstate', f) }, [])
  // Var brugeren i gang med en jobagent, da login blev nødvendigt, fortsætter den bagefter, også når mailen åbnes senere.
  useEffect(() => {
    if (!konto.bruger) return
    const v = lager.hent<Soegning | null>('ventende', null)
    if (v) { lager.gem('ventende', null); setS(v); setMinside(false); history.replaceState(null, '', tilUrl(v)); setDialog('agent') }
  }, [konto.bruger])
  useEffect(() => { if (konto.nyKode) { setDialog('kode'); konto.setNyKode(false) } }, [konto])

  const ret = (v: Soegning, skub = true) => {
    const ny = { ...s, ...v }; setS(ny); setMax(ANTAL)
    if (skub) history.pushState(null, '', tilUrl(ny)); else history.replaceState(null, '', tilUrl(ny))
  }
  const gaaTil = (min: boolean, sg: Soegning = s) => { setMinside(min); setS(sg); setMax(ANTAL); history.pushState(null, '', tilUrl(sg) + (min ? '#min-side' : '')); scrollTo(0, 0) }

  const jobs = useMemo(() => data?.jobs.filter(j => !j.frist || j.frist >= idag) ?? [], [data, idag])
  const findes = useMemo(() => new Set(jobs.map(j => j.by)), [jobs])
  const { liste, prBranche, prBy, prKommune } = useMemo(() => {
    const tael = (l: Job[], k: 'branche' | 'by' | 'kommune') => l.reduce<Record<string, number>>((o, j) => { o[j[k]] = (o[j[k]] ?? 0) + 1; return o }, {})
    const udenSted = jobs.filter(j => passer(j, { ...s, by: '', kommune: '' }))
    const l = jobs.filter(j => passer(j, s))
    if (sorter === 'snart') l.sort((a, b) => (a.frist ?? '9').localeCompare(b.frist ?? '9'))
    return { liste: l, prBranche: tael(jobs.filter(j => passer(j, { ...s, branche: '' })), 'branche'), prBy: tael(udenSted, 'by'), prKommune: tael(udenSted, 'kommune') }
  }, [jobs, s, sorter])
  const valgt = Object.values(s).some(Boolean)
  const agentKnap = () => { if (konto.bruger) setDialog('agent'); else { lager.gem('ventende', s); setDialog('login') } }

  return (
    <>
      <header className={minside ? 'lav' : ''}>
        <div className="wrap top">
          <button type="button" className="logo" onClick={() => gaaTil(false, {})}>{NAVN}</button>
          <div className="menu">
            <button type="button" onClick={() => (minside ? gaaTil(false) : gaaTil(true))}>{minside ? t.tilbage : konto.bruger ? t.minside : SUPABASE_URL ? t.login : t.gemte}</button>
            <button type="button" lang={sprog === 'da' ? 'en' : 'da'} onClick={() => setSprog(sprog === 'da' ? 'en' : 'da')}>{sprog === 'da' ? 'English' : 'Dansk'}</button>
          </div>
        </div>
        {!minside && <>
          <div className="wrap hero"><h1>{t.h1}</h1><input type="search" value={s.q ?? ''} onChange={e => ret({ q: e.target.value }, false)} placeholder={t.soeg} aria-label={t.soeg} /></div>
          <div className="wrap bygd" role="group" aria-label={t.vaelgBranche}>
            {BRANCHER.map((b: Branche) => (
              <button key={b} type="button" aria-pressed={s.branche === b} className={s.branche && s.branche !== b ? 'svag' : ''} onClick={() => ret({ branche: s.branche === b ? '' : b })}>
                <Hus b={b} lys={s.branche === b} /><span className="skilt">{t.brancher[b]}<b>{data ? prBranche[b] ?? 0 : ''}</b></span>
              </button>
            ))}
          </div>
        </>}
      </header>

      {minside ? <MinSide {...{ t, sprog, jobs, idag, konto }} vis={sg => gaaTil(false, sg)} skiftKode={() => setDialog('kode')} /> : (
        <main className="wrap liste">
          <aside>{jobs.length > 0 && <Kyst findes={findes} antal={prBy} by={s.by} vaelg={by => ret({ by, kommune: '' })} t={t} />}</aside>
          <section>
            {fejl && !data && <p role="alert" className="tom">{t.fejl} <button type="button" className="link" onClick={() => void hent()}>{t.igen}</button></p>}
            {!fejl && !data && <p role="status" className="tom">{t.henter}</p>}
            {data && <>
              <div className="bar">
                <h2 aria-live="polite">{t.antal(liste.length)}</h2>
                {valgt && <button type="button" className="link" onClick={() => gaaTil(false, {})}>{t.nulstil}</button>}
                <button type="button" className="knap" onClick={agentKnap}>{t.opretAgent}</button>
              </div>
              <div className="filtre">
                <label className="sted">{t.by}
                  <select value={s.by ? `b${s.by}` : s.kommune ? `k${s.kommune}` : ''} onChange={e => { const v = e.target.value; ret({ by: v[0] === 'b' ? v.slice(1) : '', kommune: v[0] === 'k' ? v.slice(1) : '' }) }}>
                    <option value="">{t.alt}</option>
                    {Object.entries(KOMMUNER).map(([k, n]) => <optgroup key={k} label={n}><option value={`k${k}`}>{t.hele} {k} ({prKommune[k] ?? 0})</option>{BYER.filter(b => b[3] === k && findes.has(b[0])).map(b => <option key={b[0]} value={`b${b[0]}`}>{b[0]} ({prBy[b[0]] ?? 0})</option>)}</optgroup>)}
                  </select>
                </label>
                {TIL.map(k => <label key={k}><input type="checkbox" checked={!!s[k]} onChange={e => ret({ [k]: e.target.checked })} />{t[k]}</label>)}
                <label className="sort">{t.sorter}<select value={sorter} onChange={e => setSorter(e.target.value as 'nyest')}><option value="nyest">{t.nyest}</option><option value="snart">{t.snart}</option></select></label>
              </div>
              {liste.length === 0 && <p className="tom">{t.ingen}</p>}
              <ul className="jobs">{liste.slice(0, max).map(j => <Raekke key={j.id} {...{ j, t, sprog, idag, konto }} />)}</ul>
              {liste.length > max && <button type="button" className="knap flere" onClick={() => setMax(max + ANTAL)}>{t.flere(Math.min(ANTAL, liste.length - max))}</button>}
            </>}
          </section>
        </main>
      )}

      <footer><div className="wrap">
        <div><h2>{t.om}</h2><p>{t.omTekst}</p>{data && <p>{t.opdateret(fmt(data.hentet, sprog, { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'America/Nuuk' }))}</p>}</div>
        {data && <div><h2>{t.kilder}</h2><p>{data.kilder.map((k, i) => <span key={k.navn}>{i > 0 && ', '}{k.navn} ({k.antal}{!k.ok && `, ${t.kildeFejl}`})</span>)}</p></div>}
      </div></footer>

      {dialog === 'login' && !konto.bruger && <Dialog titel={t.opretAgent} luk={() => { setDialog(''); if (!konto.bruger) lager.gem('ventende', null) }} lukTekst={t.agent.luk}><KontoForm t={t} start="opret" faerdig={() => undefined} /></Dialog>}
      {dialog === 'agent' && konto.bruger && <Dialog titel={t.agent.titel} luk={() => setDialog('')} lukTekst={t.agent.luk}><AgentForm t={t} sprog={sprog} soegning={Object.fromEntries(Object.entries(s).filter(([, v]) => v))} navn={beskriv(s, t)} konto={konto} /></Dialog>}
      {dialog === 'kode' && konto.bruger && <Dialog titel={t.skiftKode} luk={() => setDialog('')} lukTekst={t.agent.luk}><KontoForm t={t} start="nykode" faerdig={() => undefined} /></Dialog>}
      {afmeld && <Dialog titel={t.opretAgent} luk={() => { setAfmeld(null); history.replaceState(null, '', location.pathname) }} lukTekst={t.agent.luk}>{afmeldt ? <p role="status" className="ok">{t.agent.afmeldt}</p> : <div className="form"><p>{t.agent.afmeld}</p><button type="button" className="knap" onClick={async () => { const r = await fetch(`${SUPABASE_URL}/functions/v1/jobagent?afmeld=${encodeURIComponent(afmeld)}`, { method: 'POST', mode: 'no-cors' }).catch(() => null); setAfmeldt(!!r) }}>{t.agent.afmeldKnap}</button></div>}</Dialog>}
    </>
  )
}
