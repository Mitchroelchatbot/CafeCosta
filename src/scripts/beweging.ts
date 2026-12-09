// Beweging bij het scrollen, site-breed. Werkt op de bestaande opmaak, dus pagina's hoeven niets te markeren:
// 1. Koppen, tekst, foto's, knoppen, lijstregels en formuliervelden schuiven zacht in beeld (foto's met een korte
//    onthulling). Op elke pagina behalve de homepage schuift ook de paginakop in bij het openen.
// 2. Achtergrondfoto's van secties bewegen iets trager mee dan de pagina (lichte parallax).
// 3. Losse getallen in een <dd> (zoals de schermen op de homepage) tellen op vanaf 0.
// 4. Een dun magenta balkje bovenin laat zien hoe ver je op de pagina bent.
// Niets hiervan gebeurt bij beperkte beweging (reduced motion) of zonder JavaScript: dan staat alles gewoon stil in beeld.

const rustig = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (!rustig && 'IntersectionObserver' in window) {
  const main = document.querySelector('main');
  if (main) start(main);
}

function start(main: HTMLElement) {
  const secties = Array.from(main.querySelectorAll<HTMLElement>(':scope > section'));

  // ── 1. Inschuiven ──
  const DOELEN =
    'h1, h2, h3, .eyebrow, p, ul, ol, dl, table, form, details, figure, img, video, .btn-primary, .btn-secondary, .ruimte-foto';
  // Lijsten en formulieren bewegen per regel of veld, zodat er meer gebeurt dan één blok dat inschuift
  const PER_ONDERDEEL = 'ul, ol, dl, form';
  // Een openingsbeeld met video of foto over de hele sectie (de homepage) blijft stil bij het laden:
  // daar moet het grootste beeld meteen staan. Op de andere pagina's schuift de kop bij het openen in.
  const isBeeldHero = (sectie: HTMLElement) =>
    !!sectie.querySelector(':scope > video, :scope > img, :scope > picture');
  const kandidaten: HTMLElement[] = [];
  secties.forEach((sectie, i) => {
    if (i === 0 && isBeeldHero(sectie)) return;
    for (const el of sectie.querySelectorAll<HTMLElement>(DOELEN)) {
      if (el.closest('dialog, [role="dialog"]')) continue;
      // Achtergrondfoto's (absoluut over de hele sectie) krijgen parallax, geen inschuif
      if (getComputedStyle(el).position === 'absolute') continue;
      // Alleen het buitenste blok: een <p> in een al bewegende <details> beweegt mee
      const ouder = el.parentElement?.closest<HTMLElement>(DOELEN);
      if (ouder && sectie.contains(ouder)) continue;
      if (el.matches(PER_ONDERDEEL) && el.children.length > 1) {
        for (const kind of Array.from(el.children) as HTMLElement[]) {
          if (kind.matches('input[type="hidden"], script, template') || kind.hidden) continue;
          if (getComputedStyle(kind).display === 'none' || getComputedStyle(kind).position === 'absolute') continue;
          kandidaten.push(kind);
        }
      } else {
        kandidaten.push(el);
      }
    }
  });

  // Wat bij het laden al in beeld staat: in de eerste sectie schuift het meteen zacht in (de paginakop),
  // verderop blijft het staan (geen knipperen bij terugspringen naar een anker)
  const hoogte = window.innerHeight;
  const eerste = secties[0];
  const teOnthullen = kandidaten.filter(
    (el) => el.getBoundingClientRect().top > hoogte * 0.92 || (eerste && eerste.contains(el)),
  );
  for (const el of teOnthullen) {
    el.classList.add(isFoto(el) ? 'beweeg-foto' : 'beweeg-in');
  }

  const inschuif = new IntersectionObserver(
    (entries) => {
      const zichtbaar = entries.filter((e) => e.isIntersecting).map((e) => e.target as HTMLElement);
      zichtbaar
        .sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top || a.getBoundingClientRect().left - b.getBoundingClientRect().left)
        .forEach((el, i) => {
          const wacht = Math.min(i, 8) * 70;
          el.style.transitionDelay = `${wacht}ms`;
          el.classList.add('is-in');
          // Daarna alle animatieklassen weer weg, zodat hover-effecten van de pagina zelf gewoon werken
          window.setTimeout(() => {
            el.classList.remove('beweeg-in', 'beweeg-foto', 'is-in');
            el.style.transitionDelay = '';
          }, 1200 + wacht);
          inschuif.unobserve(el);
        });
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.05 },
  );
  // Eén frame wachten zodat de beginstand er staat voordat de eerste elementen inschuiven
  requestAnimationFrame(() => teOnthullen.forEach((el) => inschuif.observe(el)));

  // ── 3. Tellers ──
  const tellers = Array.from(main.querySelectorAll<HTMLElement>('dd')).filter((dd) => /^\d{1,4}$/.test(dd.textContent?.trim() ?? ''));
  const teller = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        teller.unobserve(e.target);
        telOp(e.target as HTMLElement);
      }
    },
    { threshold: 0.6 },
  );
  tellers.forEach((dd) => {
    dd.setAttribute('aria-label', dd.textContent!.trim()); // schermlezers horen meteen het eindgetal
    teller.observe(dd);
  });

  // ── 2. Parallax op achtergrondfoto's en de hero-video ──
  // Niet bij secties die over de fotosectie erboven heen vloeien (.naad-boven): hun foto vervaagt aan de
  // bovenkant via een mask, en een verschoven/vergrote foto zou die vervaging boven de sectie laten vallen
  const lagen = secties
    .filter((sectie) => !sectie.classList.contains('naad-boven'))
    .map((sectie) => ({ sectie, beeld: sectie.querySelector<HTMLElement>(':scope > img, :scope > picture > img, :scope > video') }))
    .filter((l): l is { sectie: HTMLElement; beeld: HTMLElement } => !!l.beeld && getComputedStyle(l.beeld).position === 'absolute');
  lagen.forEach((l) => l.beeld.classList.add('beweeg-parallax'));

  // ── 4. Voortgangsbalkje ──
  const balk = document.createElement('div');
  balk.className = 'scroll-balk';
  balk.setAttribute('aria-hidden', 'true');
  document.body.appendChild(balk);

  let gepland = false;
  const teken = () => {
    gepland = false;
    const vh = window.innerHeight;
    // Op mobiel minder uitslag: rustiger en zuiniger
    const uitslag = window.innerWidth < 768 ? 0.06 : 0.1;
    for (const { sectie, beeld } of lagen) {
      const r = sectie.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) continue;
      // -1 als de sectie onderin binnenkomt, +1 als hij bovenin verdwijnt
      const voortgang = (vh - r.top) / (vh + r.height) * 2 - 1;
      beeld.style.transform = `translate3d(0, ${(voortgang * uitslag * r.height).toFixed(1)}px, 0) scale(${1 + uitslag * 2})`;
    }
    const max = document.documentElement.scrollHeight - vh;
    balk.style.transform = `scaleX(${max > 0 ? Math.min(1, window.scrollY / max) : 0})`;
  };
  const plan = () => {
    if (!gepland) {
      gepland = true;
      requestAnimationFrame(teken);
    }
  };
  window.addEventListener('scroll', plan, { passive: true });
  window.addEventListener('resize', plan, { passive: true });
  teken();
}

function isFoto(el: HTMLElement) {
  return el.matches('img, video, figure, .ruimte-foto');
}

function telOp(dd: HTMLElement) {
  const doel = Number(dd.textContent!.trim());
  const duur = 900 + Math.min(doel, 50) * 10;
  const begin = performance.now();
  const stap = (nu: number) => {
    const t = Math.min(1, (nu - begin) / duur);
    const zacht = 1 - Math.pow(1 - t, 3);
    dd.textContent = String(Math.round(doel * zacht));
    if (t < 1) requestAnimationFrame(stap);
  };
  dd.textContent = '0';
  requestAnimationFrame(stap);
}
