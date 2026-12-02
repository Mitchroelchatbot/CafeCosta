// Haalt bij elke build de weekposter van déze week uit de openbare Google Drive-map.
//
// - Map: openbaar ("iedereen met de link mag bekijken"), dus geen sleutel nodig.
// - Keuze: het bestand met "week <nummer>" en "post" in de naam, als afbeelding
//   (bv. "week 49 post.png"), waarbij <nummer> de ISO-week van vandaag is (Europe/Amsterdam).
// - Resultaat: public/deze-week/programma.jpg (verkleind en als JPG opgeslagen) en
//   src/data/deze-week.json (bronFileId = Drive-bestands-ID, zodat de popup opnieuw verschijnt).
// - Gaat er iets mis, of staat de poster van deze week er niet? Dan blijft de laatst
//   gecommitte poster staan en gaat de build gewoon door.
//
// Testen voor een andere week:  WEEKPOSTER_WEEK=50 node scripts/haal-weekposter.mjs

import { readFile, writeFile, access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const MAP_ID = process.env.WEEKPOSTER_FOLDER_ID || '19iSK2oGWS6-Eh9hx5Y6Aw6Ly6mAQrUWG';
const TIJDZONE = 'Europe/Amsterdam';
const MAX_LEEFTIJD_DAGEN = 120; // oudere bestanden zijn van een vorig jaar met hetzelfde weeknummer

const root = new URL('..', import.meta.url);
const POSTER = fileURLToPath(new URL('public/deze-week/programma.jpg', root));
const JSON_PAD = fileURLToPath(new URL('src/data/deze-week.json', root));

const log = (msg) => console.log(`[weekposter] ${msg}`);

/** Vandaag als datum (zonder tijd) in Amsterdam. */
function vandaag() {
  const [j, m, d] = new Intl.DateTimeFormat('en-CA', { timeZone: TIJDZONE })
    .format(new Date())
    .split('-')
    .map(Number);
  return new Date(Date.UTC(j, m - 1, d));
}

/** ISO-weeknummer (maandag = eerste dag, week 1 bevat de eerste donderdag). */
function isoWeek(datum) {
  const d = new Date(datum);
  const dag = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dag);
  const jan1 = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d - jan1) / 86400000 + 1) / 7);
}

const MAANDEN = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

/** Drive toont "7:59 am" (vandaag), "Nov 18" (dit jaar) of "Dec 3, 2025". */
function parseGewijzigd(tekst, nu) {
  const t = tekst.replace(/\s+/g, ' ').trim().toLowerCase();
  if (/^\d{1,2}:\d{2}/.test(t)) return nu;
  const m = t.match(/^([a-z]{3})\w* (\d{1,2})(?:, (\d{4}))?$/);
  if (!m) return null;
  const maand = MAANDEN.indexOf(m[1]);
  if (maand < 0) return null;
  let jaar = m[3] ? Number(m[3]) : nu.getUTCFullYear();
  let d = new Date(Date.UTC(jaar, maand, Number(m[2])));
  if (!m[3] && d > nu) d = new Date(Date.UTC(jaar - 1, maand, Number(m[2])));
  return d;
}

const ontsnap = (s) =>
  s.replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>');

async function haalLijst() {
  const res = await fetch(`https://drive.google.com/embeddedfolderview?id=${MAP_ID}`);
  if (!res.ok) throw new Error(`mapoverzicht gaf HTTP ${res.status}`);
  const html = await res.text();
  const items = [];
  const re = /class="flip-entry" id="entry-([^"]+)"[\s\S]*?flip-entry-title">([^<]*)<[\s\S]*?flip-entry-last-modified"><div>([^<]*)/g;
  for (const m of html.matchAll(re)) items.push({ id: m[1], titel: ontsnap(m[2]), gewijzigd: m[3] });
  if (!items.length) throw new Error('geen bestanden gevonden; is de map nog openbaar?');
  return items;
}

async function bestaat(pad) {
  try {
    await access(pad);
    return true;
  } catch {
    return false;
  }
}

async function main() {
  const nu = vandaag();
  const week = Number(process.env.WEEKPOSTER_WEEK) || isoWeek(nu);
  const items = await haalLijst();

  const kandidaten = items
    .map((it) => {
      const m = it.titel.match(/^\s*week\s*0?(\d{1,2})\b(.*)\.(png|jpe?g|webp)\s*$/i);
      if (!m || Number(m[1]) !== week || !/post/i.test(m[2])) return null;
      return { ...it, datum: parseGewijzigd(it.gewijzigd, nu) };
    })
    .filter(Boolean)
    .filter((it) => !it.datum || (nu - it.datum) / 86400000 <= MAX_LEEFTIJD_DAGEN)
    .sort((a, b) => (b.datum?.getTime() ?? 0) - (a.datum?.getTime() ?? 0));

  if (!kandidaten.length) {
    log(`geen poster voor week ${week} in de Drive-map; de vorige poster blijft staan.`);
    return;
  }
  const keuze = kandidaten[0];

  const json = JSON.parse(await readFile(JSON_PAD, 'utf8'));
  if (json.bronFileId === keuze.id && (await bestaat(POSTER))) {
    log(`week ${week}: "${keuze.titel}" staat er al.`);
    return;
  }

  const res = await fetch(`https://drive.usercontent.google.com/download?id=${keuze.id}&export=download`);
  const type = res.headers.get('content-type') || '';
  if (!res.ok || !type.startsWith('image/')) throw new Error(`downloaden gaf HTTP ${res.status} (${type})`);
  const bron = Buffer.from(await res.arrayBuffer());

  const { default: sharp } = await import('sharp');
  const jpg = await sharp(bron)
    .resize({ width: 1080, withoutEnlargement: true })
    .flatten({ background: '#000000' })
    .jpeg({ quality: 82, progressive: true, mozjpeg: true })
    .toBuffer();
  await writeFile(POSTER, jpg);

  json.bronFileId = keuze.id;
  json.weekLabel = `week ${week} (Drive: ${keuze.titel})`;
  await writeFile(JSON_PAD, JSON.stringify(json, null, 2) + '\n');
  log(`week ${week}: "${keuze.titel}" opgehaald (${Math.round(jpg.length / 1024)} kB).`);
}

main().catch((e) => log(`overgeslagen: ${e.message}. De vorige poster blijft staan.`));
