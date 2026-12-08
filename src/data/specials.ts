import specialsData from './specials.json';
import { SITE } from './site';

export type Special = {
  titel: string;
  datum: string;
  tijd?: string;
  tekst: string;
  lineup?: string[];
  details?: string[];
  poster?: string | null;
  posterAlt?: string;
  /** 'vierkant' = vierkante poster, niet bijsnijden tot breedbeeld */
  posterVorm?: 'vierkant';
  /** Extra knop naar een pagina, bv. de International Student Night-pagina */
  link?: { href: string; label: string };
  ticketUrl?: string | null;
  ticketPrijs?: number;
  /** Wat het ticket is, bv. "All you can drink". Zo denkt Google niet dat de ticketprijs de entree is. */
  ticketNaam?: string;
  /** true = de entree is gratis (komt als gratis aanbod in de structured data) */
  gratisEntree?: boolean;
  popup?: boolean;
};

// Bepaald op buildtijd in Nederlandse tijd; de site wordt minimaal wekelijks
// gedeployd, dus een voorbij event verdwijnt uiterlijk een week later. De popup
// controleert de datum daarnaast nog in de browser.
const vandaag = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Amsterdam' }).format(new Date());

export const aankomendeSpecials: Special[] = ((specialsData.specials as Special[]) ?? [])
  .filter((s) => s.datum >= vandaag)
  .sort((a, b) => a.datum.localeCompare(b.datum));

export const datumFormat = new Intl.DateTimeFormat('nl-NL', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'Europe/Amsterdam',
});

export const isExtern = (url: string) => /^https?:\/\//.test(url);

/** Aanbod voor schema.org: gratis entree en/of het ticket, elk met een eigen naam. */
function aanbod(s: Special) {
  const ticketUrl = s.ticketUrl ? new URL(s.ticketUrl, SITE.url).href : undefined;
  const lijst: Record<string, unknown>[] = [];
  if (s.gratisEntree) {
    lijst.push({ '@type': 'Offer', name: 'Gratis entree', price: 0, priceCurrency: 'EUR', availability: 'https://schema.org/InStock', url: ticketUrl ?? `${SITE.url}/agenda` });
  }
  if (ticketUrl) {
    lijst.push({
      '@type': 'Offer',
      ...(s.ticketNaam ? { name: s.ticketNaam } : {}),
      url: ticketUrl,
      ...(s.ticketPrijs ? { price: s.ticketPrijs, priceCurrency: 'EUR' } : {}),
      availability: 'https://schema.org/InStock',
    });
  }
  return lijst;
}

export function eventSchema(specials: Special[]) {
  if (specials.length === 0) return null;
  return {
    '@context': 'https://schema.org',
    '@graph': specials.map((s) => ({
      '@type': 'Event',
      name: s.titel,
      startDate: s.tijd ? `${s.datum}T${s.tijd}:00+01:00` : s.datum,
      description: s.tekst,
      eventStatus: 'https://schema.org/EventScheduled',
      eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
      ...(s.poster ? { image: new URL(s.poster, SITE.url).href } : {}),
      ...(s.lineup?.length ? { performer: s.lineup.map((naam) => ({ '@type': 'Person', name: naam })) } : {}),
      ...(s.gratisEntree ? { isAccessibleForFree: true } : {}),
      ...(aanbod(s).length ? { offers: aanbod(s) } : {}),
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
    })),
  };
}
