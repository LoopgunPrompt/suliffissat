import { useState, type FormEvent } from 'react'
import { ANSVARLIG, NAVN } from './config'
import { sb } from './konto'
import type { Sprog, Tekst } from './tekst'

/** Kontaktformular. Beskeden gemmes i databasen og læses på administratorsiden. */
export function Kontakt({ t }: { t: Tekst }) {
  const k = t.kontakt
  const [emne, setEmne] = useState('spoergsmaal'), [email, setEmail] = useState(''), [besked, setBesked] = useState(''), [s, setS] = useState<'' | 'venter' | 'ok' | 'fejl'>('')
  const send = async (e: FormEvent) => { e.preventDefault(); setS('venter'); const r = await sb!.rpc('send_besked', { p_emne: emne, p_email: email.trim(), p_besked: besked.trim() }); setS(r.error ? 'fejl' : 'ok') }
  return (
    <main className="wrap minside"><h1>{k.titel}</h1><p className="hvem">{k.intro}</p>
      {s === 'ok' ? <p role="status" className="ok">{k.sendt}</p> : <form className="form bred" onSubmit={send}>
        <label>{k.emne}<select value={emne} onChange={e => setEmne(e.target.value)}>{(['spoergsmaal', 'fjern', 'annonce'] as const).map(x => <option key={x} value={x}>{k.emner[x]}</option>)}</select></label>
        <label>{t.konto.email}<input type="email" required maxLength={200} autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} /></label>
        <label>{k.besked}<textarea required minLength={5} maxLength={3000} rows={7} value={besked} onChange={e => setBesked(e.target.value)} />{emne === 'fjern' && <small>{k.fjernHjaelp}</small>}</label>
        {s === 'fejl' && <p role="alert" className="fejl">{t.konto.fejl}</p>}
        <button className="knap" disabled={s === 'venter'}>{k.send}</button>
      </form>}
    </main>
  )
}

const POLITIK = {
  da: [
    ['Hvem er ansvarlig?', `${ANSVARLIG}, står bag ${NAVN} og er ansvarlig for dine oplysninger. Skriv til os på siden Kontakt.`],
    ['Når du bare kigger', 'Vi bruger ingen cookies til statistik. Vi tæller besøg, sider og klik på job, om du bruger mobil eller computer, og hvilken hjemmeside du kom fra. Vi gemmer ikke din IP-adresse eller andet, der peger på dig. Tallene slettes efter 13 måneder.'],
    ['Når du gemmer job uden at logge ind', 'De gemte job og dit sprogvalg ligger kun i din egen browser.'],
    ['Når du opretter en bruger', 'Vi gemmer din e-mail, en omregnet udgave af din adgangskode, som ingen kan læse, dine jobagenter og dine gemte job. Vi bruger dem kun til at give dig de funktioner, du selv har slået til.'],
    ['Når du opretter et job som virksomhed', 'Vi gemmer det, du skriver i opslaget, og hvilken bruger der oprettede det. Godkendte opslag kan læses af alle, også den e-mail eller det link, man søger på.'],
    ['Når du skriver til os', 'Vi gemmer din e-mail og besked, til vi har svaret og sagen er slut.'],
    ['Tjek din løn', 'Den løn, du skriver, bliver på din enhed. Den bliver ikke sendt til os.'],
    ['Hvem hjælper os?', 'Supabase opbevarer databasen på servere i USA. Resend sender mails fra jobagenten. GitHub opbevarer listen over job, som ikke indeholder oplysninger om brugere.'],
    ['Dine rettigheder', 'På Min side kan du slette din bruger. Så slettes dine jobagenter, gemte job og egne opslag med det samme. Vil du se eller rette dine oplysninger, eller vil du klage, så skriv til os på siden Kontakt. Du kan også klage til Datatilsynet.'],
    ['Jobopslagene', `${NAVN} viser titel, arbejdsgiver, sted og frist fra offentlige opslag og linker til kilden. Vi gemmer ikke annonceteksten eller navne på kontaktpersoner. Vil du have et opslag fjernet, så skriv til os på siden Kontakt.`],
  ],
  en: [
    ['Who is responsible?', `${ANSVARLIG}, runs ${NAVN} and is responsible for your data. Write to us on the Contact page.`],
    ['When you just look around', 'We use no cookies for statistics. We count visits, pages and clicks on jobs, whether you use a phone or a computer, and which website you came from. We do not store your IP address or anything else that points to you. The figures are deleted after 13 months.'],
    ['When you save jobs without logging in', 'The saved jobs and your choice of language stay in your own browser.'],
    ['When you create an account', 'We store your email, a scrambled version of your password that nobody can read, your job alerts and your saved jobs. We only use them for the features you have turned on.'],
    ['When you post a job as a company', 'We store what you write in the ad and which account posted it. Approved ads can be read by everyone, including the email or link for applications.'],
    ['When you write to us', 'We keep your email and message until we have answered and the matter is closed.'],
    ['Check your pay', 'The pay you enter stays on your device. It is not sent to us.'],
    ['Who helps us?', 'Supabase stores the database on servers in the USA. Resend sends the job alert emails. GitHub stores the list of jobs, which contains nothing about users.'],
    ['Your rights', 'You can delete your account on My page. Your job alerts, saved jobs and own ads are then deleted at once. To see or correct your data, or to complain, write to us on the Contact page. You can also complain to the Danish Data Protection Agency (Datatilsynet).'],
    ['The job ads', `${NAVN} shows the title, employer, place and deadline from public ads and links to the source. We do not store the ad text or the names of contact persons. To have an ad removed, write to us on the Contact page.`],
  ],
} satisfies Record<Sprog, string[][]>

export const Privatliv = ({ sprog, t }: { sprog: Sprog; t: Tekst }) => (
  <main className="wrap minside politik"><h1>{t.privatliv}</h1>{POLITIK[sprog].map(([h, p]) => <section key={h}><h2>{h}</h2><p>{p}</p></section>)}</main>
)
