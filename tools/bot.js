// Testhilfe für den Browser (spiel.html?spiel=...&test): zielt und schiesst über die normale Eingabe, rechnet schneller als Echtzeit.
// Einbinden in der Konsole: const b = await import('/tools/bot.js')
export const r = window.r;
export function anhalten() { r.haltAn = true; }
export function laufen(s, je = null) { const n = Math.round(s * 60); for (let i = 0; i < n; i++) { je?.(i / 60); r.schritt(1 / 60); } r.bild(0); }
export function zielen(p) { r.blickSetzen(); const k = r.kamera.position, x = p.x - k.x, y = p.y - k.y, z = p.z - k.z; r.spieler.gier = Math.atan2(-x, -z); r.spieler.neigung = Math.atan2(y, Math.hypot(x, z)) - r.waffen.rueck; }
export const maus = (typ, button = 0) => document.body.dispatchEvent(new MouseEvent(typ, { button, bubbles: true }));
export const taste = (code, typ = 'keydown') => document.body.dispatchEvent(new KeyboardEvent(typ, { code, bubbles: true }));
export function schuss(p) { if (p) zielen(p); maus('mousedown'); r.schritt(1 / 60); maus('mouseup'); }
export const knopf = (text) => { const k = [...document.querySelectorAll('#tafel button, #tafel a')].find((x) => x.textContent.startsWith(text)); if (!k) throw new Error(`Knopf fehlt: ${text}`); k.click(); };
