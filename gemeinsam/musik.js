// Ruhige Hintergrundmusik für Startseite und alle Testspiele. Jedes Stück wird neu komponiert (eigene Musik, keine Vorlage):
// langsame Akkordflächen, darüber ein kleines Klaviermotiv, das wiederkehrt und sich leicht verändert, dazwischen Stille.
import { stand } from './speicher.js';
import { kontext, lauscher } from './ton.js';

const zuf = (r, a, b) => a + r() * (b - a), wahl = (r, l) => l[Math.floor(r() * l.length)];
const LEITERN = { dur: [0, 2, 4, 5, 7, 9, 11], lydisch: [0, 2, 4, 6, 7, 9, 11], dorisch: [0, 2, 3, 5, 7, 9, 10] };
const FOLGEN = { dur: [[0, 5, 3, 4], [0, 2, 3, 0], [3, 0, 5, 4], [0, 4, 3, 3]], lydisch: [[0, 1, 0, 4], [0, 4, 1, 0]], dorisch: [[0, 3, 0, 6], [0, 6, 3, 0], [0, 2, 3, 6]] };
const RHYTHMEN = [[0, 1.5, 3], [0, 1, 2.5], [0.5, 2, 3], [0, 2], [1, 2.5], [0, 0.5, 2]]; // Schläge im Takt

// Reine Rechnung: ergibt { dauer, toene: [{ t, art: 'klavier'|'flaeche'|'bass', midi, dauer, vol }] }
export function komponieren(r = Math.random) {
  const art = wahl(r, Object.keys(LEITERN)), leiter = LEITERN[art], grund = Math.floor(zuf(r, 53, 61)), schlag = 60 / zuf(r, 54, 66), takt = schlag * 4, toene = [];
  const midi = (stufe) => grund + leiter[((stufe % 7) + 7) % 7] + 12 * Math.floor(stufe / 7);
  const folgeA = wahl(r, FOLGEN[art]), folgeB = wahl(r, FOLGEN[art]);
  // Motiv: Akkordschritte statt Leitertöne, damit nichts reibt; je Takt ein Rhythmus
  const motiv = () => [0, 1].map(() => wahl(r, RHYTHMEN).map((b) => ({ b, s: wahl(r, [0, 1, 2, 2, 3, 4]) })));
  const a = motiv(), b = motiv(), form = wahl(r, ['-AAB-A', '-AB-AA', 'A-AB-A']); let t = 0;
  [...form].forEach((teil, nr) => {
    (teil === 'B' ? folgeB : folgeA).forEach((stufe, i) => {
      const akkord = [0, 2, 4, 7, 9].map((x) => midi(stufe + x)), letzter = nr === form.length - 1 && i === 3;
      for (const m of [akkord[0], akkord[1], akkord[2]]) toene.push({ t, art: 'flaeche', midi: m, dauer: takt * 1.15, vol: 0.5 });
      toene.push({ t: t + zuf(r, 0, 0.03), art: 'bass', midi: akkord[0] - 12, dauer: takt, vol: 0.45 });
      if (teil !== '-' || i === 3) for (const n of letzter ? [{ b: 0, s: 2 }] : (teil === 'B' ? b : a)[i % 2]) {
        if (!letzter && r() < 0.18) continue;                                     // Luft lassen
        const s = r() < 0.15 ? wahl(r, [1, 2, 3]) : n.s;                          // leicht verändern
        toene.push({ t: t + n.b * schlag + zuf(r, 0, 0.035), art: 'klavier', midi: akkord[s] + 12, dauer: takt, vol: zuf(r, 0.45, 0.75) * (n.b === 0 ? 1.1 : 1) });
      }
      t += takt;
    });
  });
  return { dauer: t + 5, toene: toene.sort((x, y) => x.t - y.t) };
}

// Klavierton nach Nicolas' eigenem klavier.js (SoundtracksCreatedwithAI), weicher und mit halber Abtastrate gerechnet
export function klavierton(m, sr) {
  const f = 440 * 2 ** ((m - 69) / 12), n = Math.floor(sr * 4), out = new Float32Array(n), ab = 0.45 * 2 ** ((m - 60) / 18);
  for (let k = 1; k <= 8; k++) {
    const fk = f * k * Math.sqrt(1 + 0.0004 * k * k); if (fk > sr * 0.42) break;
    const w = (2 * Math.PI * fk) / sr, c = 2 * Math.cos(w), amp = Math.exp(-0.62 * (k - 1)), d1 = Math.exp((-ab * (1 + 0.45 * k) * 2.2) / sr), d2 = Math.exp((-ab * (0.6 + 0.3 * k)) / sr);
    let a = 0, b = Math.sin(w), e1 = amp * 0.6, e2 = amp * 0.4; for (let i = 0; i < n; i++) { out[i] += a * (e1 + e2); const x = c * b - a; a = b; b = x; e1 *= d1; e2 *= d2; }
  }
  const an = sr * 0.008, aus = sr * 0.6; for (let i = 0; i < an; i++) out[i] *= i / an; for (let i = 0; i < aus; i++) out[n - 1 - i] *= i / aus; return out;
}

