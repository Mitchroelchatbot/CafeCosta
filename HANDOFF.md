# Handoff: website Café Costa

Overdracht naar een nieuw Claude-account. Lees dit eerst, daarna `FACTSHEET.md` en `README.md`.

## Startprompt voor het nieuwe account

> Je werkt aan de nieuwe website van Café Costa (feestcafé, Stratumseind 31, Eindhoven).
> Repo: `mitchroelchatbot/cafecosta`, branch `claude/website-building-requirements-b48u46`.
> Lees eerst `HANDOFF.md`, dan `FACTSHEET.md` en `README.md`. Werk alleen op die branch,
> commit en push daar, en maak geen pull request tenzij ik erom vraag.

## Het project in het kort

- Nieuwe site voor cafecosta.nl, ter vervanging van de oude WordPress-site.
- **Stack:** Astro 5 (statisch, `trailingSlash: 'never'`), Tailwind CSS v4 via `@tailwindcss/vite`,
  `astro:assets` voor WebP, fonts Anton (koppen) en Inter Variable (tekst).
- **Hosting:** Netlify (`netlify.toml`: redirects, security- en cache-headers).
- **Lokaal:** `npm install`, `npm run dev`, `npm run build`, `npx astro preview`.
- **Stand:** alle pagina's staan, de teksten zijn herschreven op basis van de factsheet, en de
  site bouwt zonder fouten. Nog niet live: DNS wijst nog naar de oude site.

## Harde regels

1. **`FACTSHEET.md` is de enige bron.** Elke prijs, tijd, capaciteit, naam en claim moet daarin
   staan. Staat het er niet in, dan komt het niet op de site. Verzin niets. Nieuwe feiten van de
   eigenaar eerst in de factsheet zetten, dan pas op de site.
2. **"Expliciet NIET op de site" (factsheet §2)** geldt overal, ook in alt-teksten, meta,
   OG-tags, JSON-LD, de lichtkrant en bestandsnamen in tekst.
3. **Toon:**
   - Nederlands, je/jij, warm, feestelijk en enthousiast.
   - Formuleer vlot. Neem de zinnen uit de factsheet níet letterlijk over: dat vond de eigenaar
     amateuristisch. De feiten blijven, de formulering moet lopen.
   - Korte zinnen. Geen gestapelde superlatieven, geen zinnen in hoofdletters, niet meerdere
     uitroeptekens.
   - Hooguit één primaire knop per sectie, met wisselende knopteksten.
   - "Zet je avond vast" staat precies één keer op de site, als kop boven het aanvraagformulier.
   - Vrijdag en zaterdag krijgen geen vaste naam: "the place to be", met elke week een ander
     programma.
   - Awards: "Meermaals winnaar van de Party Awards en de Nightlife Awards", zonder aantal.
   - Geschiedenis: alleen "sinds 2002". Geen eigenaren, geen film, geen teamgrootte.
4. **Opmaak:**
   - H1 maximaal ±3,5rem, H2 maximaal ±2,25rem, regellengte maximaal 65ch. Enige uitzondering:
     de H1 op de homepage (`.display-home`, tot ±8,5rem), op verzoek van de eigenaar.
   - Mobile-first: check altijd 375px en desktop, zonder horizontale scroll.
   - Bij beperkte beweging (reduced motion) speelt de video niet en staat de lichtkrant stil.
5. **Contact:**
   - info@cafecosta.nl is het enige publieke contactkanaal, en klikbaar.
   - Geen telefoonnummer van Costa.
   - Geen chatbot noemen of beloven.
6. **Git:**
   - Alleen pushen naar de werkbranch.
   - Geen pull request zonder expliciete vraag.
   - Geen modelnamen in commits of in code.

## Structuur

