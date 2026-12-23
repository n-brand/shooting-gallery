// Reihenfolge auf der Startseite. Ein Testspiel entfernen: Zeile hier löschen, Ordner löschen.
export const SPIELE = [
  'schiessstand',
  'zerstoerung',
  'werkstatt',
  'trickschuss',
  'parcours',
];
export const ladeInfo = async (id) => ({ id, ...(await import(`./${id}/info.js`)).default });
export const ladeSpiel = (id) => import(`./${id}/spiel.js`);
