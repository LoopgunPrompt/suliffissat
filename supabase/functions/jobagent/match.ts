// Samme regler på hjemmesiden og i jobagenten, så en agent altid finder det, brugeren så på skærmen.
export type Job = {
  id: string; titel: string; under: string; titelKl?: string; underKl?: string; firma: string; by: string; kommune: string; branche: string
  opslaaet: string | null; frist: string | null; bolig: boolean; laerling: boolean; deltid: boolean; midlertidig: boolean
  kilder: { navn: string; url: string }[]; set: string
}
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
