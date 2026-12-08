/**
 * Het nette pad van een pagina, zoals bezoekers het zien: '/agenda', '/' voor home.
 * Nodig omdat Astro met build.format 'file' tijdens de build '/agenda.html' en '/index.html' geeft.
 */
export function netPad(pathname: string): string {
  return pathname.replace(/\.html$/, '').replace(/\/index$/, '').replace(/\/$/, '') || '/';
}
