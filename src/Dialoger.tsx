import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import type { Soegning } from '../supabase/functions/jobagent/match'
import { sb, type Agent, type Konto } from './konto'
import type { Sprog, Tekst } from './tekst'

export function Dialog({ titel, luk, lukTekst, children }: { titel: string; luk: () => void; lukTekst: string; children: ReactNode }) {
  const r = useRef<HTMLDialogElement>(null)
  useEffect(() => { const d = r.current!; if (!d.open) d.showModal() }, [])
  return (
    <dialog ref={r} onClose={luk} aria-label={titel} onClick={e => e.target === r.current && luk()}>
      <div className="dialog"><div className="bar"><h2>{titel}</h2><button type="button" className="link" onClick={luk}>{lukTekst}</button></div>{children}</div>
    </dialog>
  )
}

type Visning = 'login' | 'opret' | 'glemt' | 'nykode'
export function KontoForm({ t, start, faerdig }: { t: Tekst; start: Visning; faerdig: () => void }) {
  const [v, setV] = useState<Visning>(start)
  const [email, setEmail] = useState(''), [kode, setKode] = useState('')
  const [svar, setSvar] = useState<{ ok: boolean; tekst: string } | null>(null), [venter, setVenter] = useState(false)
  const k = t.konto
  if (!sb) return <p>{k.mangler}</p>
  const skift = (n: Visning) => { setV(n); setSvar(null) }
  const send = async (e: FormEvent) => {
    e.preventDefault(); setVenter(true); setSvar(null)
    const til = location.origin + location.pathname
    const { error } = v === 'login' ? await sb!.auth.signInWithPassword({ email, password: kode })
      : v === 'opret' ? await sb!.auth.signUp({ email, password: kode, options: { emailRedirectTo: til } })
      : v === 'glemt' ? await sb!.auth.resetPasswordForEmail(email, { redirectTo: til })
      : await sb!.auth.updateUser({ password: kode })
    setVenter(false)
    if (error) return setSvar({ ok: false, tekst: error.code === 'invalid_credentials' ? k.forkert : error.code === 'email_not_confirmed' ? k.ubekraeftet : error.status === 429 ? k.mange : error.code === 'weak_password' ? k.kodeKrav : k.fejl })
    if (v === 'login') return faerdig()
    setSvar({ ok: true, tekst: v === 'nykode' ? k.kodeGemt : k.tjek })
  }
  if (svar?.ok) return <p role="status" className="ok">{svar.tekst}</p>
  return (
    <form onSubmit={send} className="form">
      {v === 'opret' && <p>{k.hvorfor}</p>}
      {v !== 'nykode' && <label>{k.email}<input type="email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} /></label>}
      {v !== 'glemt' && <label>{v === 'nykode' ? k.nyKode : k.kode}<input type="password" required minLength={v === 'login' ? undefined : 8} autoComplete={v === 'login' ? 'current-password' : 'new-password'} value={kode} onChange={e => setKode(e.target.value)} />{v !== 'login' && <small>{k.kodeKrav}</small>}</label>}
      {svar && <p role="alert" className="fejl">{svar.tekst}</p>}
      <button className="knap" disabled={venter}>{{ login: k.login, opret: k.opret, glemt: k.send, nykode: k.gemKode }[v]}</button>
      {v === 'login' && <><button type="button" className="link" onClick={() => skift('glemt')}>{k.glemt}</button><p>{k.ingen} <button type="button" className="link" onClick={() => skift('opret')}>{k.opret}</button></p></>}
      {(v === 'opret' || v === 'glemt') && <p>{k.har} <button type="button" className="link" onClick={() => skift('login')}>{k.login}</button></p>}
      {v === 'opret' && <small>{k.data}</small>}
    </form>
  )
}

export function AgentForm({ t, sprog, soegning, navn, konto }: { t: Tekst; sprog: Sprog; soegning: Soegning; navn: string; konto: Konto }) {
  const [n, setN] = useState(navn), [h, setH] = useState<Agent['hyppighed']>('daglig'), [s, setS] = useState<'' | 'venter' | 'ok' | 'fejl'>('')
  if (s === 'ok') return <p role="status" className="ok">{t.agent.oprettet}</p>
  return (
    <form className="form" onSubmit={async e => { e.preventDefault(); setS('venter'); setS((await konto.opretAgent({ navn: n.trim() || navn, soegning, hyppighed: h }, sprog)) ? 'ok' : 'fejl') }}>
      <p>{t.agent.for}: <strong>{navn}</strong></p>
      <label>{t.agent.navn}<input value={n} maxLength={120} required onChange={e => setN(e.target.value)} /></label>
      <fieldset><legend>{t.agent.hvor}</legend>{(['straks', 'daglig', 'ugentlig'] as const).map(x => <label key={x}><input type="radio" name="h" checked={h === x} onChange={() => setH(x)} />{t.agent[x]}</label>)}</fieldset>
      {s === 'fejl' && <p role="alert" className="fejl">{t.konto.fejl}</p>}
      <button className="knap" disabled={s === 'venter'}>{t.agent.opret}</button>
    </form>
  )
}
