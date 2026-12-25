// Kisten für die Auswahl: gleicher Bau, andere Werkstoffe. Namen, Preise und Chancen stehen in KISTEN (balance.js).
import * as THREE from '../lib/three.module.min.js';
import { M, mat, glut, bemalt, einmal, werkzeug, sternform } from './werkzeug.js';
import './legenden.js'; // malt Gravur, Streifen und Sternenhimmel
import './designs.js';
import { foto } from './foto.js';

const STOFFE = {
  holz: () => ({ wand: bemalt('maserung', { farbe: 0xb98350, rau: 0.72 }), band: mat(0x4b5058, 0.7, 0.42), schloss: M.stahl }),
  jahrmarkt: () => ({ wand: bemalt('eimer', { rau: 0.4 }), band: M.gold, schloss: M.gold, zier: M.gold }),
  automatik: () => ({ wand: bemalt('tarn', { rau: 0.75 }), band: mat(0x2f353b, 0.6, 0.45), schloss: M.stahl, zier: M.weiss }),
  gold: () => ({ wand: bemalt('gravur', { farbe: 0xffc238, metall: 1, rau: 0.2 }), band: mat(0x9c1220, 0.3, 0.28), schloss: M.rubin, zier: M.rubin }),
  diamant: () => ({ wand: mat(0x7fd6ff, 0.2, 0.05, { transparent: true, opacity: 0.86, emissive: 0x0f5fa8, emissiveIntensity: 0.45, flatShading: true }), band: M.chrom, schloss: M.chrom, kristall: mat(0xc8f2ff, 0.1, 0.05, { emissive: 0x2f9fe0, emissiveIntensity: 0.4, flatShading: true }) }),
  legenden: () => ({ wand: bemalt('galaxie', { metall: 0.25, rau: 0.22, leuchtbild: 'galaxie', staerke: 0.75 }), band: M.gold, schloss: glut(0xffc23a, 1.3), zier: M.gold }),
};
export function kistenModell(id) {
  const S = einmal(`kiste ${id}`, STOFFE[id]), g = new THREE.Group(), w = werkzeug(g), B = 0.42, T = 0.23;
  w.klotz(S.wand, B, 0.125, T, 0, 0.0625, 0, 0.006); w.klotz(S.wand, B + 0.012, 0.045, T + 0.012, 0, 0.15, 0, 0.014); w.klotz(S.band, B + 0.018, 0.008, T + 0.018, 0, 0.126, 0, 0.003);
  for (const x of [-0.135, 0.135]) { w.klotz(S.band, 0.032, 0.13, T + 0.014, x, 0.063, 0, 0.004); w.klotz(S.band, 0.032, 0.052, T + 0.026, x, 0.151, 0, 0.012); }
  for (const x of [-1, 1]) for (const z of [-1, 1]) w.klotz(S.band, 0.026, 0.03, 0.026, x * (B / 2 - 0.009), 0.014, z * (T / 2 - 0.009), 0.004);
  w.klotz(S.band, 0.062, 0.058, 0.012, 0, 0.128, T / 2 + 0.008, 0.006); w.klotz(S.schloss, 0.036, 0.036, 0.012, 0, 0.122, T / 2 + 0.016, 0.008); w.box(M.schwarz, 0.007, 0.014, 0.002, 0, 0.12, T / 2 + 0.0225);
  if (S.zier) for (const x of [-0.068, 0.068]) w.platte(S.zier, sternform(0.026, 0.0108), 0.006, x, 0.06, T / 2 + 0.002);
  if (S.kristall) for (const [x, z, h, r, k] of [[-0.02, 0, 0.075, 0.017, 0.12], [0.03, 0.02, 0.055, 0.014, -0.3], [-0.06, 0.02, 0.045, 0.012, 0.42], [0.012, -0.04, 0.05, 0.013, 0.1], [0.07, -0.01, 0.034, 0.01, -0.5]]) { const a = [x, 0.165, z], m = [x - k * h * 0.6, 0.165 + h * 0.62, z], e = [x - k * h, 0.165 + h, z]; w.stab(S.kristall, r, a, m, r * 0.92, 6); w.stab(S.kristall, r * 0.92, m, e, 0, 6); }
  return g;
}
export const kistenBild = (id) => foto(`kiste ${id}`, () => kistenModell(id), { blick: [1.1, 1, 2.6] });
