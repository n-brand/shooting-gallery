// Testhilfe für den Browser: alle Waffen gross auf einem Blatt. Einbinden in der Konsole: const s = await import('/tools/schau.js')
// s.blatt() zeigt alles, s.blatt(['krake'], { seite: 'links' }) einzelne, s.designs('akm') eine Waffe in allen Designs, s.hand(['krake'], { zielen: true }) die Sicht im Spiel, s.weg() räumt auf.
import * as THREE from '../lib/three.module.min.js';
import { FORMEN, DESIGNS } from '../gemeinsam/balance.js';
import { waffenModell } from '../gemeinsam/modelle.js';

const SEITEN = { rechts: [2, 0.35, -0.25], links: [-2, 0.45, 0.25], oben: [0.4, 2, 0.3], vorne: [0.9, 0.35, -1.7], hinten: [-0.9, 0.7, 1.6] };
let feld = null;
export function weg() { feld?.z.dispose(); feld?.c.remove(); feld?.t.remove(); feld = null; }
function leinwand() {
  weg(); const c = document.createElement('canvas'), t = document.createElement('div'); c.style.cssText = 'position:fixed;inset:0;z-index:98;width:100vw;height:100vh'; t.style.cssText = 'position:fixed;inset:0;z-index:99;pointer-events:none;font:600 13px system-ui;color:#fff;text-shadow:0 1px 3px #000'; document.body.append(c, t);
  const z = new THREE.WebGLRenderer({ canvas: c, antialias: true, preserveDrawingBuffer: true }); z.setPixelRatio(Math.min(2, devicePixelRatio)); z.setSize(innerWidth, innerHeight, false); z.setScissorTest(true); return (feld = { z, c, t });
}
function raster(formen, spalten, malen) {
  const { z, t } = leinwand(), n = spalten ?? Math.ceil(Math.sqrt(formen.length * 0.6)), zeilen = Math.ceil(formen.length / n), B = innerWidth / n, H = innerHeight / zeilen;
  formen.forEach((f, i) => {
    const x = (i % n) * B, y = Math.floor(i / n) * H; z.setViewport(x, innerHeight - y - H, B, H); z.setScissor(x, innerHeight - y - H, B, H); malen(z, f, B / H);
    const s = document.createElement('span'); s.textContent = FORMEN[f]?.name ?? DESIGNS[f].name; s.style.cssText = `position:absolute;left:${x + 8}px;top:${y + 6}px`; t.append(s);
  });
}
const waffe = (form, design, zustand) => waffenModell(FORMEN[form].typ, { typ: FORMEN[form].typ, form, design, stufe: FORMEN[form].basis ? 4 : DESIGNS[design].stufe, zustand });
export const designs = (form, mehr = {}) => blatt(Object.keys(DESIGNS), { ...mehr, form });
export function blatt(formen = Object.keys(FORMEN), { seite = 'rechts', spalten = null, design = 'werk', form = null, zustand = 1, zeit = 0 } = {}) {
  const s = new THREE.Scene(); s.background = new THREE.Color(0x2a323b); s.add(new THREE.HemisphereLight(0xe8f0ff, 0x6b5b45, 2.6)); const l = new THREE.DirectionalLight(0xfff0dc, 4); l.position.set(2, 3, 1.5); s.add(l); const f = new THREE.DirectionalLight(0x9fc4ff, 1.6); f.position.set(-1, 0.5, -2); s.add(f);
  raster(formen, spalten, (z, f, v) => {
    z.toneMapping = THREE.ACESFilmicToneMapping; const m = form ? waffe(form, f, zustand) : waffe(f, design, zustand); m.userData.leben?.(zeit); s.add(m); m.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(m), c = b.getCenter(new THREE.Vector3()), k = new THREE.OrthographicCamera(-v, v, 1, -1, 0.01, 10);
    k.position.set(...SEITEN[seite]).add(c); k.lookAt(c); k.updateMatrixWorld(); let gx = 0, gy = 0; for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const q of [b.min.z, b.max.z]) { const p = new THREE.Vector3(x, y, q).applyMatrix4(k.matrixWorldInverse); gx = Math.max(gx, Math.abs(p.x)); gy = Math.max(gy, Math.abs(p.y)); }
    k.zoom = 0.94 / Math.max(gx / v, gy); k.updateProjectionMatrix(); z.render(s, k); s.remove(m);
  });
}
// Gleiche Kamera und gleiches Licht wie in gemeinsam/waffe.js
export function hand(formen = Object.keys(FORMEN), { zielen = false, spalten = null, design = 'werk', zeit = 0 } = {}) {
  const s = new THREE.Scene(); s.background = new THREE.Color(0x8fb0c8); s.add(new THREE.HemisphereLight(0xe8efff, 0x5a4f40, 2.2)); const a = new THREE.DirectionalLight(0xfff2dd, 3.2); a.position.set(0.8, 1, 0.5); s.add(a); const f = new THREE.DirectionalLight(0xbcd4ff, 1.2); f.position.set(-1, 0.3, 0.6); s.add(f);
  raster(formen, spalten, (z, form, v) => { z.toneMapping = THREE.NeutralToneMapping; const m = waffe(form, design, 1), k = new THREE.PerspectiveCamera(55, v, 0.01, 10); m.userData.leben?.(zeit); m.position.set(...m.userData[zielen ? 'ziel' : 'huefte']); s.add(m); z.render(s, k); s.remove(m); });
}
