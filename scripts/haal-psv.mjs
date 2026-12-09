// Haalt bij elke build de komende PSV-wedstrijden op, voor de kaart "Volgende PSV-wedstrijd"
// (homepage en /agenda) en de Event-gegevens voor Google.
//
// - Bron: de gratis agenda-feed van maak-agenda.nl. psv.nl verwijst daar zelf naar met de knop
//   "Kalender inladen" in het Match Center. Geen account of sleutel nodig.
// - Alle wedstrijden van PSV 1: Eredivisie, beker en Europees. De competitie staat als [CL], [EL],
//   [Conf], [Beker] of [JCS] achter de naam; zonder label is het de Eredivisie (in juni en juli
//   laten we de competitie weg: dan zijn het vaak oefenwedstrijden).
// - Staat de aftrap nog niet vast, dan staat de wedstrijd als "hele dag" in de feed.
// - Resultaat: src/data/psv-wedstrijden.json (de eerstvolgende 5 wedstrijden).
// - Gaat er iets mis? Dan blijft de vorige stand staan en gaat de build gewoon door. Wedstrijden
//   die voorbij zijn, filtert de site zelf weg (src/data/psv.ts).
//
// Testen met een eigen bestand:  PSV_ICS_BESTAND=pad/naar/feed.ics node scripts/haal-psv.mjs

import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const FEED = process.env.PSV_ICS_URL || 'https://ics.maak-agenda.nl/v2/league/psv-mannen.ics';
const AANTAL = 5;
const JSON_PAD = fileURLToPath(new URL('../src/data/psv-wedstrijden.json', import.meta.url));

const COMPETITIES = {
  CL: 'Champions League',
  EL: 'Europa League',
  CONF: 'Conference League',
  ECL: 'Conference League',
  BEKER: 'KNVB Beker',
  JCS: 'Johan Cruijff Schaal',
};

const log = (msg) => console.log(`[psv] ${msg}`);

/** Losse regels aan elkaar (ICS vouwt lange regels met een spatie aan het begin). */
const ontvouw = (ics) => ics.replace(/\r\n/g, '\n').replace(/\n[ \t]/g, '');

const ontsnap = (s) => s.replace(/\\n/gi, ' ').replace(/\\([,;\\])/g, '$1').trim();

/** "DTSTART:20261209T200000Z" of "DTSTART;VALUE=DATE:20270213" */
function leesStart(regel) {
  const [sleutel, waarde = ''] = regel.split(/:(.*)/s);
  const m = waarde.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?$/);
  if (!m) return null;
  const [, j, mnd, d, u, min, s, z] = m;
  if (!u) return { heleDag: true, datum: `${j}-${mnd}-${d}` };
  // Zonder "Z" is het lokale tijd; de feed gebruikt UTC, maar vang Europe/Amsterdam netjes op.
  if (!z && /TZID=/i.test(sleutel) && !/Amsterdam|Brussels|Berlin|Paris/i.test(sleutel)) return null;
  const iso = `${j}-${mnd}-${d}T${u}:${min}:${s}`;
  const start = z ? new Date(`${iso}Z`) : amsterdamNaarUtc(iso);
  return { heleDag: false, start: start.toISOString() };
}

/** Lokale Amsterdamse tijd naar UTC (zomer- en wintertijd). */
function amsterdamNaarUtc(iso) {
  const gok = new Date(`${iso}Z`);
  const deel = new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Amsterdam', timeZoneName: 'longOffset' })
    .formatToParts(gok)
    .find((p) => p.type === 'timeZoneName')?.value;
  const m = deel?.match(/GMT([+-])(\d{2}):(\d{2})/);
  const minuten = m ? (m[1] === '+' ? 1 : -1) * (Number(m[2]) * 60 + Number(m[3])) : 60;
  return new Date(gok.getTime() - minuten * 60000);
}

/** "PSV - Atlético Madrid [CL]" → thuis, uit, competitie. Een uitslag "(1-1)" valt weg. */
function leesTitel(titel) {
  let t = ontsnap(titel);
  let competitie = 'Eredivisie';
  const label = t.match(/\[([^\]]+)\]/);
  if (label) {
    competitie = COMPETITIES[label[1].toUpperCase()] ?? label[1];
    t = t.replace(label[0], '');
  }
  t = t.replace(/\(\s*\d+\s*-\s*\d+[^)]*\)/, '').trim();
  const [thuis, uit] = t.split(/\s+[-–]\s+/);
  if (!thuis || !uit) return null;
  return { thuis: thuis.trim(), uit: uit.trim(), competitie };
}

export function leesFeed(ics, nu = new Date()) {
  const wedstrijden = [];
  for (const blok of ontvouw(ics).split('BEGIN:VEVENT').slice(1)) {
    const regels = blok.split('\n');
    const pak = (naam) => regels.find((r) => r.toUpperCase().startsWith(naam));
    const startRegel = pak('DTSTART');
    const titelRegel = pak('SUMMARY');
    if (!startRegel || !titelRegel) continue;
    if (/^STATUS:CANCELLED/im.test(blok)) continue;
    const start = leesStart(startRegel);
    const titel = leesTitel(titelRegel.split(/:(.*)/s)[1] ?? '');
    if (!start || !titel) continue;
    // Bewaar wedstrijden tot 3 uur na de aftrap (of de hele dag, als de aftrap nog niet bekend is).
    const einde = start.heleDag
      ? new Date(`${start.datum}T23:59:59Z`)
      : new Date(new Date(start.start).getTime() + 3 * 3600000);
    if (einde < nu) continue;
    // Zonder label in juni of juli is het eerder een oefenwedstrijd dan de Eredivisie: dan geen competitie.
    const maand = Number((start.datum ?? start.start).slice(5, 7));
    if (titel.competitie === 'Eredivisie' && !/\[/.test(titelRegel) && (maand === 6 || maand === 7)) delete titel.competitie;
    const locatie = ontsnap(pak('LOCATION')?.split(/:(.*)/s)[1] ?? '');
    wedstrijden.push({ ...start, ...titel, ...(locatie ? { stadion: locatie.split(',')[0] } : {}) });
  }
  const sorteer = (w) => (w.heleDag ? `${w.datum}T12:00:00Z` : w.start);
  return wedstrijden.sort((a, b) => sorteer(a).localeCompare(sorteer(b))).slice(0, AANTAL);
}

async function haalIcs() {
  if (process.env.PSV_ICS_BESTAND) return readFile(process.env.PSV_ICS_BESTAND, 'utf8');
  const res = await fetch(FEED, { signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`feed gaf HTTP ${res.status}`);
  return res.text();
}

async function main() {
  try {
    const wedstrijden = leesFeed(await haalIcs());
    if (!wedstrijden.length) throw new Error('geen komende wedstrijden in de feed');
    await writeFile(JSON_PAD, JSON.stringify({ bijgewerkt: new Date().toISOString(), wedstrijden }, null, 2) + '\n');
    const eerste = wedstrijden[0];
    log(`${wedstrijden.length} wedstrijden opgehaald; volgende: ${eerste.thuis} - ${eerste.uit} (${eerste.start ?? eerste.datum}).`);
  } catch (e) {
    log(`PSV-wedstrijden niet bijgewerkt: ${e.message}. De vorige stand blijft staan.`);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
