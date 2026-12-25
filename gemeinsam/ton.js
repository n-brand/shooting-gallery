// Alle Töne werden hier berechnet, es gibt keine Tondateien.
import { stand, einstellen } from './speicher.js';
let A = null, aus = null, rausch = null;

// Hier hängt sich die Musik ein: laut() bei Schüssen, wechsel() bei neuer Lautstärke
export const lauscher = { laut: null, wechsel: null };
let geklickt = false;
if (globalThis.document) {
  for (const n of ['pointerdown', 'keydown']) addEventListener(n, (ev) => { if (ev.isTrusted) { geklickt = true; kontext(); } }, true);
  // Tab im Hintergrund: Effekte und Musik halten an
  document.addEventListener('visibilitychange', () => { if (A) document.hidden ? A.suspend() : A.resume(); });
}
function aufbauen(neu) {
  A = neu; aus = A.createDynamicsCompressor(); aus.threshold.value = -14; aus.ratio.value = 5;
  const g = A.createGain(); g.gain.value = 0.9; aus.connect(g); g.connect(A.destination);
  rausch = A.createBuffer(1, A.sampleRate, A.sampleRate); const d = rausch.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
// Gemeinsamer Audio-Kontext, erst nach dem ersten echten Klick oder Tastendruck
export function kontext() {
  if (!geklickt) return null;
  try { if (!A) aufbauen(new AudioContext()); if (A.state === 'suspended' && !document.hidden) A.resume(); return A; } catch { return null; }
}
const bereit = () => !stand.stumm && stand.ton > 0 && !document.hidden && !!kontext();
function rauschen(v, dauer, f1, f2, { art = 'lowpass', q = 0.7, nach = 0, tempo = 1 } = {}) {
  const t = A.currentTime + nach, s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain();
  s.buffer = rausch; s.loop = true; s.playbackRate.value = tempo; f.type = art; f.Q.value = q;
  f.frequency.setValueAtTime(f1, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dauer);
  g.gain.setValueAtTime(v * stand.ton, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dauer);
  s.connect(f); f.connect(g); g.connect(aus); s.start(t, Math.random() * 0.8); s.stop(t + dauer + 0.02);
}
function klang(v, dauer, f1, f2 = f1, { form = 'sine', nach = 0 } = {}) {
  const t = A.currentTime + nach, o = A.createOscillator(), g = A.createGain(); o.type = form;
  o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dauer);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v * stand.ton, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0008, t + dauer);
  o.connect(g); g.connect(aus); o.start(t); o.stop(t + dauer + 0.02);
}

