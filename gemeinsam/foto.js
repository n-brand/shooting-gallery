// Kleine Waffenbilder für Inventar und Laden, ein Zeichner für alle. Die Bilder kommen nacheinander nach, ohne dass die Seite
// auf die Grafikkarte wartet. Sonst stünde sie beim Öffnen des Ladens still.
import * as THREE from '../lib/three.module.min.js';
import { formVon } from './formen.js';
import { waffenModell } from './modelle.js';

const B = 560, H = 262, fertig = new Map(), offen = new Map(), pause = (ms = 0) => new Promise((r) => setTimeout(r, ms));
let zeichner = null, laeuft = false;

export function lichter(s) { s.add(new THREE.HemisphereLight(0xe8f0ff, 0x6b5b45, 2.6)); const l = new THREE.DirectionalLight(0xfff0dc, 4); l.position.set(2, 3, 1.5); s.add(l); const f = new THREE.DirectionalLight(0x9fc4ff, 1.6); f.position.set(-1, 0.5, -2); s.add(f); }
function einrichten() {
  const z = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); z.setSize(B, H, false); z.toneMapping = THREE.ACESFilmicToneMapping;
  const s = new THREE.Scene(), c = document.createElement('canvas'); lichter(s); c.width = B; c.height = H; return { z, s, c, x: c.getContext('2d', { willReadFrequently: true }), k: new THREE.OrthographicCamera(-1, 1, H / B, -H / B, 0.01, 10) };
}
async function aufnehmen(w) {
  const { z, s, c, x, k } = (zeichner ??= einrichten()), gl = z.getContext(), m = waffenModell(w.typ, w), b = new THREE.Box3().setFromObject(m), mitte = b.getCenter(new THREE.Vector3());
  k.position.set(mitte.x + 2, mitte.y + 0.35, mitte.z - 0.25); k.lookAt(mitte); k.updateMatrixWorld();
  let gross = 0; for (const a of [b.min.x, b.max.x]) for (const e of [b.min.y, b.max.y]) for (const q of [b.min.z, b.max.z]) { const p = k.worldToLocal(new THREE.Vector3(a, e, q)); gross = Math.max(gross, Math.abs(p.x) / 0.97, Math.abs(p.y) / 0.44); }
  k.zoom = 1 / gross; k.updateProjectionMatrix(); await z.compileAsync(m, k, s); s.add(m); z.render(s, k); s.remove(m); m.traverse((o) => o.geometry?.dispose());
  const puffer = gl.createBuffer(), roh = new Uint8Array(B * H * 4); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, puffer); gl.bufferData(gl.PIXEL_PACK_BUFFER, roh.length, gl.STREAM_READ); gl.readPixels(0, 0, B, H, gl.RGBA, gl.UNSIGNED_BYTE, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
  const zaun = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); for (let i = 0; gl.getSyncParameter(zaun, gl.SYNC_STATUS) !== gl.SIGNALED; i++) { if (i > 1500) throw new Error('Grafikkarte antwortet nicht'); await pause(5); }
  gl.deleteSync(zaun); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, puffer); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, roh); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.deleteBuffer(puffer);
  // WebGL liefert die Zeilen von unten nach oben und die Farben schon mit der Deckkraft verrechnet
  const d = x.createImageData(B, H); for (let y = 0; y < H; y++) for (let i = 0; i < B; i++) { const q = ((H - 1 - y) * B + i) * 4, n = (y * B + i) * 4, a = roh[q + 3]; if (a) { for (let j = 0; j < 3; j++) d.data[n + j] = (roh[q + j] * 255) / a; d.data[n + 3] = a; } }
  x.putImageData(d, 0, 0); return URL.createObjectURL(await new Promise((r) => c.toBlob(r, 'image/webp', 0.93))); // WebP rechnet der Browser nebenher, PNG nicht
}
async function arbeiten() {
  if (laeuft) return; laeuft = true;
  while (offen.size) {
    await pause(); const [s, a] = offen.entries().next().value; let u = null;
    if (a.ziele.some((i) => i.isConnected)) try { u = await aufnehmen(a.w); fertig.set(s, u); } catch (f) { console.warn(`Waffenbild fehlt: ${f.message}`); } // Karten, die schon wieder weg sind, überspringen
    offen.delete(s); if (u) for (const i of a.ziele) i.src = u;
  }
  laeuft = false;
}
export function waffenBild(w) {
  const s = `${formVon(w)} ${w.stufe} ${Math.round(w.zustand * 10)}`, i = document.createElement('img'); i.alt = '';
  if (fertig.has(s)) i.src = fertig.get(s); else { if (!offen.has(s)) offen.set(s, { w, ziele: [] }); offen.get(s).ziele.push(i); arbeiten(); }
  return i;
}
