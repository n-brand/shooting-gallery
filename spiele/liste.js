// Spiele, die spiel.html laden kann. Ein weiteres Spiel: Ordner mit info.js und spiel.js anlegen, hier eintragen.
export const SPIELE = [
  'schiessstand',
];
export const ladeInfo = async (id) => ({ id, ...(await import(`./${id}/info.js`)).default });
export const ladeSpiel = (id) => import(`./${id}/spiel.js`);
