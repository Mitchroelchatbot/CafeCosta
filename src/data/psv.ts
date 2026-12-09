// De komende PSV-wedstrijden, opgehaald bij elke build door scripts/haal-psv.mjs.
// De site wordt elke maandag gebouwd; er staan 5 wedstrijden klaar. Voorbije wedstrijden vallen hier al weg; op de wedstrijddag zelf schuift de kaart in de
// browser door naar de volgende wedstrijd (zie VolgendePsv.astro).

import data from './psv-wedstrijden.json';
import { SITE } from './site';

export type PsvWedstrijd = {
  heleDag: boolean;
  /** Aftrap in UTC (ISO), alleen als de aftrap bekend is */
  start?: string;
  /** JJJJ-MM-DD, alleen als de aftrap nog niet bekend is */
  datum?: string;
  thuis: string;
  uit: string;
  competitie?: string;
  stadion?: string;
};

const TZ = 'Europe/Amsterdam';
const UUR = 3600000;

/** Tot wanneer een wedstrijd op de site blijft staan: 2 uur na de aftrap, of het einde van die dag. */
export const einde = (w: PsvWedstrijd) =>
  w.heleDag ? new Date(`${w.datum}T23:59:59+01:00`) : new Date(new Date(w.start!).getTime() + 2 * UUR);

const nu = new Date();
export const psvWedstrijden: PsvWedstrijd[] = ((data.wedstrijden as PsvWedstrijd[]) ?? []).filter(
  (w) => einde(w) > nu,
);

export const wedstrijdNaam = (w: PsvWedstrijd) => `${w.thuis} – ${w.uit}`;

const dagDatum = new Intl.DateTimeFormat('nl-NL', { weekday: 'long', day: 'numeric', month: 'long', timeZone: TZ });
const tijd = new Intl.DateTimeFormat('nl-NL', { hour: '2-digit', minute: '2-digit', timeZone: TZ });

/** "woensdag 9 december · aftrap 21:00", of "rond zaterdag 13 februari · aftrap volgt" */
export function wanneer(w: PsvWedstrijd) {
  if (w.heleDag) return `Rond ${dagDatum.format(new Date(`${w.datum}T12:00:00Z`))} · aftrap volgt`;
  const d = new Date(w.start!);
  const tekst = `${dagDatum.format(d)} · aftrap ${tijd.format(d)}`;
  return tekst.charAt(0).toUpperCase() + tekst.slice(1);
}

/** Lokale aftrap met tijdzone, bv. 2026-12-09T21:00:00+01:00 (voor schema.org en <time>) */
export function lokaal(w: PsvWedstrijd) {
  if (w.heleDag) return w.datum!;
  const d = new Date(w.start!);
  const delen = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: TZ,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
      timeZoneName: 'longOffset',
    })
      .formatToParts(d)
      .map((p) => [p.type, p.value]),
  );
  const offset = (delen.timeZoneName as string).replace('GMT', '') || '+01:00';
  return `${delen.year}-${delen.month}-${delen.day}T${delen.hour}:${delen.minute}:00${offset}`;
}

/** Event-gegevens voor Google: alleen wedstrijden waarvan de aftrap vaststaat. */
export function psvEventSchema(wedstrijden: PsvWedstrijd[]) {
  return wedstrijden
    .filter((w) => !w.heleDag)
    .map((w) => ({
      '@type': 'Event',
      name: `${wedstrijdNaam(w)} live bij Café Costa`,
      startDate: lokaal(w),
      description: `Kijk ${wedstrijdNaam(w)}${w.competitie ? ` (${w.competitie})` : ''} live bij Café Costa op het Stratumseind in Eindhoven. Binnen 7 schermen en 2 XXL-schermen, buiten 2 schermen op het overdekte en verwarmde terras.`,
      eventStatus: 'https://schema.org/EventScheduled',
      eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
      organizer: { '@type': 'BarOrPub', '@id': `${SITE.url}/#costa`, name: SITE.name, url: SITE.url },
      location: {
        '@type': 'BarOrPub',
        '@id': `${SITE.url}/#costa`,
        name: SITE.name,
        address: {
          '@type': 'PostalAddress',
          streetAddress: SITE.address.street,
          postalCode: SITE.address.postalCode,
          addressLocality: SITE.address.city,
          addressCountry: SITE.address.country,
        },
      },
    }));
}
