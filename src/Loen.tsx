import { useState } from 'react'
import { AAR, FAG, KILDE } from './loendata'
import { BRANCHER, TEKST, type Sprog } from './tekst'

export function LoenTjek({ sprog, visJob }: { sprog: Sprog; visJob: (branche: string) => void }) {
  const [id, setId] = useState(''), [tekst, setTekst] = useState('')
  const t = TEKST[sprog], l = t.loen, kr = (n: number) => `${new Intl.NumberFormat(sprog === 'da' ? 'da-DK' : 'en-GB').format(n)} kr.`
  const navn = sprog === 'da' ? 1 : 2, f = FAG.find(x => x[0] === id)
  const din = Number(tekst.replace(/\D/g, '')) || 0, gyldig = din >= 1000 && din <= 500000
  const maks = f ? Math.max(f[7], gyldig ? din : 0) * 1.12 : 1, pct = (n: number) => `${(n / maks) * 100}%`
  const forskel = f ? din - f[7] : 0, andel = f ? Math.round(Math.abs(forskel) / f[7] * 100) : 0
  return (
    <main className="wrap minside loen">
      <h1>{l.titel}</h1>
      <p className="hvem">{l.intro(AAR)}</p>
      <div className="loenform">
        <label>{l.fag}
          <select value={id} onChange={e => setId(e.target.value)}>
            <option value="">{l.vaelg}</option>
            {BRANCHER.filter(b => FAG.some(x => x[3] === b)).map(b => <optgroup key={b} label={t.brancher[b]}>{FAG.filter(x => x[3] === b).map(x => <option key={x[0]} value={x[0]}>{x[navn]}</option>)}</optgroup>)}
          </select>
        </label>
        <label>{l.din}<input inputMode="numeric" autoComplete="off" maxLength={11} value={tekst} onChange={e => setTekst(e.target.value)} placeholder={l.eksempel} /><small>{l.privat}</small></label>
      </div>
      {f && <section aria-live="polite" className="loensvar">
        <h2>{f[navn]}</h2>
        <p className="tal">{kr(f[7])} <span>{l.pr}</span></p>
        {gyldig && <p className="dom">{andel < 1 ? l.lige : forskel > 0 ? l.over(kr(forskel), andel) : l.under(kr(-forskel), andel)}</p>}
        <div className="skala" aria-hidden="true">
          <div className={`soejle ${f[3]}`}><i style={{ width: pct(f[4]) }} /><i style={{ width: pct(f[5]) }} /><i style={{ width: pct(f[6]) }} /></div>
          {gyldig && <div className="dinloen" style={{ left: pct(din) }}><span style={{ transform: `translateX(-${(din / maks) * 100}%)` }}>{l.dig}</span></div>}
        </div>
        <dl className={f[3]}><div><dt><span>{l.grund}</span></dt><dd>{kr(f[4])}</dd></div><div><dt><span>{l.tillaeg}</span></dt><dd>{kr(f[5])}</dd></div><div><dt><span>{l.overtid}</span></dt><dd>{kr(f[6])}</dd></div></dl>
        <button type="button" className="knap" onClick={() => visJob(f[3])}>{l.job(t.brancher[f[3]])}</button>
      </section>}
      <section className="forbehold"><h2>{l.om}</h2><p>{l.omTekst}</p><p><a href={KILDE} target="_blank" rel="noopener noreferrer">{l.kilde(AAR)}</a></p></section>
    </main>
  )
}
