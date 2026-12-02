// Verstuurt elk formulier met data-formulier op de achtergrond (Formspree of Netlify)
// en toont daarna de vaste bevestiging. Zonder JavaScript werkt het formulier gewoon
// als normaal HTML-formulier (dan volgt de bedankpagina).

const BEVESTIGING = 'Dank je! We nemen zo snel mogelijk contact met je op.';

// Foto's worden vóór het versturen in de browser verkleind (max. 1600 px, JPG): een telefoonfoto
// van 3-8 MB wordt zo ±200-400 kB. Dat spaart de maandelijkse uploadruimte van de formulierdienst.
const FOTO_MAX_PX = 1600;
const FOTO_KWALITEIT = 0.8;
const FOTO_VERKLEIN_VANAF = 400 * 1024;

async function verkleinFoto(bestand: File): Promise<File> {
  if (!bestand.type.startsWith('image/') || bestand.type === 'image/gif' || bestand.size <= FOTO_VERKLEIN_VANAF) {
    return bestand;
  }
  try {
    const beeld = await createImageBitmap(bestand, { imageOrientation: 'from-image' });
    const schaal = Math.min(1, FOTO_MAX_PX / Math.max(beeld.width, beeld.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(beeld.width * schaal);
    canvas.height = Math.round(beeld.height * schaal);
    const ctx = canvas.getContext('2d');
    if (!ctx) return bestand;
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(beeld, 0, 0, canvas.width, canvas.height);
    beeld.close();
    const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, 'image/jpeg', FOTO_KWALITEIT));
    if (!blob || blob.size >= bestand.size) return bestand;
    const naam = bestand.name.replace(/\.[^.]+$/, '') + '.jpg';
    return new File([blob], naam, { type: 'image/jpeg', lastModified: Date.now() });
  } catch {
    // Formaat dat de browser niet kan tekenen (bv. HEIC buiten Safari): origineel versturen
    return bestand;
  }
}

/** FormData van het formulier, met verkleinde foto's. */
async function formulierData(form: HTMLFormElement): Promise<FormData> {
  const data = new FormData(form);
  const velden = form.querySelectorAll<HTMLInputElement>('input[type="file"][accept^="image"]');
  for (const veld of velden) {
    const bestanden = [...(veld.files ?? [])];
    if (!bestanden.length) continue;
    data.delete(veld.name);
    for (const b of bestanden) data.append(veld.name, await verkleinFoto(b));
  }
  return data;
}
const FOUT = 'Versturen lukte niet. Probeer het nog eens, of mail ons op info@cafecosta.nl.';

// Datumvelden: geen datum in het verleden kiezen (bepaald in de browser, de site is statisch)
const vandaag = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Amsterdam' }).format(new Date());
document.querySelectorAll<HTMLInputElement>('form[data-formulier] input[type="date"]').forEach((veld) => {
  veld.min = vandaag;
});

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
        body: await formulierData(form),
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
