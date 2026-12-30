// Sender jobagenternes mails. Kaldes af GitHub Actions efter hver indsamling.
// Kaldet er åbent, men ufarligt: hvert job sendes højst én gang pr. agent, og hyppigheden overholdes altid.
import { createClient } from 'npm:@supabase/supabase-js@2'
import { adminMail, sager } from './admin.ts'
import { fraOpslag, overskrift, passer, udenSkjulte, type Job, type Opslag, type Soegning } from './match.ts'

const DATA = 'https://raw.githubusercontent.com/LoopgunPrompt/suliffissat/main/data/jobs.json'
const env = (n: string) => Deno.env.get(n) ?? ''
const noegle = env('SUPABASE_SERVICE_ROLE_KEY') || (Object.values(JSON.parse(env('SUPABASE_SECRET_KEYS') || '{}'))[0] as string)
const db = createClient(env('SUPABASE_URL'), noegle, { auth: { persistSession: false } })
const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)
const TIMER: Record<string, number> = { straks: 0, daglig: 23, ugentlig: 24 * 7 - 1 }
type Agent = { id: string; user_id: string; navn: string; soegning: Soegning; hyppighed: string; sprog: string; oprettet: string; sidst_sendt: string | null; afmeld: string }

const dato = (d: string, en: boolean) => new Intl.DateTimeFormat(en ? 'en-GB' : 'da-DK', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(d))
function mail(a: Agent, jobs: Job[], side: string, afmeld: string) {
  const en = a.sprog === 'en', n = jobs.length
  const emne = en ? `${n} new job${n > 1 ? 's' : ''}: ${a.navn}` : `${n} ${n > 1 ? 'nye job' : 'nyt job'}: ${a.navn}`
  const linje = (j: Job) => `${j.firma}${j.by ? ', ' + j.by : ''}${j.frist ? `. ${en ? 'Deadline' : 'Frist'} ${dato(j.frist, en)}` : ''}`
  const vis = jobs.slice(0, 25)
  const html = `<div style="font:16px/1.5 sans-serif;color:#14262e;max-width:560px"><h1 style="font-size:22px">${esc(emne)}</h1>${vis.map(j =>
    `<p style="margin:0 0 16px"><a href="${esc(j.kilder[0].url)}" style="color:#195a94;font-weight:bold">${esc(overskrift(j))}</a><br>${esc(linje(j))}</p>`).join('')}${n > 25 ? `<p>${en ? `And ${n - 25} more.` : `Og ${n - 25} mere.`}</p>` : ''}
    <p><a href="${side}/#min-side" style="color:#195a94">${en ? 'Edit your job alert' : 'Ret din jobagent'}</a></p><p style="font-size:13px;color:#4c626d"><a href="${afmeld}" style="color:#4c626d">${en ? 'Stop this job alert' : 'Stop denne jobagent'}</a></p></div>`
  const text = [emne, '', ...vis.map(j => `${overskrift(j)}\n${linje(j)}\n${j.kilder[0].url}\n`), `${en ? 'Stop this job alert' : 'Stop denne jobagent'}: ${afmeld}`].join('\n')
  return { emne, html, text }
}

type Kilder = Parameters<typeof sager>[2]
async function skrivTilAdmin(kilder: Kilder, side: string) {
  const [job, beskeder, gamle] = await Promise.all([
    db.from('virksomhedsjob').select('id,titel,firma').eq('status', 'afventer').gte('frist', new Date().toISOString().slice(0, 10)).limit(200),
    db.from('beskeder').select('id,emne').eq('klaret', false).limit(200), db.from('adminmails').select('noegle').limit(1000)])
  const fejl = job.error ?? beskeder.error ?? gamle.error; if (fejl) throw new Error(fejl.message)
  const alle = sager(job.data!, beskeder.data!, kilder), noegler = new Set(alle.map(x => x.noegle))
  const loest = gamle.data!.map(x => x.noegle as string).filter(n => !noegler.has(n))
  if (loest.length) await db.from('adminmails').delete().in('noegle', loest)
  if (!alle.length) return 0
  // Reservér først, som ved jobagenterne, så to samtidige kørsler ikke sender det samme.
  const r = await db.from('adminmails').upsert(alle.map(({ noegle }) => ({ noegle })), { onConflict: 'noegle', ignoreDuplicates: true }).select('noegle')
  if (r.error) throw new Error(r.error.message)
  const ids = new Set(r.data.map(x => x.noegle)), nye = alle.filter(x => ids.has(x.noegle)); if (!nye.length) return 0
  const m = adminMail(nye, side)
  const svar = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { authorization: `Bearer ${env('RESEND_API_KEY')}`, 'content-type': 'application/json' }, body: JSON.stringify({ from: env('MAIL_FRA'), to: env('ADMIN_MAIL') || 'info@suliffiit.gl', subject: m.emne, html: m.html, text: m.text }) }).catch(() => null)
  if (!svar?.ok) { await db.from('adminmails').delete().in('noegle', [...ids]); throw new Error('Resend afviste mailen til administratoren') } // prøves igen næste gang
  return nye.length
}

