import dezeWeek from './deze-week.json';

// Eén bron voor de weekposter (component Weekprogramma + popup).
export const WEEKPROGRAMMA = {
  src: dezeWeek.poster as string | null,
  alt: 'Het weekprogramma van Café Costa: per avond de DJ\'s, thema\'s en acties van deze week',
  /** alleen intern gebruikt, om de popup één keer per nieuwe poster te tonen */
  sleutel: (dezeWeek.bronFileId || dezeWeek.weekLabel || 'onbekend') as string,
};
