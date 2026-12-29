import { useCallback, useEffect, useMemo, useState } from 'react'
import { overskrift, passer, udenSkjulte, type Job, type Soegning } from '../supabase/functions/jobagent/match'
import { BYER, KOMMUNER } from './byer'
import { ANSVARLIG, DATA_URL, NAVN, SUPABASE_URL } from './config'
import { Admin } from './Admin'
import { AgentForm, Dialog, KontoForm } from './Dialoger'
import { Fjord } from './Fjord'
import { Ikon } from './Ikon'
import { Kort } from './Kort'
import { lager, useKonto, type Agent, type Konto } from './konto'
import { LoenTjek } from './Loen'
import { Opret, OpslagVis } from './Opret'
import { BRANCHER, TEKST, type Branche, type Sprog, type Tekst } from './tekst'
import { NyhedsBoks, NyhedsSide, useNyheder } from './Nyheder'
import { Kontakt, Privatliv } from './Sider'
import { fraOpslag, log, useOpslag } from './virksomhed'

const SIDER = ['min-side', 'loen', 'opret', 'admin', 'kontakt', 'privatliv', 'nyheder'] as const
type Side = '' | (typeof SIDER)[number]
const side = (): Side => SIDER.find(x => location.hash === `#${x}`) ?? ''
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

function Raekke({ j, t, sprog, idag, konto, aabn, annonce }: { annonce?: boolean; j: Job; t: Tekst; sprog: Sprog; idag: string; konto: Konto; aabn: (id: string) => void }) {
  const klik = (e: { preventDefault: () => void }) => { log('klik', '', j.id, j.kilder[0].navn); if (j.opslag) { e.preventDefault(); aabn(j.opslag) } }
  const titel = overskrift(j), kl = [j.underKl, j.titelKl].find(x => x && x !== titel), gemt = konto.gemte.includes(j.id)
  const n = j.frist ? dageTil(j.frist, idag) : 99, k = j.kilder[0], ny = dageTil(idag, (j.opslaaet ?? j.set).slice(0, 10)) <= 1
  const maerker = [j.bolig && t.bolig, j.deltid && t.deltid, j.midlertidig && t.midlertidig, j.laerling && t.laerling].filter(Boolean)
  return (
    <li className={annonce ? 'fremh' : undefined}>
      <Ikon b={j.branche} titel={t.brancher[j.branche]} />
      <div className="hvad">
        <h3><a onClick={klik} href={k.url} target="_blank" rel="noopener noreferrer">{titel}</a>{annonce ? <em className="annonce">{t.fremhaevet}</em> : ny && <em>{t.ny}</em>}</h3>
        {kl && <p lang="kl" className="kl">{kl}</p>}
        <p>{[j.firma, j.by || (j.kommune && KOMMUNER[j.kommune] !== j.firma && KOMMUNER[j.kommune])].filter(Boolean).join(', ')}</p>
        {maerker.length > 0 && <p className="maerker">{maerker.join(', ')}</p>}
      </div>
      <div className="naar"><span>{j.frist ? `${t.frist} ${fmt(j.frist, sprog)}` : t.loebende}</span>{n <= 7 && <strong>{n === 0 ? t.idag : n === 1 ? t.imorgen : t.dage(n)}</strong>}</div>
      <div className="goer">
        <a onClick={klik} href={k.url} target="_blank" rel="noopener noreferrer" aria-label={`${j.opslag ? t.job.laes : `${t.se} ${k.navn}`}: ${titel}`}>{j.opslag ? t.job.laes : `${t.se} ${k.navn}`}</a>
        <button type="button" aria-pressed={gemt} aria-label={`${t.gem}: ${titel}`} onClick={() => void konto.skiftGemt(j.id)}>{gemt ? t.gemt : t.gem}</button>
        {j.kilder.length > 1 && <span>{t.ogsaa} {j.kilder.slice(1).map((x, i) => <span key={x.navn}>{i > 0 && ', '}<a onClick={() => log('klik', '', j.id, x.navn)} href={x.url} target="_blank" rel="noopener noreferrer">{x.navn}</a></span>)}</span>}
      </div>
    </li>
  )
}