| Pad | Wat |
|---|---|
| `FACTSHEET.md` | Enige bron van waarheid (van de eigenaar) |
| `src/data/site.ts` | Adres, e-mail, socials, routelink, openingstijden, Formspree-ID's, `formAttrs()` |
| `src/data/deze-week.json` | Weekposter: `poster`, `bronFileId` (sleutel voor de popup), `weekLabel` (alleen intern) |
| `src/data/weekprogramma.ts` | Eén bron voor de weekposter (src, alt en popup-sleutel) |
| `src/data/specials.json` + `specials.ts` | Events, zoals Oud & Nieuw. Verdwijnen na hun datum; `popup: true` toont een eenmalige popup |
| `src/data/tickets.json` | Ticketapp-embed (`shopEmbed`) en `shopUrl` (`https://shop.ticketapp.com/rqxfy`) |
| `src/components/Weekprogramma.astro` | De énige plek waar de weekposter getoond wordt (en later de Drive-koppeling komt) |
| `src/components/WeekPopup.astro` | Eenmalige popup: eerst een event, anders het weekprogramma. Niet op /tickets of de bedankpagina's |
| `src/components/PosterLightbox.astro` | Site-brede lightbox voor elke knop met `data-lightbox-src` |
| `src/components/FormVerborgen.astro` | Honeypot `_gotcha`, plus `form-name` bij de Netlify-terugval |
| `src/scripts/formulieren.ts` | Verstuurt formulieren via fetch, toont de bevestiging en controleert "minimaal 2 dagen" |
| `src/components/Openingstijden.astro`, `Socials.astro`, `Nav.astro`, `Footer.astro`, `Marquee.astro`, `Logo.astro` | Gedeelde onderdelen |
| `src/pages/` | `index`, `agenda`, `tickets`, `groepen`, `over`, `werken-bij`, `contact`, `privacy`, `voorwaarden`, `bedankt`, `gesolliciteerd` |
| `content/` | Oude contentdocumenten en bouwprompts (historie; **niet** leidend, de factsheet wel), plus `AUDIT-FACTSHEET.md` |
| `public/` | Weekposter, eventposter, hero-video, OG-beelden, favicon |

**Groepen, in deze volgorde:**
1. Cafeetje op de eerste verdieping (hoofdproduct);
2. VIP-tafel;
3. Vriendenarrangement;
4. Vrijgezellenfeest;
5. Sporttafel;
6. Bier & Pizza;
7. Heel Costa;
8. aanvraagformulier;
9. FAQ.

## Terugkerend werk

- **Weekprogramma: gaat automatisch.**
  - De eigenaar zet de poster in de openbare Drive-map `19iSK2oGWS6-Eh9hx5Y6Aw6Ly6mAQrUWG` als
    `week <nr> post.png`.
  - De weekplanning (tekst) staat in één vast Word-document in de Costa-drive,
    "Costa Weekplanning" (ID `1DIpLCz4zOfcogZtw1LJvpIez06gkR0Mn`, gedeeld met "iedereen met de link"),
    met alle weken onder elkaar onder een kop "Week <nr>". Niet vervangen door een nieuw bestand,
    anders verandert de ID.
  - Bij elke build haalt `scripts/haal-weekposter.mjs` de poster van de huidige ISO-week op, en het stuk
    van die week uit de planning (uitgeschreven op /agenda, met Event-gegevens voor Google). Netlify
    bouwt elke maandag om 10:00 opnieuw (`netlify/functions/dagelijkse-build.mjs`, env `BUILD_HOOK_URL`).
    Bewust één keer per week: elke productie-build kost 15 Netlify-credits.
  - Geen datums of acties in de sitetekst.
- **PSV-wedstrijden: gaan automatisch.** Bij elke build haalt `scripts/haal-psv.mjs` de komende wedstrijden
  uit de gratis PSV-agendafeed (maak-agenda.nl, dezelfde als "Kalender inladen" op psv.nl) en zet ze in
  `src/data/psv-wedstrijden.json`. De eerstvolgende staat op de homepage (sportblok) en bij de events op
  /agenda, met Event-gegevens voor Google. Geen openingstijd erbij: die staat in het weekprogramma. Mislukt
  het ophalen, dan blijft de vorige stand staan.
- **Events:** toevoegen in `specials.json`. Met `ticketUrl: "/tickets"` verschijnt het event op
  /tickets met de shop eronder. Na het event toont /tickets vanzelf de lege staat.

## SEO en GEO

- **Structured data:** `Base.astro` (café + website, `@id` `https://cafecosta.nl/#costa`), `groepen.astro`
  (FAQ en arrangementen met prijzen) en `specials.ts` (events). Prijzen of FAQ gewijzigd? Dan werkt het
  vanzelf door, want het schema leest dezelfde data als de pagina.
