import { NAVN } from './config'
export const BRANCHER = ['handel', 'skole', 'sundhed', 'teknik', 'hav', 'hotel', 'kontor', 'sikkerhed'] as const
export type Branche = (typeof BRANCHER)[number]
const da = {
  h1: 'Find job langs hele kysten', soeg: 'Søg på job, arbejdsgiver eller by', by: 'Sted', alt: 'Hele Grønland', hele: 'Hele',
  brancher: { handel: 'Handel og service', skole: 'Skole og børn', sundhed: 'Sundhed og social', teknik: 'Håndværk og teknik', hav: 'Fiskeri og havn', hotel: 'Hotel og mad', kontor: 'Kontor og ledelse', sikkerhed: 'Politi og sikkerhed' } as Record<string, string>,
  bolig: 'Bolig følger med', deltid: 'Deltid', midlertidig: 'Vikar og sæson', laerling: 'Lærling og elev', sorter: 'Sortér', nyest: 'Nyeste først', snart: 'Frist først',
  antal: (n: number) => (n === 1 ? '1 ledigt job' : `${n} ledige job`), nulstil: 'Nulstil', flere: (n: number) => `Vis ${n} mere`,
  frist: 'Frist', loebende: 'Ingen frist oplyst', idag: 'Sidste dag i dag', imorgen: 'Frist i morgen', dage: (n: number) => `${n} dage tilbage`, ny: 'Ny',
  se: 'Se opslaget hos', ogsaa: 'Også hos', gem: 'Gem', gemt: 'Gemt', ingen: 'Ingen job passer til dine valg lige nu. Opret en jobagent, så får du besked, når der kommer et.',
  kort: 'Vælg by på kortet', oestkyst: 'Østkysten', vaelgBranche: 'Vælg branche', henter: 'Henter job …', fejl: 'Jobbene kunne ikke hentes. Tjek din forbindelse, og prøv igen.', igen: 'Prøv igen',
  opdateret: (t: string) => `Opdateret ${t}`, om: 'Sådan virker siden',
  omTekst: `${NAVN} samler ledige job fra jobportaler, kommuner og arbejdsgivere hver time. Du ser de vigtigste oplysninger her, og du læser hele opslaget og søger jobbet hos kilden. Job forsvinder, når fristen er gået.`,
  kilder: 'Kilder', kildeFejl: 'svarede ikke sidst, viser seneste liste',
  opretAgent: 'Få besked om nye job', login: 'Log ind', minside: 'Min side', logud: 'Log ud', tilbage: 'Tilbage til job',
  konto: { opret: 'Opret bruger', login: 'Log ind', email: 'E-mail', kode: 'Adgangskode', kodeKrav: 'Mindst 8 tegn', nyKode: 'Ny adgangskode', gemKode: 'Gem adgangskode', glemt: 'Glemt adgangskode?', send: 'Send link', har: 'Har du allerede en bruger?', ingen: 'Har du ikke en bruger?',
    tjek: 'Vi har sendt en mail til dig. Åbn linket i den for at fortsætte.', kodeGemt: 'Din nye adgangskode er gemt.', forkert: 'E-mail eller adgangskode er forkert.', ubekraeftet: 'Bekræft din e-mail først. Linket ligger i mailen fra os.', mange: 'Der er sendt for mange mails på kort tid. Vent lidt, og prøv igen.', fejl: 'Det lykkedes ikke. Prøv igen om lidt.',
    hvorfor: 'Med en bruger kan du få nye job på mail og se dine gemte job på alle dine enheder.', data: 'Vi gemmer kun din e-mail, dine jobagenter og dine gemte job. Du kan slette det hele på Min side.', mangler: 'Brugere er ikke åbnet endnu. Dine gemte job ligger på denne enhed.' },
  agent: { titel: 'Få besked om nye job', for: 'Jobagenten holder øje med', navn: 'Navn', hvor: 'Hvor tit vil du have besked?', straks: 'Hver time, når der er nyt', daglig: 'Én gang om dagen', ugentlig: 'Én gang om ugen', opret: 'Opret jobagent', luk: 'Luk', oprettet: 'Jobagenten er oprettet. Du får en mail, når der kommer nye job.',
    mine: 'Mine jobagenter', ingen: 'Du har ingen jobagenter endnu. Søg efter job, og tryk på "Få besked om nye job".', job: (n: number) => (n === 1 ? '1 job passer nu' : `${n} job passer nu`), pause: 'Sæt på pause', start: 'Start igen', paaPause: 'På pause', slet: 'Slet', vis: 'Vis job', alle: 'Alle job',
    afmeld: 'Vil du stoppe denne jobagent?', afmeldKnap: 'Stop jobagenten', afmeldt: 'Jobagenten er stoppet. Du får ikke flere mails fra den.' },
  gemte: 'Gemte job', ingenGemte: 'Du har ikke gemt nogen job endnu. Tryk på Gem ud for et job, så ligger det her.', udloebet: (n: number) => (n === 1 ? '1 gemt job er udløbet.' : `${n} gemte job er udløbet.`),
  sletBruger: 'Slet min bruger', sletSikker: 'Din bruger, dine jobagenter og dine gemte job slettes. Det kan ikke fortrydes.', sletJa: 'Slet alt', fortryd: 'Fortryd', skiftKode: 'Skift adgangskode',
}
const en: typeof da = {
  h1: 'Find work along the whole coast', soeg: 'Search jobs, employers or towns', by: 'Place', alt: 'All of Greenland', hele: 'All of',
  brancher: { handel: 'Retail and service', skole: 'School and childcare', sundhed: 'Health and social', teknik: 'Trades and technical', hav: 'Fishing and harbour', hotel: 'Hotel and food', kontor: 'Office and management', sikkerhed: 'Police and security' },
  bolig: 'Housing included', deltid: 'Part time', midlertidig: 'Temporary and seasonal', laerling: 'Apprentice', sorter: 'Sort', nyest: 'Newest first', snart: 'Deadline first',
  antal: n => (n === 1 ? '1 open job' : `${n} open jobs`), nulstil: 'Clear', flere: n => `Show ${n} more`,
  frist: 'Deadline', loebende: 'No deadline given', idag: 'Last day today', imorgen: 'Closes tomorrow', dage: n => `${n} days left`, ny: 'New',
  se: 'See the ad at', ogsaa: 'Also at', gem: 'Save', gemt: 'Saved', ingen: 'No jobs match your choices right now. Create a job alert and we will tell you when one appears.',
  kort: 'Choose a town on the map', oestkyst: 'East coast', vaelgBranche: 'Choose a field', henter: 'Loading jobs …', fejl: 'The jobs could not be loaded. Check your connection and try again.', igen: 'Try again',
  opdateret: t => `Updated ${t}`, om: 'How the site works',
  omTekst: `${NAVN} collects open jobs from job portals, municipalities and employers every hour. You see the key facts here, then read the full ad and apply at the source. Jobs disappear once the deadline has passed.`,
  kilder: 'Sources', kildeFejl: 'did not answer last time, showing the latest list',
  opretAgent: 'Get told about new jobs', login: 'Log in', minside: 'My page', logud: 'Log out', tilbage: 'Back to jobs',
  konto: { opret: 'Create account', login: 'Log in', email: 'Email', kode: 'Password', kodeKrav: 'At least 8 characters', nyKode: 'New password', gemKode: 'Save password', glemt: 'Forgot your password?', send: 'Send link', har: 'Already have an account?', ingen: 'No account yet?',
    tjek: 'We have sent you an email. Open the link in it to continue.', kodeGemt: 'Your new password is saved.', forkert: 'Wrong email or password.', ubekraeftet: 'Confirm your email first. The link is in the email from us.', mange: 'Too many emails have been sent in a short time. Wait a little and try again.', fejl: 'That did not work. Try again shortly.',
    hvorfor: 'With an account you can get new jobs by email and see your saved jobs on all your devices.', data: 'We only store your email, your job alerts and your saved jobs. You can delete all of it on My page.', mangler: 'Accounts are not open yet. Your saved jobs are kept on this device.' },
  agent: { titel: 'Get told about new jobs', for: 'The job alert watches', navn: 'Name', hvor: 'How often do you want to hear from us?', straks: 'Every hour, when there is news', daglig: 'Once a day', ugentlig: 'Once a week', opret: 'Create job alert', luk: 'Close', oprettet: 'The job alert is created. You will get an email when new jobs appear.',
    mine: 'My job alerts', ingen: 'You have no job alerts yet. Search for jobs and press "Get told about new jobs".', job: n => (n === 1 ? '1 job matches now' : `${n} jobs match now`), pause: 'Pause', start: 'Start again', paaPause: 'Paused', slet: 'Delete', vis: 'Show jobs', alle: 'All jobs',
    afmeld: 'Do you want to stop this job alert?', afmeldKnap: 'Stop the job alert', afmeldt: 'The job alert has stopped. You will get no more emails from it.' },
  gemte: 'Saved jobs', ingenGemte: 'You have no saved jobs yet. Press Save next to a job to keep it here.', udloebet: n => (n === 1 ? '1 saved job has expired.' : `${n} saved jobs have expired.`),
  sletBruger: 'Delete my account', sletSikker: 'Your account, job alerts and saved jobs will be deleted. This cannot be undone.', sletJa: 'Delete everything', fortryd: 'Cancel', skiftKode: 'Change password',
}
export const TEKST = { da, en }
export type Sprog = keyof typeof TEKST
export type Tekst = typeof da
