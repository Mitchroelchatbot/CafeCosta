# Website Café Costa — cafecosta.nl

Statische site gebouwd met [Astro](https://astro.build) + Tailwind CSS, gehost op Netlify.
De bronteksten staan in `content/` (de vier contentdocumenten + BOUWPROMPT.md).

## Bron van alle teksten: FACTSHEET.md

Elk feit op de site (prijs, tijd, capaciteit, naam, claim) komt uit **`FACTSHEET.md`** in de root.
Staat iets daar niet in, dan komt het niet op de site. Centrale gegevens (adres, e-mail,
openingstijden, socials, formulier-ID's) staan in `src/data/site.ts`.

## Wekelijkse update

Het weekprogramma staat op één plek: de component `src/components/Weekprogramma.astro`
(bron: `src/data/deze-week.json`).

**Automatisch uit Google Drive.** Bij elke build (`npm run build`) haalt
`scripts/haal-weekposter.mjs` de poster van de huidige ISO-week uit de openbare Drive-map
`19iSK2oGWS6-Eh9hx5Y6Aw6Ly6mAQrUWG`: het afbeeldingsbestand met "week &lt;nr&gt;" en "post" in de naam
(bv. `week 49 post.png`). Het script schrijft `public/deze-week/programma.jpg` en zet de Drive-ID als
`bronFileId` in `deze-week.json` (dan verschijnt de popup opnieuw). Staat de poster van deze week er
niet, of is Drive onbereikbaar, dan blijft de vorige poster staan en gaat de build gewoon door.

- Netlify bouwt elke maandag om 09:00 UTC (10:00 NL) opnieuw via `netlify/functions/dagelijkse-build.mjs`.
  Eenmalig instellen: een build hook aanmaken en die URL als omgevingsvariabele `BUILD_HOOK_URL` zetten.
- Alleen de poster ophalen, zonder build: `npm run weekposter`. Andere week testen:
  `WEEKPOSTER_WEEK=50 npm run weekposter`.
- Handmatig kan ook nog: vervang `programma.jpg` (zelfde naam), zet een nieuwe `bronFileId`, commit en push.

**Uitgeschreven weekprogramma (vindbaar in Google).** Hetzelfde script leest ook de weekplanning van de
eigenaar: het vaste Word-document `Costa Weekplanning` in de Costa-drive (gedeeld met "iedereen met de link",
ID in `PLANNING_ID` bovenin het script), met alle weken onder elkaar. Is `PLANNING_ID` leeg, dan zoekt het
script in de postermap naar een bestand met "planning" of "tekst" in de naam. Elke week staat onder een kop met "Week <nr>",
met per dag één regel: `Woe 16-12 21:00 PSV - Vitesse (KNVB Beker) open 18:00`. Het script neemt alleen
het stuk van de huidige week, controleert dat elke datum in die week valt, en zet het per dag op /agenda
(component `WeekprogrammaTekst.astro`, met Event-gegevens voor Google). Geen planning van deze week = geen
tekst, alleen de poster. Testen: `WEEKPOSTER_WEEK=51 WEEKTEKST_BESTAND=pad/naar/planning.docx npm run weekposter`.

Geen datums of acties in de sitetekst: de poster is de bron.
Events (zoals Oud & Nieuw) staan in `src/data/specials.json`.

## Lokaal draaien

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # productie-build naar dist/
```

## Tickets & specials

- **Events/specials** staan in `src/data/specials.json` (titel, datum, tekst, poster, line-up, details, `ticketUrl`).
  Ze verschijnen op `/agenda` en — als ze een `ticketUrl` hebben — op `/tickets`, en verdwijnen vanzelf na hun datum.
- **`popup: true`** bij een special = die poster verschijnt eenmalig als popup bij het openen van de site
  (gaat vóór de weekprogramma-popup), tot en met de dag van het event. Nooit meer dan één popup per bezoek,
  en nooit op `/tickets`.
- **De ticketshop zelf** koppel je in `src/data/tickets.json`: plak de embedcode van de ticketprovider in
  `shopEmbed`, of zet een directe shoplink in `shopUrl`. Zolang beide leeg zijn toont `/tickets` een
  "wordt gekoppeld"-melding — **niet live zetten zo.**

## Formulieren (Formspree → info@cafecosta.nl)

Drie formulieren: `groepen` (/groepen), `sollicitatie` (/werken-bij, met foto-uploads) en `contact` (/contact).
Alle drie met honeypot `_gotcha` en de bevestiging "Dank je! We nemen zo snel mogelijk contact met je op."

1. Maak in Formspree per formulier een form aan dat naar info@cafecosta.nl mailt.
2. Zet de ID's (het stuk na `https://formspree.io/f/`) in `FORMSPREE` in `src/data/site.ts`.
3. Een leeg ID = dat formulier valt terug op **Netlify Forms**, zodat het altijd werkt.
   Stel dan in Netlify (Forms → Notifications) een e-mailnotificatie naar info@cafecosta.nl in.
4. Bestandsuploads (sollicitatie) werken bij Formspree alleen op een betaald plan. Op het gratis plan:
   laat het `sollicitatie`-ID leeg, dan regelt Netlify Forms de uploads.

De privacyverklaring noemt automatisch de juiste verwerker (Formspree, Netlify of beide).

## Nog openstaand (content)

- [ ] Ronde kleurensticker als webbestand (`costa-logo-web.png`) → nu alleen de wordmark uit het .ai-bestand (TODO in `src/components/Logo.astro`)
- [x] Foto's besloten ruimte in vol bedrijf → vervangen max. 2 van de huidige lege-ruimte-foto's (TODO in `src/pages/groepen.astro`)
- [ ] Foto van een volle VIP-tafel met flessen → VIP-sectie op `/groepen` heeft nog geen beeld
- [ ] Liggende (16:9) dagposters voor donderdag/vrijdag/zaterdag → nu tekstblokken zonder beeld
- [x] TikTok-URL gecontroleerd (Instagram/Facebook/TikTok kloppen)
- [ ] Exacte logokleuren samplen zodra `costa-logo-web.png` er is (TODO in `src/styles/global.css`)
- [ ] Drie Google-reviewquotes voor de homepage (optioneel)

## Lanceervolgorde (uit BOUWPROMPT.md §9)

1. Deploy naar Netlify preview-URL — bestaande site/DNS nog niet aanraken
2. Testronde op een echte telefoon: alle pagina's, beide formulieren met proefinzending, redirects
3. Pas na geslaagde proefboeking: domein cafecosta.nl omzetten naar Netlify
4. Na livegang: /tickets-redirect checken, Google Search Console aanmelden met `https://cafecosta.nl/sitemap-index.xml`

Statistieken: er wordt nu niets gemeten. Komt er analytics bij, pas dan eerst `src/pages/privacy.astro` aan.
