// Netlify Scheduled Function: start één keer per week (maandag) een nieuwe build.
// Bewust wekelijks: elke productie-build kost Netlify-credits.
// Bij die build haalt scripts/haal-weekposter.mjs de poster van de nieuwe week uit Google Drive,
// haalt scripts/haal-psv.mjs de komende PSV-wedstrijden op, en verdwijnen verlopen events
// (specials.json) van de site.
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

// Maandag 09:00 UTC = 10:00 (winter) of 11:00 (zomer) in Nederland; Netlify rekent alleen in UTC.
// Zo staat de weekposter van de nieuwe week dan al in Drive.
export const config = { schedule: '0 9 * * 1' };
