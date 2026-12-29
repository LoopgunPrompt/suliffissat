import { useEffect, useState } from 'react'
import { NYHEDER_URL } from './config'
import type { Tekst } from './tekst'

export type Nyhed = { titel: string; url: string; dato: string; kilde: string }

const DIREKTE = [['Grønlands Erhverv (GE)', 'https://sulisitsisut.gl/nyheder/'], ['SIK', 'https://sik.gl/']]

/** Kan nyhederne ikke hentes, vises boksen bare ikke. */
export function useNyheder() {
  const [nyheder, setNyheder] = useState<Nyhed[]>([])
  useEffect(() => { void fetch(NYHEDER_URL).then(r => (r.ok ? r.json() : { nyheder: [] })).then((d: { nyheder?: Nyhed[] }) => setNyheder((d.nyheder ?? []).filter(n => n.url.startsWith('https://')))).catch(() => undefined) }, [])
  return nyheder
}

const Liste = ({ nyheder, fmt }: { nyheder: Nyhed[]; fmt: (d: string) => string }) => (
  <ul className="nyheder">{nyheder.map(n => <li key={n.url}><a lang="da" href={n.url} target="_blank" rel="noopener noreferrer">{n.titel}</a><p>{n.kilde}, {fmt(n.dato)}</p></li>)}</ul>
)

export const NyhedsBoks = ({ nyheder, t, fmt, alle }: { nyheder: Nyhed[]; t: Tekst; fmt: (d: string) => string; alle: () => void }) => nyheder.length === 0 ? null : (
  <section className="nyhedsboks"><h2>{t.nyheder.titel}</h2><Liste nyheder={nyheder.slice(0, 3)} fmt={fmt} /><button type="button" className="link" onClick={alle}>{t.nyheder.alle}</button></section>
)

export function NyhedsSide({ nyheder, t, fmt }: { nyheder: Nyhed[]; t: Tekst; fmt: (d: string) => string }) {
  const [kilde, setKilde] = useState(''), kilder = [...new Set(nyheder.map(n => n.kilde))].sort()
  return (
    <main className="wrap minside"><h1>{t.nyheder.titel}</h1><p className="hvem">{t.nyheder.intro}</p>
      {nyheder.length === 0 ? <p>{t.nyheder.ingen}</p> : <>
        <label className="periode">{t.nyheder.kilde}<select value={kilde} onChange={e => setKilde(e.target.value)}><option value="">{t.nyheder.alleKilder}</option>{kilder.map(k => <option key={k}>{k}</option>)}</select></label>
        <Liste nyheder={nyheder.filter(n => !kilde || n.kilde === kilde)} fmt={fmt} />
      </>}
      <section><h2>{t.nyheder.direkte}</h2><ul className="nyheder">{DIREKTE.map(([navn, url]) => <li key={url}><a lang="da" href={url} target="_blank" rel="noopener noreferrer">{navn}</a></li>)}</ul></section>
    </main>
  )
}
