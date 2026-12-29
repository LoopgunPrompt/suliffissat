import { useMemo, useState } from 'react'
import { BYER } from './byer'
import { KORT, LAND, PUNKT } from './omrids'
import type { Tekst } from './tekst'

const FAA = 8
export function Kort({ findes, antal, by, vaelg, t }: { findes: Set<string>; antal: Record<string, number>; by?: string; vaelg: (b: string) => void; t: Tekst }) {
  const [peg, setPeg] = useState(''), [alle, setAlle] = useState(false)
  const byer = useMemo(() => BYER.map(b => b[0]).filter(b => findes.has(b) && PUNKT[b]).map(navn => ({ navn, x: PUNKT[navn][0], y: PUNKT[navn][1], n: antal[navn] ?? 0 })).sort((a, b) => b.n - a.n || a.navn.localeCompare(b.navn, 'da')), [findes, antal])
  const r = (n: number) => (n ? 2.6 + Math.sqrt(n) * 0.85 : 2)
  const frem = peg || by
  // De største byer får navn på kortet. Den by, man peger på eller har valgt, får altid sit, og naboer viger.
  const navne = useMemo(() => {
    const ud: typeof byer = []
    for (const b of [...byer.filter(x => x.navn === frem), ...byer.filter(x => x.navn !== frem && x.n > 0)]) if (ud.every(u => (u.x > 180) !== (b.x > 180) || Math.abs(u.y - b.y) >= 17)) ud.push(b)
    return ud
  }, [byer, frem])
  const top = byer.slice(0, FAA), valgt = byer.find(b => b.navn === by), liste = alle ? byer : valgt && !top.includes(valgt) ? [...top, valgt] : top
  const stoerst = byer[0]?.n || 1
  return (
    <nav className="kort" aria-label={t.kort}>
      <svg viewBox={`0 0 ${KORT.b} ${KORT.h}`} aria-hidden="true">
        <path d={LAND} className="land" />
        {byer.map(b => (
          <g key={b.navn} className={`by${by === b.navn ? ' valgt' : ''}${peg === b.navn ? ' peg' : ''}${b.n ? '' : ' nul'}`} onClick={() => (b.n || by === b.navn) && vaelg(by === b.navn ? '' : b.navn)} onMouseEnter={() => setPeg(b.navn)} onMouseLeave={() => setPeg('')}>
            <circle cx={b.x} cy={b.y} r={Math.max(7, r(b.n))} className="felt" /><circle cx={b.x} cy={b.y} r={r(b.n)} className="lys" />
          </g>))}
        {navne.map(b => { const inde = b.x > 270, ude = b.x > 180 && !inde; const x = ude ? b.x + r(b.n) + 6 : inde ? b.x - r(b.n) - 6 : Math.min(...byer.filter(u => u.x < 180 && Math.abs(u.y - b.y) < 13).map(u => u.x - r(u.n))) - 6; return <text key={b.navn} x={x} y={b.y + 4.5} textAnchor={ude ? 'start' : 'end'} className={`${inde ? 'paaland' : ''}${b.navn === frem ? ' frem' : ''}`}>{b.navn}</text> })}
      </svg>
      <ul>{liste.map(b => (
        <li key={b.navn}><button type="button" aria-pressed={by === b.navn} disabled={!b.n && by !== b.navn} onClick={() => vaelg(by === b.navn ? '' : b.navn)} onMouseEnter={() => setPeg(b.navn)} onMouseLeave={() => setPeg('')} onFocus={() => setPeg(b.navn)} onBlur={() => setPeg('')}>
          <span>{b.navn}</span><b>{b.n}</b><i style={{ width: `${(b.n / stoerst) * 100}%` }} />
        </button></li>))}</ul>
      {byer.length > FAA && <button type="button" className="link" aria-expanded={alle} onClick={() => setAlle(!alle)}>{alle ? t.faerreByer : t.alleByer(byer.length)}</button>}
    </nav>
  )
}