Deno.serve(async req => {
  const url = new URL(req.url), fnUrl = `${env('SUPABASE_URL')}/functions/v1/jobagent`, side = env('SITE_URL').replace(/\/$/, '')
  const token = url.searchParams.get('afmeld')
  if (token) { // GET sender videre til en bekræftelse på siden, så mailscannere ikke kan afmelde nogen. POST er selve afmeldingen.
    if (req.method !== 'POST') return Response.redirect(`${side}/?afmeld=${encodeURIComponent(token)}`, 302)
    if (/^[0-9a-f-]{36}$/i.test(token)) await db.from('jobagenter').update({ aktiv: false }).eq('afmeld', token)
    return new Response('ok')
  }
  if (req.method !== 'POST') return new Response('POST', { status: 405 })
  if (!env('RESEND_API_KEY') || !env('MAIL_FRA') || !side) return Response.json({ fejl: 'RESEND_API_KEY, MAIL_FRA eller SITE_URL mangler' }, { status: 503 })

  const { data: skjulte } = await db.from('skjulte_job').select('url')
  const data = await (await fetch(DATA)).json() as { jobs: Job[]; kilder: Kilder }
  let admin: number | string = 0
  try { admin = await skrivTilAdmin(data.kilder, side) } catch (e) { admin = String(e) } // må ikke stoppe jobagenterne
  const jobs = udenSkjulte(data.jobs, new Set((skjulte ?? []).map(x => x.url as string)))
  const { data: egne } = await db.from('virksomhedsjob').select('*').eq('status', 'godkendt').gte('frist', new Date().toISOString().slice(0, 10)).limit(1000)
  jobs.push(...((egne ?? []) as Opslag[]).map(o => fraOpslag(o, side)))
  const { data: agenter, error } = await db.from('jobagenter').select('*').eq('aktiv', true).limit(1000)
  if (error) return Response.json({ fejl: error.message }, { status: 500 })
  let sendt = 0, fejl = 0
  for (const a of agenter as Agent[]) {
    if (a.sidst_sendt && Date.now() - Date.parse(a.sidst_sendt) < TIMER[a.hyppighed] * 36e5) continue
    const kandidater = jobs.filter(j => j.set > a.oprettet && passer(j, a.soegning)); if (!kandidater.length) continue
    // Reservér først. Kun rækker, der ikke fandtes i forvejen, kommer retur, så to samtidige kørsler aldrig sender det samme.
    const { data: nye, error: e1 } = await db.from('jobagent_sendt').upsert(kandidater.map(j => ({ agent_id: a.id, job_id: j.id })), { onConflict: 'agent_id,job_id', ignoreDuplicates: true }).select('job_id')
    if (e1 || !nye?.length) { if (e1) fejl++; continue }
    const ids = new Set(nye.map(x => x.job_id)), send = kandidater.filter(j => ids.has(j.id))
    const { data: u } = await db.auth.admin.getUserById(a.user_id)
    const afmeld = `${fnUrl}?afmeld=${a.afmeld}`, m = mail(a, send, side, afmeld)
    const r = u?.user?.email && await fetch('https://api.resend.com/emails', {
      method: 'POST', headers: { authorization: `Bearer ${env('RESEND_API_KEY')}`, 'content-type': 'application/json' },
      body: JSON.stringify({ from: env('MAIL_FRA'), to: u.user.email, subject: m.emne, html: m.html, text: m.text, headers: { 'List-Unsubscribe': `<${afmeld}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } }),
    })
    if (r && r.ok) { sendt++; await db.from('jobagenter').update({ sidst_sendt: new Date().toISOString() }).eq('id', a.id) }
    else { fejl++; await db.from('jobagent_sendt').delete().eq('agent_id', a.id).in('job_id', [...ids]) } // prøves igen næste gang
    await new Promise(x => setTimeout(x, 600)) // Resends grænse for kald pr. sekund
  }
  return Response.json({ agenter: agenter.length, sendt, fejl, admin })
})
