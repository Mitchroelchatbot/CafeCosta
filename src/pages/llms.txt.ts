// /llms.txt — korte feitenpagina voor AI-zoekmachines (ChatGPT, Perplexity, Google AI e.d.).
// Alleen feiten uit FACTSHEET.md. Openingstijden en events komen uit dezelfde data als de site,
// zodat dit bestand nooit achterloopt.
import type { APIRoute } from 'astro';
import { SITE, OPENINGSTIJDEN, OPENINGSTIJDEN_NOOT } from '../data/site';
import { aankomendeSpecials, datumFormat } from '../data/specials';

export const GET: APIRoute = () => {
  const u = SITE.url;
  const events = aankomendeSpecials.map(
    (s) => `- ${s.titel}, ${datumFormat.format(new Date(`${s.datum}T12:00:00+01:00`))}: ${s.tekst}${s.details?.length ? ` ${s.details.join('. ')}.` : ''}${s.ticketUrl ? ` Tickets: ${new URL(s.ticketUrl, u).href}` : ''}`,
  );

  const tekst = `# ${SITE.name}

> Feestcafé in zomerse sferen op het Stratumseind in Eindhoven, sinds 2002. Meermaals winnaar van de Party Awards en de Nightlife Awards. Elke week een eigen programma, iedere PSV-wedstrijd live, en een cafeetje op de eerste verdieping dat groepen van 20 tot 60 personen zonder zaalhuur kunnen afhuren.

## Basis

- Adres: ${SITE.address.street}, ${SITE.address.city}
- Contact: ${SITE.email} (het enige contactkanaal; reactie binnen 24 uur)
- Leeftijd: welkom vanaf 18 jaar
- Socials: @cafecostaeindhoven op Instagram, Facebook en TikTok

## Openingstijden

${OPENINGSTIJDEN.map((o) => `- ${o.dag}: ${o.tijd}`).join('\n')}

${OPENINGSTIJDEN_NOOT}

## Vaste avonden

- Woensdag, Game Night: gratis meespelen met darts, beerpong, XXL Jenga, borrelkrokodil, sjoelen, dobbelen, bord- en kaartspellen. De boksbal is tegen betaling.
- Donderdag, Studentenavond: 3 Stëlz voor € 10. Eén keer per maand International Student Night.
- International Student Night (Engels: ${u}/international-student-night): één keer per maand op donderdag, 19:00 tot 02:00. Gratis entree, internationale muziek, 3 Stëlz voor € 10 en een pitcher bier voor € 10.
- Vrijdag en zaterdag: elke week een ander programma met DJ's, thema's en acties. Zie het weekprogramma: ${u}/agenda
- Zondag: alleen open bij een PSV-wedstrijd.

## Sport

- Iedere PSV-wedstrijd live, verder vooral voetbal.
- 11 schermen: binnen 7 schermen en 2 XXL-schermen, buiten 2 schermen op het terras.
- Overdekt en verwarmd terras met schermen.

## Praktisch

- Kluisjes in de zaak, € 2 per kluisje.

## Groepen en arrangementen

- Het cafeetje op de eerste verdieping: besloten ruimte voor 20 tot 60 personen. Geen zaalhuur, alleen een minimale barbesteding van € 600, vooraf betaald als dranktegoed. Met DJ-booth, lichtshow, beamer en airco. Onbeperkt bier, fris en wijn € 12,50 p.p. per uur, inclusief mixdrankjes € 19,50 p.p. per uur (beide minimaal 4 uur). DJ bijboeken € 300, eigen DJ meenemen kan (€ 150 voor de apparatuur).
- VIP-tafel: € 200 voor 4 tot 6 personen, met een fles sterke drank, een fles fris en een fles bubbels.
- Vriendenarrangement: € 400 voor minimaal 10 personen, met 100 consumpties en een fles shotjes. Elke extra persoon € 35, inclusief 10 extra consumpties.
- Vrijgezellenfeest: gratis aanmelden. Met een shout-out van de DJ, en de vrijgezel draait één keer gratis aan het rad (altijd prijs).
- Buffet: via De Buffetten Boer, vanaf € 20,50 p.p., in overleg. Costa vraagt € 100 voor de verzorging.
- Sporttafel: € 60 voor maximaal 4 personen, inclusief 15 consumptiemunten.
- Bier & Pizza: € 19,50 p.p. voor een pizza van Pietza uit de houtoven en een halve liter bier. Pizza kan tot 22:00.
- Heel Costa afhuren: op aanvraag.
- Studentenverenigingen en sportteams: vier het feest van je vereniging bij Costa of kom met het hele team. Costa als vaste stamkroeg kan, met sponsoring in de vorm van ledenkorting; neem contact op: ${u}/contact
- Annuleren kan tot 7 dagen van tevoren.
- Aanvragen: ${u}/groepen
${events.length ? `\n## Events\n\n${events.join('\n')}\n` : ''}
## Pagina's

- [Home](${u}/): wie we zijn en wat er deze week gebeurt
- [Agenda](${u}/agenda): weekprogramma, vaste avonden en openingstijden
- [International Student Night](${u}/international-student-night): maandelijkse internationale studentenavond (Engelstalig)
- [Groepen](${u}/groepen): het cafeetje, arrangementen, prijzen en veelgestelde vragen
- [Vrijgezellen](${u}/vrijgezellen): vrijgezellenfeest bij Costa, aanmelden en wat je krijgt
- [Tickets](${u}/tickets): tickets voor events
- [Over Costa](${u}/over): het verhaal en de awards
- [Werken bij](${u}/werken-bij): vacatures voor barpersoneel, runners en shiftmanagers
- [Contact](${u}/contact): e-mail en adres
`;

  return new Response(tekst, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
