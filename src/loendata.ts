// Gennemsnitlig løn pr. måned for ansatte i Selvstyret og kommunerne, 2025.
// Kilde: Grønlands Statistik, tabel OFDOL1 (opdateret 21. april 2026). Kun grupper med mindst 10 årsværk.
// Næste år: hent nye tal samme sted, og ret AAR.
import type { Branche } from './tekst'
export const AAR = 2025
export const KILDE = 'https://bank.stat.gl/pxweb/da/Greenland/Greenland__OF__OF35/OFXOL1.px/'
/** [id, dansk, engelsk, branche, grundløn, tillæg, overtid, i alt] */
export type Fag = [string, string, string, Branche, number, number, number, number]
export const FAG: Fag[] = [
  ['laerer', 'Lærer i folkeskolen', 'School teacher', 'skole', 31932, 5340, 618, 37890],
  ['laerer-time', 'Lærer, timelønnet', 'School teacher, hourly paid', 'skole', 27111, 146, 3, 27259],
  ['gymnasielaerer', 'Gymnasielærer', 'Upper secondary teacher', 'skole', 34600, 9692, 0, 44292],
  ['paedagog', 'Pædagog', 'Social educator', 'skole', 30035, 5963, 1132, 37131],
  ['paedagog-time', 'Pædagog, timelønnet', 'Social educator, hourly paid', 'skole', 20292, 3534, 762, 24588],
  ['hjaelper', 'Barne-, sociomed- og socialhjælper', 'Childcare and social care assistant', 'skole', 22799, 1341, 398, 24538],
  ['hjaelper-time', 'Barne-, sociomed- og socialhjælper, timelønnet', 'Childcare and social care assistant, hourly paid', 'skole', 19233, 2197, 685, 22114],
  ['dagplejer', 'Dagplejer', 'Childminder', 'skole', 19813, 3028, 0, 22840],
  ['klub', 'Klubmedarbejder', 'Youth club worker', 'skole', 22202, 719, 17, 22930],
  ['laege', 'Læge', 'Doctor', 'sundhed', 60790, 24005, 971, 85766],
  ['tandlaege', 'Tandlæge', 'Dentist', 'sundhed', 53106, 4019, 1073, 58198],
  ['sygeplejerske', 'Sygeplejerske', 'Nurse', 'sundhed', 31953, 13443, 2005, 47401],
  ['jordemoder', 'Jordemoder', 'Midwife', 'sundhed', 30914, 13081, 2356, 46351],
  ['bioanalytiker', 'Bioanalytiker', 'Biomedical laboratory scientist', 'sundhed', 30473, 11367, 2823, 44664],
  ['ergoterapeut', 'Ergoterapeut', 'Occupational therapist', 'sundhed', 31591, 9899, 154, 41642],
  ['fysioterapeut', 'Fysioterapeut', 'Physiotherapist', 'sundhed', 30061, 7334, 311, 37706],
  ['sundhedsassistent', 'Sundhedsassistent', 'Healthcare assistant', 'sundhed', 25458, 9792, 1563, 36813],
  ['sundhedshjaelper', 'Sundhedshjælper', 'Healthcare helper', 'sundhed', 22826, 2730, 1073, 26629],
  ['sundhedshjaelper-time', 'Sundhedshjælper, timelønnet', 'Healthcare helper, hourly paid', 'sundhed', 18926, 1756, 611, 21293],
  ['bygdesundhed', 'Bygdesundhedspersonale', 'Settlement health worker', 'sundhed', 18739, 3091, 18, 21848],
  ['portoer', 'Portør', 'Hospital porter', 'sundhed', 23925, 6841, 3705, 34471],
  ['klinikassistent', 'Klinikassistent og tandtekniker', 'Dental assistant and technician', 'sundhed', 23613, 2541, 351, 26505],
  ['laegesekretaer', 'Lægesekretær', 'Medical secretary', 'sundhed', 26377, 2875, 1360, 30611],
  ['psykolog', 'Psykolog', 'Psychologist', 'sundhed', 33815, 11055, 0, 44870],
  ['socialraadgiver', 'Socialrådgiver', 'Social worker', 'sundhed', 29084, 6706, 528, 36319],
  ['ingenioer', 'Ingeniør', 'Engineer', 'teknik', 33131, 10709, 404, 44126],
  ['konstruktoer', 'Bygningskonstruktør (TL)', 'Construction architect (TL)', 'teknik', 27793, 7393, 653, 35839],
  ['konstruktoer-kf', 'Bygningskonstruktør (KF)', 'Construction architect (KF)', 'teknik', 31457, 9349, 42, 40842],
  ['varmemester', 'Varmemester', 'Building caretaker', 'teknik', 20557, 3478, 0, 24035],
  ['sik-maaned', 'Faglært eller ufaglært, månedslønnet (SIK)', 'Skilled or unskilled worker, monthly paid (SIK)', 'teknik', 20566, 1680, 947, 23193],
  ['sik-time', 'Faglært eller ufaglært, timelønnet (SIK)', 'Skilled or unskilled worker, hourly paid (SIK)', 'teknik', 16167, 1467, 503, 18138],
  ['laerling', 'Lærling', 'Apprentice', 'teknik', 11696, 74, 39, 11809],
  ['levnedsmiddel', 'Ansat på levnedsmiddelområdet', 'Food service worker', 'hotel', 24293, 833, 433, 25559],
  ['levnedsmiddel-time', 'Ansat på levnedsmiddelområdet, timelønnet', 'Food service worker, hourly paid', 'hotel', 19480, 592, 318, 20389],
  ['chef', 'Administrativ chef', 'Administrative manager', 'kontor', 61233, 2528, 116, 63877],
  ['jurist', 'Jurist eller økonom', 'Lawyer or economist', 'kontor', 33436, 10923, 920, 45279],
  ['magister', 'Akademiker, magister', 'Academic, MA or MSc', 'kontor', 33274, 9877, 398, 43549],
  ['ak', 'Administrativ medarbejder (AK)', 'Administrative officer (AK)', 'kontor', 28968, 5260, 413, 34641],
  ['hk', 'Handels- og kontoransat (SIK)', 'Retail and office worker (SIK)', 'kontor', 27813, 1386, 109, 29308],
  ['hk-time', 'Handels- og kontoransat, timelønnet (SIK)', 'Retail and office worker, hourly paid (SIK)', 'kontor', 21190, 497, 420, 22108],
  ['tolk', 'Tolk', 'Interpreter', 'kontor', 28809, 3522, 156, 32488],
  ['journalist', 'Journalist', 'Journalist', 'kontor', 28102, 12529, 290, 40920],
]