- **Events:** vul bij een ticket `ticketNaam` in (bv. "All you can drink") en zet `gratisEntree: true`
  als de entree gratis is. Anders kan Google de ticketprijs als entreeprijs tonen.
- **`/llms.txt`:** feitenpagina voor AI-zoekmachines, gegenereerd door `src/pages/llms.txt.ts` uit de
  sitedata. Nieuwe feiten uit de factsheet die AI moet kennen, daar ook toevoegen.
- **Redirects:** elke pagina uit de oude WordPress-sitemap heeft een eigen doel in `netlify.toml`.
  Onbekende paden krijgen `404.astro`, geen doorverwijzing naar home.
- **Bij livegang:** Google Search Console en Bing Webmaster Tools koppelen, sitemap insturen, en het
  Google Bedrijfsprofiel gelijktrekken met de site.

## Open punten

- **Formspree:**
  - De ID's in `src/data/site.ts` (`FORMSPREE`) zijn nog leeg.
  - Zolang een ID leeg is, gebruikt dat formulier Netlify Forms. Zet dan in Netlify een
    e-mailnotificatie naar info@cafecosta.nl.
  - Uploads (foto's en cv bij sollicitaties) werken bij Formspree voor zover bekend alleen op een
    betaald plan, dus laat het sollicitatie-ID dan leeg.
- **Postcode:** bevestigd: 5611 EN (de oude site had ten onrechte 5611 ET).
- **Weekprogramma via Drive:** gebouwd en actief (build-script + wekelijkse build op maandag met
  `BUILD_HOOK_URL` in Netlify).
- **Formuliermeldingen:** Netlify Forms mailt nu naar mitch@cafecosta.nl (bewuste keuze). Later
  eventueel info@cafecosta.nl toevoegen. Foto's in sollicitaties worden in de browser verkleind.
- **Awards-blok:** wacht op beelden van de eigenaar.
- **Netlify:**
  - Het project "cafecosta" is gekoppeld aan de repo (cafecosta.netlify.app). Controleer dat de
    production branch de actuele werkbranch is.
  - Stappen: repo koppelen, build `npm run build` met publish `dist`, formuliernotificaties
    instellen, een build hook aanmaken en als `BUILD_HOOK_URL` zetten (wekelijkse build voor de
    weekposter), en de Ticketapp-shop testen op een echte telefoon. Pas daarna DNS omzetten.
- **TikTok-URL:** gecontroleerd, klopt.
- **Formulering ter controle:**
  - "Ook voor de andere grote voetbalwedstrijden zit je hier goed" voor "verder vooral voetbal".

## Wat níet meeverhuist met het account

Dit hoorde bij het oude Claude-account en moet in het nieuwe account opnieuw worden ingesteld:

- **GitHub-toegang** tot `mitchroelchatbot/cafecosta`.
- **Google Drive-connector.** De factsheet staat in de Drive-map "#1 Costa". De weekposters staan
  in Drive-map `19iSK2oGWS6-Eh9hx5Y6Aw6Ly6mAQrUWG`; die moet gedeeld zijn met het Google-account
  van de nieuwe connector.
- **Netlify-connector.**
- **De wekelijkse routine** (maandag 08:48, Europe/Amsterdam) is niet meer nodig: de site haalt
  de poster nu zelf uit Drive. Zet de oude routine uit.
- **Cloud-omgeving.** Het proxybeleid blokkeert cafecosta.nl en shop.ticketapp.com; voeg die
  hosts toe aan het netwerkbeleid als je ze moet ophalen.

## Historie (laatste commits)

- `Teksten vlotter en enthousiaster geformuleerd`
- `9fee9e2` Teksten herschreven op basis van FACTSHEET.md
- `36e60db` Opmaak rustiger: kleinere koppen, leesbare regellengte, kalmere animatie
- `28320c4` Ticketshop gekoppeld: Ticketapp-embed op /tickets
- `cf3569f` Weekupdate wk 48, oud & nieuw-popup en een Tickets-tabblad
- Daarvoor: de redesign "strak festival-editorial", de vrijgezellen-editie, lightboxes en de
  eerste build.
