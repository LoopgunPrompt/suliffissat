import { useCallback, useEffect, useState } from 'react'
import { egetId, fraOpslag, type Opslag } from '../supabase/functions/jobagent/match'
import { sb } from './konto'

export type EgetJob = Opslag & { user_id: string; cvr: string; status: 'afventer' | 'godkendt' | 'afvist' | 'lukket'; afvist_grund: string; oprettet: string }
export type JobFelter = Pick<EgetJob, 'titel' | 'firma' | 'cvr' | 'by' | 'kommune' | 'branche' | 'beskrivelse' | 'ansoeg' | 'frist' | 'bolig' | 'deltid' | 'midlertidig' | 'laerling'>
const OFFENTLIG = 'id,titel,firma,by,kommune,branche,beskrivelse,ansoeg,frist,bolig,deltid,midlertidig,laerling,godkendt_tid'

/** Godkendte job fra virksomheder. Svarer databasen ikke, vises resten af listen stadig. */
export function useOpslag() {
  const [opslag, setOpslag] = useState<Opslag[]>([])
  const hent = useCallback(async () => {
    if (!sb) return
    const r = await sb.from('virksomhedsjob').select(OFFENTLIG).eq('status', 'godkendt').order('godkendt_tid', { ascending: false }).limit(1000)
    if (r.data) setOpslag(r.data as unknown as Opslag[])
  }, [])
  useEffect(() => { void hent() }, [hent])
  return { opslag, hent }
}
export { egetId, fraOpslag, type Opslag }

export type Statistik = { dage: { dag: string; besoeg: number; klik: number }[]; visninger: number; agenter: number } & Record<'job' | 'kilder' | 'sider' | 'enheder', { navn: string; antal: number }[]>

// Besøgstal: ingen cookies, intet id og ingen søgeord. Bolts forhåndsvisning og egen computer tæller ikke med.
const taelles = () => !/localhost|127\.0\.0\.1|webcontainer|local-credentialless/.test(location.hostname) && !navigator.webdriver
let talt = false
export function log(type: 'visning' | 'klik', side: string, job = '') {
  if (!sb || !taelles() || side === 'admin') return
  const skriv = (t: string, kilde = '') => void sb!.rpc('jobside_log_skriv', { p_type: t, p_side: side, p_job: job, p_kilde: kilde, p_enhed: matchMedia('(max-width: 700px)').matches ? 'mobil' : 'computer' }).then(() => undefined)
  if (!talt) {
    talt = true
    let fra = ''
    try { const h = new URL(document.referrer).hostname.replace(/^www\./, ''); if (h !== location.hostname.replace(/^www\./, '')) fra = h } catch { fra = '' }
    skriv('besoeg', fra)
  }
  skriv(type)
}