// Klangerzeuger in einem beliebigen Kontext (auch OfflineAudioContext zum Nachmessen)
export function anlage(A, ziel) {
  const summe = A.createGain(), trocken = A.createGain(), hall = A.createConvolver(), nass = A.createGain(), weich = A.createBiquadFilter(), n = Math.floor(A.sampleRate * 3.2), raum = A.createBuffer(2, n, A.sampleRate);
  for (let k = 0; k < 2; k++) { const d = raum.getChannelData(k); let tief = 0; for (let i = 0; i < n; i++) { tief += 0.3 * (Math.random() * 2 - 1 - tief); d[i] = tief * (1 - i / n) ** 2.6; } }
  hall.buffer = raum; weich.type = 'lowpass'; weich.frequency.value = 2400; trocken.gain.value = 0.75; nass.gain.value = 0.5; summe.connect(weich); weich.connect(trocken); weich.connect(hall); hall.connect(nass); trocken.connect(ziel); nass.connect(ziel);
  const proben = new Map(), probe = (m) => { const p = Math.round(m / 3) * 3; if (!proben.has(p)) { const d = klavierton(p, 24000), b = A.createBuffer(1, d.length, 24000); b.copyToChannel(d, 0); proben.set(p, b); } return [proben.get(p), 2 ** ((m - p) / 12)]; };
  return {
    vorbereiten: (m) => { probe(m); }, bekannt: (m) => proben.has(Math.round(m / 3) * 3),
    ton({ art, midi, dauer, vol }, t) {
      const g = A.createGain(); g.connect(summe);
      if (art === 'klavier') { const [b, rate] = probe(midi), s = A.createBufferSource(), p = A.createStereoPanner(); s.buffer = b; s.playbackRate.value = rate; p.pan.value = Math.max(-0.4, Math.min(0.4, (midi - 72) / 30)); g.gain.value = vol * 0.42; s.connect(p); p.connect(g); s.start(t); return; }
      const f = 440 * 2 ** ((midi - 69) / 12), bass = art === 'bass', an = bass ? 0.5 : dauer * 0.4, spitze = vol * (bass ? 0.14 : 0.05); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(spitze, t + an); g.gain.setValueAtTime(spitze, t + dauer * 0.65); g.gain.linearRampToValueAtTime(0.0001, t + dauer * 1.25);
      for (const v of bass ? [0] : [-5, 5]) { const o = A.createOscillator(); o.type = bass ? 'sine' : 'triangle'; o.frequency.value = f; o.detune.value = v; o.connect(g); o.start(t); o.stop(t + dauer * 1.3); }
    },
  };
}

// ---- Ablauf ----
let A = null, laut = null, duck = null, geraet = null, stueck = null, beginn = 0, nr = 0;
const ziel = () => (stand.stumm ? 0 : stand.musik * 0.9);
function takt() {
  if (document.hidden) return;
  if (!A) {
    A = kontext(); if (!A) return;                                                // vor dem ersten Klick gibt es keinen Ton
    laut = A.createGain(); laut.gain.value = 0; duck = A.createGain(); laut.connect(duck); duck.connect(A.destination); geraet = anlage(A, laut); laut.gain.setTargetAtTime(ziel(), A.currentTime, 1.2);
  }
  if (A.state !== 'running' || ziel() <= 0) return;
  const jetzt = A.currentTime;
  if (!stueck || jetzt > beginn + stueck.dauer) { const erst = !stueck; stueck = komponieren(); nr = 0; beginn = jetzt + (erst ? 1.5 : zuf(Math.random, 8, 18)); } // Stille zwischen den Stücken
  const fehlt = stueck.toene.find((n, i) => i >= nr && n.art === 'klavier' && !geraet.bekannt(n.midi)); if (fehlt) geraet.vorbereiten(fehlt.midi); // höchstens eine Probe je Takt rechnen: kein Ruckeln
  while (nr < stueck.toene.length && beginn + stueck.toene[nr].t < jetzt + 1.2) { const n = stueck.toene[nr++], t = beginn + n.t; if (t > jetzt - 0.1) geraet.ton(n, Math.max(jetzt, t)); }
}
lauscher.wechsel = () => { if (A) laut.gain.setTargetAtTime(ziel(), A.currentTime, 0.15); };
// Bei Schüssen kurz leiser, danach langsam zurück
lauscher.laut = () => { if (!A) return; const g = duck.gain, t = A.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(0.35, t, 0.04); g.setTargetAtTime(1, t + 0.7, 0.9); };
export const zustand = () => ({ kontext: A?.state ?? 'keiner', zeit: A?.currentTime ?? 0, laut: laut?.gain.value ?? 0, duck: duck?.gain.value ?? 1, ton: nr, toene: stueck?.toene.length ?? 0, dauer: stueck?.dauer ?? 0 });
if (globalThis.document) setInterval(takt, 250);
