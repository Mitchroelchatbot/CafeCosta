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
import { inflateRawSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';

const MAP_ID = process.env.WEEKPOSTER_FOLDER_ID || '19iSK2oGWS6-Eh9hx5Y6Aw6Ly6mAQrUWG';
// Vaste weekplanning van de eigenaar (Word-document in de Costa-drive, gedeeld met "iedereen met de link").
// Leeg = zoeken in de postermap naar een bestand met "planning" of "tekst" in de naam.
const PLANNING_ID = process.env.WEEKPLANNING_ID ?? '1DIpLCz4zOfcogZtw1LJvpIez06gkR0Mn';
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

/** Jaar voor dag/maand dat het dichtst bij vandaag ligt (rond de jaarwisseling). */
function datumBijVandaag(dag, maand, nu) {
  const jaar = nu.getUTCFullYear();
  return [jaar - 1, jaar, jaar + 1]
    .map((j) => new Date(Date.UTC(j, maand - 1, dag)))
    .sort((a, b) => Math.abs(a - nu) - Math.abs(b - nu))[0];
}

const iso = (d) => d.toISOString().slice(0, 10);
const tijd = (t) => t.replace('.', ':').padStart(5, '0');

/**
 * Leest de weekplanning van de eigenaar, bv.:
 *   Costa Weekplanning: Week 51
 *   Woe 16-12 21:00 PSV - Vitesse (KNVB Beker) open 18:00
 *   Don 17-12 "International Student Night" met Mister Costa open 19:00
 * Alleen regels met dag + datum tellen mee; elke datum moet in de gevraagde week vallen.
 */
const DAGREGEL = /^(ma|maa|di|din|wo|woe|do|don|vr|vrij|za|zat|zo|zon)[a-z]*\.?:? (\d{1,2})[-/.](\d{1,2})(?:[-/.]\d{2,4})?:? (.+)$/i;
const r = (regel) => regel.replace(/\s+/g, ' ').trim();

export function leesPlanning(tekst, week, nu) {
  // Eén document kan meerdere weken bevatten, elk onder een kop met "Week <nr>".
  // Dan telt alleen het stuk onder de kop van de gevraagde week.
  const regels = tekst.split(/\r?\n/);
  const koppen = regels
    .map((r, i) => ({ i, m: r.match(/\bweek\s*0?(\d{1,2})\b/i) }))
    .filter((k) => k.m && !DAGREGEL.test(r(regels[k.i])));
  let stuk = regels;
  if (koppen.length) {
    const k = koppen.findIndex((x) => Number(x.m[1]) === week);
    if (k < 0) throw new Error(`week ${week} staat (nog) niet in de planning`);
    stuk = regels.slice(koppen[k].i + 1, koppen[k + 1]?.i ?? regels.length);
  }
  const dagen = [];
  for (const ruw of stuk) {
    const m = r(ruw).match(DAGREGEL);
    if (!m) continue;
    const datum = datumBijVandaag(Number(m[2]), Number(m[3]), nu);
    if (isoWeek(datum) !== week) throw new Error(`${m[2]}-${m[3]} valt niet in week ${week}`);
    let rest = m[4];
    let open = null;
    // "open 19:00" / "open: 19:00" mag aan het eind of midden in de regel staan
    const o = rest.match(/\s*[-–,·]?\s*\(?\bopen:?\s*(\d{1,2}[:.]\d{2})\s*(?:uur)?\)?/i);
    if (o) {
      open = tijd(o[1]);
      rest = `${rest.slice(0, o.index)} ${rest.slice(o.index + o[0].length)}`.replace(/\s+/g, ' ').trim();
    }
    dagen.push({ datum: iso(datum), tekst: rest.replace(/[“”„]/g, '"'), open });
  }
  if (!dagen.length) throw new Error('geen regels met dag en datum gevonden');
  return dagen.sort((a, b) => a.datum.localeCompare(b.datum));
}

/** Tekst uit een Word-bestand (.docx): word/document.xml uit het zip-bestand, per alinea een regel. */
export function docxNaarTekst(buf) {
  // Einde-record van de centrale map van het zip-bestand zoeken
  let eind = buf.length - 22;
  while (eind >= 0 && buf.readUInt32LE(eind) !== 0x06054b50) eind--;
  if (eind < 0) throw new Error('geen geldig Word-bestand');
  let pos = buf.readUInt32LE(eind + 16);
  const aantal = buf.readUInt16LE(eind + 10);
  for (let i = 0; i < aantal; i++) {
    const methode = buf.readUInt16LE(pos + 10);
    const grootte = buf.readUInt32LE(pos + 20);
    const naamLen = buf.readUInt16LE(pos + 28);
    const extraLen = buf.readUInt16LE(pos + 30);
    const commLen = buf.readUInt16LE(pos + 32);
    const lokaal = buf.readUInt32LE(pos + 42);
    const naam = buf.toString('utf8', pos + 46, pos + 46 + naamLen);
    if (naam === 'word/document.xml') {
      const start = lokaal + 30 + buf.readUInt16LE(lokaal + 26) + buf.readUInt16LE(lokaal + 28);
      const data = buf.subarray(start, start + grootte);
      const xml = (methode === 8 ? inflateRawSync(data) : data).toString('utf8');
      return xml
        .replace(/<w:tab\/>/g, ' ')
        .replace(/<w:br[^>]*\/>/g, '\n')
        .replace(/<\/w:p>/g, '\n')
        .replace(/<[^>]+>/g, '')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&apos;/g, "'")
        .replace(/&amp;/g, '&');
    }
    pos += 46 + naamLen + extraLen + commLen;
  }
  throw new Error('geen tekst gevonden in het Word-bestand');
}