/** Nye job, som agenten har fundet, siden brugeren sidst kiggede. */
const nyeFor = (a: Agent, jobs: Job[]) => jobs.filter(j => Date.parse(j.set) > Date.parse(a.sidst_set) && passer(j, a.soegning))

function MinSide({ t, sprog, jobs, idag, konto, vis, skiftKode, aabn }: { t: Tekst; sprog: Sprog; jobs: Job[]; idag: string; konto: Konto; vis: (s: Soegning) => void; skiftKode: () => void; aabn: (id: string) => void }) {
  const [slet, setSlet] = useState(false), [fejl, setFejl] = useState(false)
  const gemte = jobs.filter(j => konto.gemte.includes(j.id)), vaek = konto.gemte.length - gemte.length
  return (
    <main className="wrap minside">
      <h1>{t.minside}</h1>
      {konto.bruger ? <p className="hvem">{konto.bruger.email} <button type="button" className="link" onClick={skiftKode}>{t.skiftKode}</button> <button type="button" className="link" onClick={() => void konto.logUd()}>{t.logud}</button></p> : <div className="smal"><KontoForm t={t} start="login" faerdig={() => undefined} /></div>}
      {konto.bruger && <section><h2>{t.agent.mine}</h2>
        {konto.agenter.length === 0 ? <p>{t.agent.ingen}</p> : <ul className="agenter">{konto.agenter.map(a => (
          <li key={a.id}>
            <div><h3>{a.navn}{a.aktiv && nyeFor(a, jobs).length > 0 && <em>{t.nyeSiden(nyeFor(a, jobs).length)}</em>}</h3><p>{a.aktiv ? t.agent.job(jobs.filter(j => passer(j, a.soegning)).length) : t.agent.paaPause}</p></div>
            <select aria-label={t.agent.hvor} value={a.hyppighed} onChange={e => void konto.retAgent(a.id, { hyppighed: e.target.value as 'daglig' })}>{(['straks', 'daglig', 'ugentlig'] as const).map(h => <option key={h} value={h}>{t.agent[h]}</option>)}</select>
            <div className="goer"><button type="button" onClick={() => { void konto.retAgent(a.id, { sidst_set: new Date().toISOString() }); vis(a.soegning) }}>{t.agent.vis}</button><button type="button" onClick={() => void konto.retAgent(a.id, { aktiv: !a.aktiv })}>{a.aktiv ? t.agent.pause : t.agent.start}</button><button type="button" onClick={() => void konto.sletAgent(a.id)}>{t.agent.slet}</button></div>
          </li>))}</ul>}
      </section>}
      <section><h2>{t.gemte}</h2>
        {gemte.length === 0 && <p>{t.ingenGemte}</p>}
        <ul className="jobs">{gemte.map(j => <Raekke key={j.id} {...{ j, t, sprog, idag, konto, aabn }} />)}</ul>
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
  const [paa, setPaa] = useState<Side>(side), minside = paa === 'min-side'
  const [dialog, setDialog] = useState<'' | 'login' | 'agent' | 'kode'>('')
  const [afmeld, setAfmeld] = useState(() => new URLSearchParams(location.search).get('afmeld')), [afmeldt, setAfmeldt] = useState(false)
  const nyheder = useNyheder(), konto = useKonto(), t = TEKST[sprog], idag = idagNuuk(), { opslag, skjulte, hent: hentOpslag } = useOpslag()
  const [opslagId, setOpslagId] = useState(() => new URLSearchParams(location.search).get('opslag') ?? ''), vist = opslag.find(o => o.id === opslagId)
  useEffect(() => log('visning', paa), [paa])
  // Den, der opretter en bruger for at slå et job op, kommer tilbage til formularen, når mailen er bekræftet.
  useEffect(() => { if (paa === 'opret') lager.gem('videre', konto.bruger ? null : 'opret') }, [paa, konto.bruger])

  const hent = useCallback(async () => {
    setFejl(false)
    try { const r = await fetch(DATA_URL); if (!r.ok) throw new Error(String(r.status)); setData(await r.json() as Data) } catch { setFejl(true) }
  }, [])
  useEffect(() => { void hent(); const i = setInterval(() => void hent(), 30 * 6e4); return () => clearInterval(i) }, [hent])
  useEffect(() => { lager.gem('sprog', sprog); document.documentElement.lang = sprog; document.title = `${NAVN} – ${paa === 'loen' ? TEKST[sprog].loen.titel : paa === 'opret' ? TEKST[sprog].job.titel : paa === 'admin' ? 'Administrator' : paa === 'kontakt' ? TEKST[sprog].kontakt.titel : paa === 'privatliv' ? TEKST[sprog].privatliv : paa === 'nyheder' ? TEKST[sprog].nyheder.titel : TEKST[sprog].h1}` }, [sprog, paa])
  useEffect(() => { const f = () => { setPaa(side()); setS(fraUrl()) }; addEventListener('popstate', f); return () => removeEventListener('popstate', f) }, [])
  // Var brugeren i gang med en jobagent, da login blev nødvendigt, fortsætter den bagefter, også når mailen åbnes senere.
  useEffect(() => {
    if (!konto.bruger) return
    if (lager.hent<string | null>('videre', null) === 'opret') { lager.gem('videre', null); setPaa('opret'); history.replaceState(null, '', `${location.pathname}#opret`); return }
    const v = lager.hent<Soegning | null>('ventende', null)
    if (v) { lager.gem('ventende', null); setS(v); setPaa(''); history.replaceState(null, '', tilUrl(v)); setDialog('agent') }
  }, [konto.bruger])
  useEffect(() => { if (konto.nyKode) { setDialog('kode'); konto.setNyKode(false) } }, [konto])

  const ret = (v: Soegning, skub = true) => {
    const ny = { ...s, ...v }; setS(ny); setMax(ANTAL)
    if (skub) history.pushState(null, '', tilUrl(ny)); else history.replaceState(null, '', tilUrl(ny))
  }
  const gaaTil = (til: Side, sg: Soegning = s) => { setPaa(til); setS(sg); setMax(ANTAL); history.pushState(null, '', tilUrl(sg) + (til && `#${til}`)); scrollTo(0, 0) }

  const jobs = useMemo(() => [...opslag.map(o => fraOpslag(o, '')), ...udenSkjulte(data?.jobs ?? [], skjulte)].filter(j => !j.frist || j.frist >= idag), [data, opslag, skjulte, idag])
  const fremh = useMemo(() => new Set(opslag.filter(o => o.fremhaevet_til && o.fremhaevet_til >= idag).map(o => o.id)), [opslag, idag])
  const nye = useMemo(() => new Set(konto.agenter.filter(a => a.aktiv).flatMap(a => nyeFor(a, jobs).map(j => j.id))).size, [konto.agenter, jobs])
  const findes = useMemo(() => new Set(jobs.map(j => j.by)), [jobs])
  const { liste, prBranche, prBy, prKommune } = useMemo(() => {
    const tael = (l: Job[], k: 'branche' | 'by' | 'kommune') => l.reduce<Record<string, number>>((o, j) => { o[j[k]] = (o[j[k]] ?? 0) + 1; return o }, {})
    const udenSted = jobs.filter(j => passer(j, { ...s, by: '', kommune: '' }))
    const l = jobs.filter(j => passer(j, s))
    if (sorter === 'snart') l.sort((a, b) => (a.frist ?? '9').localeCompare(b.frist ?? '9'))
    l.sort((a, b) => Number(fremh.has(b.opslag ?? '')) - Number(fremh.has(a.opslag ?? ''))) // fremhævede først, ellers samme rækkefølge
    return { liste: l, prBranche: tael(jobs.filter(j => passer(j, { ...s, branche: '' })), 'branche'), prBy: tael(udenSted, 'by'), prKommune: tael(udenSted, 'kommune') }
  }, [jobs, s, sorter, fremh])
  const valgt = Object.values(s).some(Boolean)
  const agentKnap = () => { if (konto.bruger) setDialog('agent'); else { lager.gem('ventende', s); setDialog('login') } }

  return (
    <>
      <header className={paa ? 'lav' : ''}>
        {!paa && <Fjord />}
        <div className="wrap top">
          <button type="button" className="logo" onClick={() => gaaTil('', {})}>{NAVN}</button>
          <div className="menu">
            {konto.admin && <button type="button" aria-current={paa === 'admin' ? 'page' : undefined} onClick={() => gaaTil('admin')}>Administrator</button>}
            <button type="button" aria-current={paa === 'opret' ? 'page' : undefined} onClick={() => gaaTil('opret')}>{t.job.titel}</button>
            <button type="button" aria-current={paa === 'loen' ? 'page' : undefined} onClick={() => gaaTil('loen')}>{t.loen.titel}</button>
            <button type="button" aria-current={paa === 'nyheder' ? 'page' : undefined} onClick={() => gaaTil('nyheder')}>{t.nyheder.kort}</button>
            <button type="button" onClick={() => (minside ? gaaTil('') : gaaTil('min-side'))}>{minside ? t.tilbage : konto.bruger ? t.minside + (nye ? ` (${nye})` : '') : SUPABASE_URL ? t.login : t.gemte}</button>
            <button type="button" lang={sprog === 'da' ? 'en' : 'da'} onClick={() => setSprog(sprog === 'da' ? 'en' : 'da')}>{sprog === 'da' ? 'English' : 'Dansk'}</button>
          </div>
        </div>
        {!paa && <>
          <div className="wrap hero"><h1>{t.h1}</h1><input type="search" value={s.q ?? ''} onChange={e => ret({ q: e.target.value }, false)} placeholder={t.soeg} aria-label={t.soeg} /></div>
          <div className="wrap bygd" role="group" aria-label={t.vaelgBranche}>
            {BRANCHER.map((b: Branche) => (
              <button key={b} type="button" aria-pressed={s.branche === b} className={s.branche && s.branche !== b ? 'svag' : ''} onClick={() => ret({ branche: s.branche === b ? '' : b })}>
                <Ikon b={b} /><span className="skilt">{t.brancher[b]}<b>{data ? prBranche[b] ?? 0 : ''}</b></span>
              </button>
            ))}
          </div>
        </>}
      </header>

      {paa === 'opret' ? <Opret {...{ t, konto }} fmt={d => fmt(d, sprog)} aendret={() => void hentOpslag()} /> : paa === 'admin' ? <Admin {...{ t, konto, jobs }} kilder={data?.kilder ?? []} fmt={d => fmt(d, 'da')} titelPaa={id => { const j = jobs.find(x => x.id === id); return j ? overskrift(j) : '' }} aendret={() => void hentOpslag()} />
        : paa === 'kontakt' ? <Kontakt t={t} /> : paa === 'nyheder' ? <NyhedsSide {...{ nyheder, t }} fmt={d => fmt(d, sprog)} /> : paa === 'privatliv' ? <Privatliv sprog={sprog} t={t} /> : paa === 'loen' ? <LoenTjek sprog={sprog} visJob={branche => gaaTil('', { branche })} /> : minside ? <MinSide {...{ t, sprog, jobs, idag, konto }} aabn={setOpslagId} vis={sg => gaaTil('', sg)} skiftKode={() => setDialog('kode')} /> : (
        <main className="wrap liste">
          <aside>{jobs.length > 0 && <Kort findes={findes} antal={prBy} by={s.by} vaelg={by => ret({ by, kommune: '' })} t={t} />}<NyhedsBoks {...{ nyheder, t }} fmt={d => fmt(d, sprog)} alle={() => gaaTil('nyheder')} /></aside>
          <section>
            {fejl && !data && <p role="alert" className="tom">{t.fejl} <button type="button" className="link" onClick={() => void hent()}>{t.igen}</button></p>}
            {!fejl && !data && <p role="status" className="tom">{t.henter}</p>}
            {data && <>
              <div className="bar">
                <h2 aria-live="polite">{t.antal(liste.length)}</h2>
                {valgt && <button type="button" className="link" onClick={() => gaaTil('', {})}>{t.nulstil}</button>}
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
              <ul className="jobs">{liste.slice(0, max).map(j => <Raekke key={j.id} {...{ j, t, sprog, idag, konto, aabn: setOpslagId, annonce: fremh.has(j.opslag ?? '') }} />)}</ul>
              {liste.length > max && <button type="button" className="knap flere" onClick={() => setMax(max + ANTAL)}>{t.flere(Math.min(ANTAL, liste.length - max))}</button>}
            </>}
          </section>
        </main>
      )}

      <footer><div className="wrap">
        <div><h2>{t.om}</h2><p>{t.omTekst}</p>{data && <p>{t.opdateret(fmt(data.hentet, sprog, { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'America/Nuuk' }))}</p>}<p>{ANSVARLIG}</p><p className="goer"><button type="button" onClick={() => gaaTil('kontakt')}>{t.kontakt.titel}</button><button type="button" onClick={() => gaaTil('privatliv')}>{t.privatliv}</button></p></div>
        {data && <div><h2>{t.kilder}</h2><p>{opslag.length > 0 && `${t.job.egne} (${opslag.length}), `}{data.kilder.map((k, i) => <span key={k.navn}>{i > 0 && ', '}{k.navn} ({k.antal}{!k.ok && `, ${t.kildeFejl}`})</span>)}</p></div>}
      </div></footer>

      {vist && <Dialog titel={vist.titel} luk={() => { setOpslagId(''); if (new URLSearchParams(location.search).has('opslag')) history.replaceState(null, '', tilUrl(s)) }} lukTekst={t.agent.luk}><OpslagVis o={vist} t={t} frist={fmt(vist.frist, sprog)} /></Dialog>}
      {dialog === 'login' && !konto.bruger && <Dialog titel={t.opretAgent} luk={() => { setDialog(''); if (!konto.bruger) lager.gem('ventende', null) }} lukTekst={t.agent.luk}><KontoForm t={t} start="opret" faerdig={() => undefined} /></Dialog>}
      {dialog === 'agent' && konto.bruger && <Dialog titel={t.agent.titel} luk={() => setDialog('')} lukTekst={t.agent.luk}><AgentForm t={t} sprog={sprog} soegning={Object.fromEntries(Object.entries(s).filter(([, v]) => v))} navn={beskriv(s, t)} konto={konto} /></Dialog>}
      {dialog === 'kode' && konto.bruger && <Dialog titel={t.skiftKode} luk={() => setDialog('')} lukTekst={t.agent.luk}><KontoForm t={t} start="nykode" faerdig={() => undefined} /></Dialog>}
      {afmeld && <Dialog titel={t.opretAgent} luk={() => { setAfmeld(null); history.replaceState(null, '', location.pathname) }} lukTekst={t.agent.luk}>{afmeldt ? <p role="status" className="ok">{t.agent.afmeldt}</p> : <div className="form"><p>{t.agent.afmeld}</p><button type="button" className="knap" onClick={async () => { const r = await fetch(`${SUPABASE_URL}/functions/v1/jobagent?afmeld=${encodeURIComponent(afmeld)}`, { method: 'POST', mode: 'no-cors' }).catch(() => null); setAfmeldt(!!r) }}>{t.agent.afmeldKnap}</button></div>}</Dialog>}
    </>
  )
}
