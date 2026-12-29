// Samme regler på hjemmesiden og i jobagenten, så en agent altid finder det, brugeren så på skærmen.
export type Job = {
  id: string; titel: string; under: string; titelKl?: string; underKl?: string; firma: string; by: string; kommune: string; branche: string
  opslaaet: string | null; frist: string | null; bolig: boolean; laerling: boolean; deltid: boolean; midlertidig: boolean
  kilder: { navn: string; url: string }[]; set: string; opslag?: string
}
/** Job, som en virksomhed selv har oprettet på siden. */
export type Opslag = { id: string; titel: string; firma: string; by: string; kommune: string; branche: string; beskrivelse: string; ansoeg: string; frist: string; bolig: boolean; deltid: boolean; midlertidig: boolean; laerling: boolean; godkendt_tid: string; fremhaevet_til?: string | null }
export const egetId = (id: string) => 'e' + id.replace(/-/g, '').slice(0, 15)
export const fraOpslag = (o: Opslag, side: string): Job => ({
  id: egetId(o.id), titel: o.titel, under: '', firma: o.firma, by: o.by, kommune: o.kommune, branche: o.branche, opslaaet: o.godkendt_tid.slice(0, 10), frist: o.frist,
  bolig: o.bolig, laerling: o.laerling, deltid: o.deltid, midlertidig: o.midlertidig, kilder: [{ navn: 'Suliffik Nutaaq', url: `${side}/?opslag=${o.id}` }], set: o.godkendt_tid, opslag: o.id,
})
export type Soegning = { q?: string; branche?: string; by?: string; kommune?: string; bolig?: boolean; deltid?: boolean; midlertidig?: boolean; laerling?: boolean }

export function passer(j: Job, s: Soegning): boolean {
  if (s.branche && j.branche !== s.branche) return false
  if (s.by && j.by !== s.by) return false
  if (s.kommune && j.kommune !== s.kommune) return false
  if ((s.bolig && !j.bolig) || (s.deltid && !j.deltid) || (s.midlertidig && !j.midlertidig) || (s.laerling && !j.laerling)) return false
  if (s.q) {
    const t = [j.titel, j.under, j.titelKl, j.underKl, j.firma, j.by, j.kommune].join(' ').toLowerCase()
    if (!s.q.toLowerCase().split(/\s+/).filter(Boolean).every(o => t.includes(o))) return false
  }
  return true
}
/** Mange opslag hedder bare "Souschef". Så vises den mere præcise overskrift i stedet. */
export function overskrift(j: Job): string {
  return j.under && j.under.length <= 110 && j.under.toLowerCase().includes(j.titel.toLowerCase().slice(0, 6)) ? j.under : j.titel
}
/** Fjerner opslag, som en kilde har bedt om at få taget ned. Ligger jobbet også hos en anden kilde, bliver det stående der. */
export const udenSkjulte = (jobs: Job[], skjulte: Set<string>): Job[] =>
  skjulte.size ? jobs.map(j => ({ ...j, kilder: j.kilder.filter(k => !skjulte.has(k.url)) })).filter(j => j.kilder.length) : jobs
