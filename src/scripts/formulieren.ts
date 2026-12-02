// Verstuurt elk formulier met data-formulier op de achtergrond (Formspree of Netlify)
// en toont daarna de vaste bevestiging. Zonder JavaScript werkt het formulier gewoon
// als normaal HTML-formulier (dan volgt de bedankpagina).

const BEVESTIGING = 'Dank je! We nemen zo snel mogelijk contact met je op.';
const FOUT = 'Versturen lukte niet. Probeer het nog eens, of mail ons op info@cafecosta.nl.';

document.querySelectorAll<HTMLFormElement>('form[data-formulier]').forEach((form) => {
  const melding = form.querySelector<HTMLElement>('[data-form-melding]');
  const knop = form.querySelector<HTMLButtonElement>('button[type="submit"]');

  const toon = (tekst: string, fout: boolean) => {
    if (!melding) return;
    melding.textContent = tekst;
    melding.className = fout
      ? 'border border-magenta-hot bg-magenta/15 p-4 text-sm font-semibold'
      : 'hidden';
  };

  // Groep checkboxen met een minimum (bv. minimaal 2 beschikbare dagen)
  const groepen = form.querySelectorAll<HTMLFieldSetElement>('fieldset[data-min-aangevinkt]');
  const controleerGroepen = () => {
    let ok = true;
    groepen.forEach((fs) => {
      const min = Number(fs.dataset.minAangevinkt);
      const boxes = fs.querySelectorAll<HTMLInputElement>('input[type="checkbox"]');
      const aantal = [...boxes].filter((b) => b.checked).length;
      const eerste = boxes[0];
      if (!eerste) return;
      eerste.setCustomValidity(aantal >= min ? '' : fs.dataset.melding || `Kies er minimaal ${min}.`);
      if (aantal < min) ok = false;
    });
    return ok;
  };
  groepen.forEach((fs) => fs.addEventListener('change', controleerGroepen));
  controleerGroepen();

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!controleerGroepen() || !form.checkValidity()) {
      form.reportValidity();
      return;
    }
    if (knop) {
      knop.disabled = true;
      knop.dataset.tekst = knop.textContent ?? '';
      knop.textContent = 'Bezig met versturen…';
    }
    try {
      const res = await fetch(form.action, {
        method: 'POST',
        body: new FormData(form),
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) throw new Error(String(res.status));
      const bedankt = document.createElement('div');
      bedankt.setAttribute('role', 'status');
      bedankt.tabIndex = -1;
      bedankt.className = 'border-2 border-magenta-hot p-6 sm:p-8';
      bedankt.innerHTML = '<p class="display display-md"></p>';
      (bedankt.firstElementChild as HTMLElement).textContent = BEVESTIGING;
      form.replaceWith(bedankt);
      bedankt.focus();
    } catch {
      toon(FOUT, true);
      if (knop) {
        knop.disabled = false;
        knop.textContent = knop.dataset.tekst ?? 'Versturen';
      }
    }
  });
});
