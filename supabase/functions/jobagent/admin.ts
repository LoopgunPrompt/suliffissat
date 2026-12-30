// Én samlet mail til administratoren, når der er noget nyt at tage stilling til. Ingen netværk her, så reglerne kan testes.
export type Sag = { noegle: string; slags: 'job' | 'besked' | 'kilde'; tekst: string }
type Kilde = { navn: string; ok: boolean; fejl?: string; fejlSiden?: string }
const EMNE: Record<string, string> = { spoergsmaal: 'Spørgsmål', fjern: 'Fjern eller ret et opslag', annonce: 'Annoncering' }
export const TIMER_FOER_KILDEFEJL = 6 // korte udfald retter sig selv og skal ikke give mail

export function sager(job: { id: string; titel: string; firma: string }[], beskeder: { id: string; emne: string }[], kilder: Kilde[], nu = Date.now()): Sag[] {
  return [
    ...job.map(j => ({ noegle: `job:${j.id}`, slags: 'job' as const, tekst: `${j.titel}, ${j.firma}` })),
    ...beskeder.map(b => ({ noegle: `besked:${b.id}`, slags: 'besked' as const, tekst: EMNE[b.emne] ?? 'Besked' })), // selve beskeden og afsenderen står kun på administratorsiden
    ...kilder.filter(k => !k.ok && k.fejlSiden && nu - Date.parse(k.fejlSiden) >= TIMER_FOER_KILDEFEJL * 36e5).map(k => ({ noegle: `kilde:${k.navn}`, slags: 'kilde' as const, tekst: `${k.navn}: ${k.fejl ?? 'svarer ikke'}` })),
  ]
}

const OVERSKRIFT = { job: 'Job, der venter på din godkendelse', besked: 'Nye beskeder', kilde: 'Kilder, der ikke kan hentes' }
const e = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)
export function adminMail(nye: Sag[], side: string) {
  const antal = (s: Sag['slags']) => nye.filter(x => x.slags === s).length, [j, b, k] = [antal('job'), antal('besked'), antal('kilde')]
  const emne = 'Suliffiit: ' + [j && `${j} job til godkendelse`, b && (b === 1 ? '1 ny besked' : `${b} nye beskeder`), k && (k === 1 ? '1 kilde fejler' : `${k} kilder fejler`)].filter(Boolean).join(', ')
  const grupper = (['job', 'besked', 'kilde'] as const).filter(s => antal(s)).map(s => ({ titel: OVERSKRIFT[s], linjer: nye.filter(x => x.slags === s).map(x => x.tekst) }))
  const link = `${side}/#admin`
  return {
    emne,
    html: `<div style="font:16px/1.5 sans-serif;color:#14262e;max-width:560px">${grupper.map(g => `<h2 style="font-size:18px;margin:20px 0 6px">${g.titel}</h2><ul style="margin:0;padding-left:20px">${g.linjer.map(l => `<li>${e(l)}</li>`).join('')}</ul>`).join('')}<p style="margin-top:24px"><a href="${e(link)}" style="color:#195a94;font-weight:bold">Åbn administratorsiden</a></p></div>`,
    text: grupper.map(g => `${g.titel}\n${g.linjer.map(l => `- ${l}`).join('\n')}`).join('\n\n') + `\n\nÅbn administratorsiden: ${link}`,
  }
}