const ZIP = 0x04034b50;
const zonderBom = (t) => t.replace(/^﻿/, '');

/** Google Doc → platte tekst; Word (.docx) → uitpakken; .txt → het bestand zelf. */
async function haalTekst(it) {
  try {
    const res = await fetch(`https://docs.google.com/document/d/${it.id}/export?format=txt`);
    if (res.ok && (res.headers.get('content-type') || '').startsWith('text/plain')) return zonderBom(await res.text());
  } catch {
    /* geen Google Doc: dan het bestand zelf */
  }
  const res = await fetch(`https://drive.usercontent.google.com/download?id=${it.id}&export=download`);
  if (!res.ok) throw new Error(`"${it.titel}" downloaden gaf HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length > 4 && buf.readUInt32LE(0) === ZIP) return docxNaarTekst(buf);
  const type = res.headers.get('content-type') || '';
  if (type.startsWith('text/')) return zonderBom(buf.toString('utf8'));
  throw new Error(`"${it.titel}" is geen Google Doc, Word- of tekstbestand (${type})`);
}

async function poster(items, week, nu, json) {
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
  log(`week ${week}: "${keuze.titel}" opgehaald (${Math.round(jpg.length / 1024)} kB).`);
}

async function planning(items, week, nu, json) {
  // Oude tekst nooit laten staan: zonder planning van déze week geen uitgeschreven programma
  json.programma = null;
  let tekst;
  let bron;
  if (process.env.WEEKTEKST_BESTAND) {
    const buf = await readFile(process.env.WEEKTEKST_BESTAND);
    tekst = buf.readUInt32LE(0) === ZIP ? docxNaarTekst(buf) : zonderBom(buf.toString('utf8'));
    bron = process.env.WEEKTEKST_BESTAND;
  } else if (PLANNING_ID) {
    tekst = await haalTekst({ id: PLANNING_ID, titel: 'Costa Weekplanning' });
    bron = PLANNING_ID;
  } else {
    const keuze = items
      .map((it) => {
        // "Costa Weekplanning.docx" (alle weken onder elkaar) of "week 51 tekst.docx" (één week)
        if (!/tekst|planning/i.test(it.titel) || /\.(png|jpe?g|webp|gif|mp4|mov)\s*$/i.test(it.titel)) return null;
        const m = it.titel.match(/\bweek\s*0?(\d{1,2})\b/i);
        if (m && Number(m[1]) !== week) return null;
        return { ...it, exact: Boolean(m), datum: parseGewijzigd(it.gewijzigd, nu) };
      })
      .filter(Boolean)
      .filter((it) => !it.datum || (nu - it.datum) / 86400000 <= MAX_LEEFTIJD_DAGEN)
      .sort((a, b) => Number(b.exact) - Number(a.exact) || (b.datum?.getTime() ?? 0) - (a.datum?.getTime() ?? 0))[0];
    if (!keuze) {
      log(`geen weekplanning (tekst) voor week ${week} in de Drive-map; alleen de poster.`);
      return;
    }
    tekst = await haalTekst(keuze);
    bron = keuze.id;
  }
  const dagen = leesPlanning(tekst, week, nu);
  json.programma = { week, bron, dagen };
  log(`week ${week}: weekplanning met ${dagen.length} dagen gelezen.`);
}

async function main() {
  const nu = vandaag();
  const week = Number(process.env.WEEKPOSTER_WEEK) || isoWeek(nu);
  const json = JSON.parse(await readFile(JSON_PAD, 'utf8'));
  let items = [];
  try {
    items = await haalLijst();
  } catch (e) {
    log(`Drive-map niet gelezen: ${e.message}. De vorige poster blijft staan.`);
    if (!process.env.WEEKTEKST_BESTAND && !PLANNING_ID) return;
  }
  for (const [naam, stap] of [['poster', poster], ['weekplanning', planning]]) {
    try {
      await stap(items, week, nu, json);
    } catch (e) {
      log(`${naam} overgeslagen: ${e.message}.`);
    }
  }
  await writeFile(JSON_PAD, JSON.stringify(json, null, 2) + '\n');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
