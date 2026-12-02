// Centrale sitegegevens — pas hier aan, werkt overal door.
// Bron voor elk feit: FACTSHEET.md in de root van de repo.

export const SITE = {
  name: 'Café Costa',
  url: 'https://cafecosta.nl',
  email: 'info@cafecosta.nl',
  address: {
    street: 'Stratumseind 31',
    postalCode: '5611 EN',
    city: 'Eindhoven',
    country: 'NL',
  },
  // Factsheet §1: Instagram, Facebook, TikTok — @cafecostaeindhoven
  socials: {
    instagram: 'https://www.instagram.com/cafecostaeindhoven/',
    facebook: 'https://www.facebook.com/cafecostaeindhoven/',
    tiktok: 'https://www.tiktok.com/@cafecostaeindhoven',
  },
  routeUrl: 'https://www.google.com/maps/search/?api=1&query=Caf%C3%A9+Costa+Stratumseind+31+Eindhoven',
  // Voor schema.org. Zondag bewust niet opgenomen: alleen open bij PSV, sluitingstijd niet vermelden.
  openingHours: [
    { days: ['Wednesday', 'Thursday'], opens: '19:00', closes: '02:00' },
    { days: ['Friday', 'Saturday'], opens: '19:00', closes: '04:00' },
  ],
};

// Factsheet §3 — voor weergave op de site
export const OPENINGSTIJDEN = [
  { dag: 'Maandag', tijd: 'Gesloten' },
  { dag: 'Dinsdag', tijd: 'Gesloten' },
  { dag: 'Woensdag', tijd: '19:00 – 02:00' },
  { dag: 'Donderdag', tijd: '19:00 – 02:00' },
  { dag: 'Vrijdag', tijd: '19:00 – 04:00' },
  { dag: 'Zaterdag', tijd: '19:00 – 04:00' },
  { dag: 'Zondag', tijd: 'Bij iedere PSV-wedstrijd' },
];
export const OPENINGSTIJDEN_NOOT =
  'Speelt PSV in het weekend? Dan gaan de deuren minimaal 2 uur voor de aftrap open. Afwijkende tijden zie je in het weekprogramma en op Instagram en Facebook.';

// Formulieren (factsheet §17): Formspree → info@cafecosta.nl.
// Vul per formulier het Formspree-ID in (het stuk na https://formspree.io/f/).
// Leeg = het formulier valt terug op Netlify Forms, zodat het altijd werkt.
export const FORMSPREE = {
  groepen: '',
  sollicitatie: '',
  contact: '',
};

export const BEVESTIGING = 'Dank je! We nemen zo snel mogelijk contact met je op.';

/** Attributen voor een <form>: Formspree als er een ID is, anders Netlify Forms. */
export function formAttrs(naam: keyof typeof FORMSPREE, bedanktPad: string, metBestanden = false) {
  const id = FORMSPREE[naam];
  const basis = {
    method: 'POST',
    'data-formulier': naam,
    ...(metBestanden ? { enctype: 'multipart/form-data' } : {}),
  };
  if (id) return { ...basis, action: `https://formspree.io/f/${id}` };
  return { ...basis, name: naam, action: bedanktPad, 'data-netlify': 'true', 'netlify-honeypot': '_gotcha' };
}
