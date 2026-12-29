import { createClient, type User } from '@supabase/supabase-js'
import { useCallback, useEffect, useState } from 'react'
import type { Soegning } from '../supabase/functions/jobagent/match'
import { SUPABASE_KEY, SUPABASE_URL } from './config'

export const sb = SUPABASE_URL ? createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { flowType: 'pkce' } }) : null
export type Agent = { id: string; navn: string; soegning: Soegning; hyppighed: 'straks' | 'daglig' | 'ugentlig'; aktiv: boolean; sidst_set: string }

export const lager = {
  hent<V>(k: string, d: V): V { try { return (JSON.parse(localStorage.getItem(k) ?? 'null') as V) ?? d } catch { return d } },
  gem(k: string, v: unknown) { try { localStorage.setItem(k, JSON.stringify(v)) } catch { return } },
}

export function useKonto() {
  const [bruger, setBruger] = useState<User | null>(null)
  const [nyKode, setNyKode] = useState(false)
  const [agenter, setAgenter] = useState<Agent[]>([])
  const [gemte, setGemte] = useState<string[]>(() => lager.hent('gemte', []))
  const [admin, setAdmin] = useState<boolean | null>(null)
  const id = bruger?.id

  useEffect(() => { setAdmin(null); if (sb && id) void sb.rpc('er_admin').then(r => setAdmin(r.data === true)) }, [id])

  useEffect(() => {
    if (!sb) return
    const { data } = sb.auth.onAuthStateChange((h, s) => { setBruger(s?.user ?? null); if (h === 'PASSWORD_RECOVERY') setNyKode(true) })
    return () => data.subscription.unsubscribe()
  }, [])

  const hentAgenter = useCallback(async () => {
    const r = await sb!.from('jobagenter').select('id,navn,soegning,hyppighed,aktiv,sidst_set').order('oprettet')
    if (r.data) setAgenter(r.data as Agent[])
  }, [])

  useEffect(() => {
    if (!sb || !id) { setAgenter([]); return }
    void (async () => { // job gemt før login flyttes med over på brugeren
      const lokale = lager.hent<string[]>('gemte', [])
      if (lokale.length) await sb.from('gemte_job').upsert(lokale.map(job_id => ({ job_id })), { onConflict: 'user_id,job_id', ignoreDuplicates: true })
      const r = await sb.from('gemte_job').select('job_id')
      if (r.data) { setGemte(r.data.map(x => x.job_id as string)); lager.gem('gemte', []) }
      await hentAgenter()
    })()
  }, [id, hentAgenter])

  const skiftGemt = async (job: string) => {
    const fandtes = gemte.includes(job), ny = fandtes ? gemte.filter(x => x !== job) : [...gemte, job]
    setGemte(ny)
    if (!sb || !id) return lager.gem('gemte', ny)
    const r = fandtes ? await sb.from('gemte_job').delete().eq('job_id', job) : await sb.from('gemte_job').insert({ job_id: job })
    if (r.error) setGemte(gemte)
  }
  const opretAgent = async (a: Omit<Agent, 'id' | 'aktiv' | 'sidst_set'>, sprog: string) => { const r = await sb!.from('jobagenter').insert({ ...a, sprog }); if (!r.error) await hentAgenter(); return !r.error }
  const retAgent = async (aid: string, v: Partial<Agent>) => { await sb!.from('jobagenter').update(v).eq('id', aid); await hentAgenter() }
  const sletAgent = async (aid: string) => { await sb!.from('jobagenter').delete().eq('id', aid); await hentAgenter() }
  const logUd = async () => { await sb!.auth.signOut(); setGemte([]) }
  const sletBruger = async () => { const r = await sb!.rpc('slet_min_bruger'); if (r.error) return false; await sb!.auth.signOut({ scope: 'local' }); setGemte([]); return true }
  return { bruger, admin, nyKode, setNyKode, agenter, gemte, skiftGemt, opretAgent, retAgent, sletAgent, logUd, sletBruger }
}
export type Konto = ReturnType<typeof useKonto>
