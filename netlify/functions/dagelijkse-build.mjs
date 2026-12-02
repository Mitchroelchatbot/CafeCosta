// Netlify Scheduled Function: start elke nacht een nieuwe build.
// Bij die build haalt scripts/haal-weekposter.mjs de poster van de nieuwe week uit Google Drive,
// en verdwijnen verlopen events (specials.json) van de site.
//
// Instellen in Netlify (eenmalig):
// 1. Site configuration → Build & deploy → Build hooks → "Add build hook" (branch: de live-branch).
// 2. Site configuration → Environment variables → BUILD_HOOK_URL = de URL van die hook.

export default async () => {
  const hook = process.env.BUILD_HOOK_URL;
  if (!hook) {
    console.log('BUILD_HOOK_URL ontbreekt; geen build gestart.');
    return new Response('BUILD_HOOK_URL ontbreekt', { status: 200 });
  }
  const res = await fetch(hook, { method: 'POST', body: '{}' });
  console.log(`Build hook aangeroepen: HTTP ${res.status}`);
  return new Response(`build hook: ${res.status}`);
};

// 04:30 UTC = 05:30 (winter) of 06:30 (zomer) in Nederland: na sluitingstijd, ruim vóór openingstijd.
export const config = { schedule: '30 4 * * *' };