const TOENE = {
  pistole() { rauschen(0.9, 0.05, 9000, 3000, { art: 'highpass' }); rauschen(1.1, 0.2, 3600, 200); klang(0.9, 0.14, 190, 48); rauschen(0.12, 0.5, 900, 150, { nach: 0.05 }); },
  gedaempft() { rauschen(0.5, 0.09, 1500, 300); klang(0.3, 0.06, 160, 70); rauschen(0.2, 0.04, 3000, 2000, { art: 'bandpass', q: 4, nach: 0.05 }); },
  schrotflinte() { rauschen(1, 0.06, 7000, 2000, { art: 'highpass' }); rauschen(1.6, 0.38, 2400, 90); klang(1.3, 0.24, 130, 34); rauschen(0.25, 0.8, 700, 100, { nach: 0.08 }); rauschen(0.35, 0.05, 2600, 1800, { art: 'bandpass', q: 3, nach: 0.32 }); rauschen(0.4, 0.05, 1900, 2600, { art: 'bandpass', q: 3, nach: 0.45 }); },
  scharfschuetzengewehr() { rauschen(1.3, 0.05, 6000, 4000, { art: 'highpass' }); rauschen(1.6, 0.45, 4200, 120); klang(1.2, 0.26, 160, 30); rauschen(0.35, 1.5, 1100, 120, { nach: 0.1 }); rauschen(0.3, 0.05, 3200, 2400, { art: 'bandpass', q: 5, nach: 0.42 }); rauschen(0.3, 0.05, 2200, 3200, { art: 'bandpass', q: 5, nach: 0.6 }); },
  automatik() { rauschen(0.55, 0.03, 8000, 3000, { art: 'highpass' }); rauschen(0.75, 0.1, 3000, 220); klang(0.6, 0.075, 175, 55); },
  granatwerfer() { klang(1.4, 0.2, 240, 55); rauschen(0.7, 0.16, 900, 150); rauschen(0.3, 0.05, 1500, 1200, { art: 'bandpass', q: 4, nach: 0.35 }); },
  // Nachladen je Waffe: raus, rein, fertig
  raus_schrotflinte() { rauschen(0.3, 0.05, 1500, 900, { art: 'bandpass', q: 3 }); for (let i = 0; i < 3; i++) TOENE.patrone(0.22 + i * 0.27); }, rein_schrotflinte() { TOENE.patrone(0); TOENE.patrone(0.22); },
  patrone(nach = 0) { rauschen(0.35, 0.05, 900, 1700, { art: 'bandpass', q: 3, nach }); klang(0.22, 0.05, 210, 130, { nach: nach + 0.02 }); },
  fertig_schrotflinte() { rauschen(0.5, 0.06, 2600, 1700, { art: 'bandpass', q: 3 }); rauschen(0.55, 0.06, 1800, 2800, { art: 'bandpass', q: 3, nach: 0.13 }); klang(0.25, 0.06, 180, 110, { nach: 0.14 }); },
  raus_scharfschuetzengewehr() { rauschen(0.35, 0.05, 3400, 2500, { art: 'bandpass', q: 5 }); rauschen(0.3, 0.07, 1300, 700, { art: 'bandpass', q: 3, nach: 0.16 }); }, rein_scharfschuetzengewehr() { rauschen(0.45, 0.06, 1000, 1800, { art: 'bandpass', q: 3 }); klang(0.3, 0.07, 170, 100); },
  fertig_scharfschuetzengewehr() { rauschen(0.4, 0.05, 2300, 3400, { art: 'bandpass', q: 6 }); rauschen(0.45, 0.05, 3300, 2100, { art: 'bandpass', q: 6, nach: 0.17 }); klang(0.18, 0.12, 1250, 1180, { nach: 0.18 }); },
  raus_granatwerfer() { klang(0.3, 0.1, 150, 90); rauschen(0.35, 0.09, 1100, 600, { art: 'bandpass', q: 2 }); }, rein_granatwerfer() { for (let i = 0; i < 3; i++) { klang(0.35, 0.09, 190 - i * 8, 90, { nach: i * 0.17 }); rauschen(0.25, 0.05, 800, 500, { art: 'bandpass', q: 2, nach: i * 0.17 }); } },
  fertig_granatwerfer() { for (let i = 0; i < 6; i++) rauschen(0.2, 0.025, 2600, 2200, { art: 'bandpass', q: 7, nach: i * 0.035 }); klang(0.4, 0.09, 230, 110, { nach: 0.24 }); },
  // Zerstörung je Material
  bruch_holz() { for (let i = 0; i < 6; i++) { const n = Math.random() * 0.22; klang(0.3, 0.06, 260 + Math.random() * 320, 140, { form: 'triangle', nach: n }); rauschen(0.4, 0.05, 2600, 700, { nach: n }); } klang(0.5, 0.14, 130, 60); },
  bruch_stein() { rauschen(1, 0.4, 1500, 110); klang(0.7, 0.2, 105, 38); for (let i = 0; i < 6; i++) rauschen(0.3, 0.06, 900 + Math.random() * 900, 300, { nach: 0.08 + Math.random() * 0.4 }); },
  bruch_metall() { rauschen(0.6, 0.12, 4200, 900); klang(0.6, 0.18, 140, 55); for (let i = 0; i < 4; i++) { const f = 380 + Math.random() * 900; klang(0.16, 0.5, f, f * 0.97, { nach: Math.random() * 0.12 }); } },
  kauf() { rauschen(0.25, 0.04, 3000, 2200, { art: 'bandpass', q: 4 }); klang(0.18, 0.1, 1175, 1175, { nach: 0.06 }); klang(0.2, 0.3, 1760, 1760, { nach: 0.13 }); },
  explosion() { rauschen(2, 0.9, 1800, 40); klang(1.8, 0.6, 95, 24); rauschen(0.7, 0.1, 5000, 1500, { art: 'highpass' }); rauschen(0.4, 1.8, 500, 60, { nach: 0.15 }); },
  leer() { rauschen(0.3, 0.03, 3500, 2500, { art: 'bandpass', q: 6 }); },
  tick() { rauschen(0.7, 0.02, 3400, 2400, { art: 'bandpass', q: 4 }); klang(0.36, 0.024, 1250, 900, { form: 'triangle' }); }, // eine Karte zieht unter der Marke durch
  // Eigener Klang einer legendären Waffe, zusätzlich zum Schuss. toene stehen in legenden.js
  legende(liste) { for (const [v, dauer, f1, f2, form, nach] of liste) klang(v, dauer, f1, f2, { form, nach }); },
  magRaus() { rauschen(0.35, 0.06, 1800, 900, { art: 'bandpass', q: 3 }); }, magRein() { rauschen(0.45, 0.05, 1200, 2200, { art: 'bandpass', q: 3 }); klang(0.2, 0.05, 260, 150); },
  schlitten() { rauschen(0.35, 0.04, 2500, 3500, { art: 'bandpass', q: 4 }); rauschen(0.4, 0.04, 3500, 2000, { art: 'bandpass', q: 4, nach: 0.09 }); },
  metall() { const f = 700 + Math.random() * 500; klang(0.28, 0.35, f, f * 0.98); klang(0.2, 0.25, f * 2.76, f * 2.7); klang(0.12, 0.15, f * 5.4); rauschen(0.3, 0.03, 6000, 3000, { art: 'highpass' }); },
  dose() { const f = 1300 + Math.random() * 700; klang(0.3, 0.12, f, f * 0.8, { form: 'triangle' }); klang(0.2, 0.2, f * 2.3, f * 2.1); rauschen(0.35, 0.05, 5000, 2500, { art: 'bandpass', q: 2 }); },
  glas() { rauschen(0.6, 0.12, 5000, 7000, { art: 'highpass' }); for (let i = 0; i < 7; i++) klang(0.1, 0.12 + Math.random() * 0.2, 2500 + Math.random() * 4500, undefined, { nach: Math.random() * 0.14 }); },
  holz() { klang(0.4, 0.08, 330 + Math.random() * 80, 170, { form: 'triangle' }); rauschen(0.45, 0.07, 1500, 400); },
  stein() { rauschen(0.55, 0.12, 1600, 300); klang(0.25, 0.07, 150, 70); },
  krach() { rauschen(0.8, 0.35, 1400, 120); klang(0.5, 0.16, 110, 45); },
  gummi() { klang(0.4, 0.14, 180, 90); }, seil() { rauschen(0.3, 0.1, 2500, 700, { art: 'bandpass', q: 2 }); },
  abpraller() { klang(0.22, 0.4, 2600 + Math.random() * 900, 900, { form: 'sine' }); rauschen(0.2, 0.04, 6000, 4000, { art: 'highpass' }); },
  gold() { [1047, 1319, 1568, 2093].forEach((f, i) => klang(0.22, 0.25, f, f, { form: 'triangle', nach: i * 0.055 })); },
  geld() { klang(0.18, 0.1, 1568); klang(0.2, 0.25, 2093, 2093, { nach: 0.07 }); }, klick() { klang(0.12, 0.05, 900, 700, { form: 'triangle' }); }, nein() { klang(0.2, 0.16, 220, 160, { form: 'square' }); },
  los() { klang(0.25, 0.35, 880, 880, { form: 'triangle' }); }, zaehlen() { klang(0.18, 0.12, 440, 440, { form: 'triangle' }); },
  fertig() { [523, 659, 784, 1047].forEach((f, i) => klang(0.25, 0.4, f, f, { form: 'triangle', nach: i * 0.11 })); },
  wurf() { rauschen(0.2, 0.25, 600, 1400, { art: 'bandpass', q: 2 }); }, schritt() { rauschen(0.09, 0.07, 500, 200); }, sprung() { rauschen(0.12, 0.12, 400, 900, { art: 'bandpass' }); }, landen() { rauschen(0.22, 0.1, 500, 120); klang(0.2, 0.08, 100, 50); },
  ruetteln() { rauschen(0.3, 0.09, 700, 300); klang(0.2, 0.07, 140, 90); }, aufgehen() { rauschen(0.5, 0.3, 500, 2500, { art: 'bandpass', q: 1.5 }); klang(0.4, 0.2, 90, 60); },
};
const LAUT = new Set(['pistole', 'schrotflinte', 'scharfschuetzengewehr', 'automatik', 'granatwerfer', 'gedaempft', 'explosion', 'krach', 'bruch_stein', 'bruch_metall', 'bruch_holz']);
export const toene = Object.keys(TOENE);
export function ton(name, ...args) { try { if (TOENE[name] && bereit()) { if (LAUT.has(name)) lauscher.laut?.(); TOENE[name](...args); } } catch { /* ohne Ton weiterspielen */ } }
// Aufsteigender Ton je Treffer einer Serie
export function serienTon(n) { if (bereit()) { const f = 520 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24][Math.min(10, n)] / 12); klang(0.16, 0.14, f, f, { form: 'triangle' }); klang(0.07, 0.18, f * 2); } }
// Je seltener, desto länger und voller: ab Selten mit Bass, ab Episch mit Glitzern, Legendär mit Schlussakkord
const STUFE = (stufe) => {
  for (let i = 0; i <= stufe + 1; i++) klang(0.22, 0.5, 392 * 2 ** ([0, 4, 7, 12, 16, 19][i] / 12), undefined, { form: 'triangle', nach: i * 0.09 });
  if (stufe >= 2) klang(0.4, 0.7, 98, 96); if (stufe >= 3) for (let i = 0; i < 10; i++) klang(0.05, 0.35, 1568 * 2 ** (wahl5() / 12), undefined, { nach: 0.35 + i * 0.06 });
  if (stufe >= 4) for (const h of [0, 4, 7, 12]) klang(0.16, 1.8, 392 * 2 ** (h / 12), undefined, { form: 'triangle', nach: 0.62 });
};
const wahl5 = () => [0, 4, 7, 12, 16][Math.floor(Math.random() * 5)];
export function stufenTon(stufe) { if (bereit()) { lauscher.laut?.(); STUFE(stufe); } }
// Zum Nachmessen ohne Lautsprecher: rechnet einen Ton in Samples
export async function probe(name, ...args) {
  const alt = [A, aus, rausch], off = new OfflineAudioContext(1, 44100 * 3, 44100);
  try { aufbauen(off); if (name === 'stufe') STUFE(...args); else TOENE[name](...args); } finally { [A, aus, rausch] = alt; }
  return (await off.startRendering()).getChannelData(0);
}
export function tonUmschalten() { einstellen('stumm', !stand.stumm); lauscher.wechsel?.(); ton('klick'); globalThis.document?.dispatchEvent(new Event('tonwechsel')); return !stand.stumm; }
