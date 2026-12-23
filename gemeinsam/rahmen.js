// Gemeinsamer Rahmen aller Testspiele: Bild, Eingabe, Ablauf (Start, Pause, Ende), Treffer und Explosionen.
import * as THREE from '../lib/three.module.min.js';
import { Welt } from './physik.js';
import { Bau } from './bau.js';
import { Effekte } from './effekte.js';
import { Waffen } from './waffe.js';
import { Spieler } from './spieler.js';
import { Hud } from './hud.js';
import { ton, tonUmschalten } from './ton.js';
import './musik.js';
import { MAUS_GRUND } from './balance.js';
import { stand, verdienen, bestwert, bewerten, verdienstFaktor } from './speicher.js';
import { el, geld, sterne, bewertung, einstellungen } from './anzeige.js';
import { SPIELE, ladeInfo, ladeSpiel } from '../spiele/liste.js';

const id = (n) => document.getElementById(n), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), BLICK = 70;

class Rahmen {
  constructor(info, modul) {
    this.info = info; this.modul = modul; this.zustand = 'start'; this.ohneFang = false;
    this.renderer = new THREE.WebGLRenderer({ canvas: id('bild'), antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75)); this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFShadowMap; this.renderer.toneMapping = THREE.NeutralToneMapping; this.renderer.toneMappingExposure = 1; this.renderer.autoClear = false;
    this.kamera = new THREE.PerspectiveCamera(BLICK, 1, 0.05, 900); this.hud = new Hud(this);
    this.taste = {}; this.maus = { dx: 0, dy: 0 }; this._eingabe(); addEventListener('resize', () => this._groesse());
    this.aufbauen(); this._groesse(); this.startTafel();
    let alt = performance.now(); this.renderer.setAnimationLoop((t) => { const dt = Math.min(0.05, Math.max(0, (t - alt) / 1000)); alt = t; if (!this.haltAn) this.bild(dt); });
  }
  aufbauen() {
    this.szene?.traverse((o) => { o.geometry?.dispose?.(); });
    this.szene = new THREE.Scene(); this.welt = new Welt(); this.effekte = new Effekte(this.szene, this.kamera); this.bau = new Bau(this); this.spieler = new Spieler(this); this.waffen = new Waffen(this);
    this.zeit = 0; this.warte = []; this.verdient = 0; this.darfSchiessen = null; this.handAus = false; this.ohneKreuz = false; this.zeitlupe = 1; id('zahlen').replaceChildren(); this.hud.alt = null; this.hud.hinweis('');
    for (const k of ['vor', 'zurueck', 'links', 'rechts', 'rennen', 'schiessen', 'zielen']) this.taste[k] = 0; this.taste.schiessenNeu = this.taste.sprungNeu = false;
    this.letzterKrach = 0; this.welt.beiAufprall = (a, b, s, c) => { if (this.zeit - this.letzterKrach < 0.045 || this.zeit < 0.5) return; this.letzterKrach = this.zeit; const k = a.im && (!b.im || a.masse < b.masse) ? a : b; ton(s > 6 && k.masse > 15 ? 'krach' : k.material ?? 'stein'); if (s > 4) this.effekte.splitter(V(c.x, c.y, c.z), k.material ?? 'stein', 3, 1.5, null, 0.03); a.beiAufprall?.(s, b); b.beiAufprall?.(s, a); };
    this.spiel = new this.modul.Spiel(this); this.hud.geld(); this.blickSetzen(); this.waffen.schritt(0);
  }
  _groesse() { const b = innerWidth, h = innerHeight; this.renderer.setSize(b, h, false); this.kamera.aspect = b / h; this.kamera.updateProjectionMatrix(); }

  // ---- Eingabe ----
  _eingabe() {
    const T = { KeyW: 'vor', ArrowUp: 'vor', KeyS: 'zurueck', ArrowDown: 'zurueck', KeyA: 'links', ArrowLeft: 'links', KeyD: 'rechts', ArrowRight: 'rechts', ShiftLeft: 'rennen', ShiftRight: 'rennen' };
    addEventListener('keydown', (e) => {
      if (e.target.matches?.('input')) return; if (T[e.code]) { this.taste[T[e.code]] = 1; if (this.zustand === 'laeuft') e.preventDefault(); } if (e.repeat) return;
      if (e.code === 'KeyM') this.hud.meldung(tonUmschalten() ? 'Ton an' : 'Ton aus');
      if (this.zustand !== 'laeuft') return;
      if (e.code === 'Space') { this.taste.sprungNeu = true; e.preventDefault(); } if (e.code === 'KeyR') this.waffen.nachladen(); if (e.code === 'KeyN') { this.neuStart(); return; } if (e.code === 'Escape' || e.code === 'KeyP') this.pause();
      if (/^Digit[1-9]$/.test(e.code)) this.waffen.nehmen(+e.code[5] - 1); this.spiel.taste?.(e.code);
    });
    addEventListener('keyup', (e) => { if (T[e.code]) this.taste[T[e.code]] = 0; });
    addEventListener('blur', () => { for (const k of Object.values(T)) this.taste[k] = 0; this.taste.schiessen = this.taste.zielen = 0; if (this.zustand === 'laeuft') this.pause(); });
    addEventListener('mousedown', (e) => { if (this.zustand !== 'laeuft' || e.target.closest?.('button')) return; if (!document.pointerLockElement) this._fangen(); if (e.button === 0) { this.taste.schiessen = 1; this.taste.schiessenNeu = true; } if (e.button === 2) this.taste.zielen = 1; });
    addEventListener('mouseup', (e) => { if (e.button === 0) this.taste.schiessen = 0; if (e.button === 2) this.taste.zielen = 0; });
    addEventListener('contextmenu', (e) => e.preventDefault());
    addEventListener('wheel', (e) => { if (this.zustand === 'laeuft') this.waffen.wechseln(Math.sign(e.deltaY)); }, { passive: true });
    addEventListener('mousemove', (e) => {
      if (this.zustand !== 'laeuft' || (!document.pointerLockElement && !this.ohneFang)) return;
      const x = Math.max(-250, Math.min(250, e.movementX || 0)), y = Math.max(-250, Math.min(250, e.movementY || 0)), z = 1 + ((this.waffen.akt?.werte.zoom ?? 1) - 1) * this.waffen.zielGrad, g = this.waffen.zielGrad, k = (MAUS_GRUND * stand.maus * (1 + (stand.mausZielen - 1) * g)) / z;
      this.spieler.gier -= x * k; this.spieler.neigung = Math.max(-1.5, Math.min(1.5, this.spieler.neigung - y * k)); this.maus.dx += x; this.maus.dy += y;
    });
    document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && this.zustand === 'laeuft' && !this.ohneFang) this.pause(); });
  }
  async _fangen() {
    if (document.pointerLockElement) { this.ohneFang = false; return; }
    // Klappt das Fangen des Mauszeigers nicht (manche eingebetteten Browser), geht es ohne weiter
    try { await id('bild').requestPointerLock({ unadjustedMovement: true }); this.ohneFang = false; }
    catch { try { await id('bild').requestPointerLock(); this.ohneFang = false; } catch { this.ohneFang = true; } }
    if (this.zustand !== 'laeuft' && document.pointerLockElement) document.exitPointerLock(); // inzwischen ist ein Menü offen
  }
  _loslassen() { this.taste.schiessen = this.taste.zielen = 0; if (document.pointerLockElement) document.exitPointerLock(); }

  // ---- Ablauf ----
  tafel(...inhalt) { const t = id('tafel'); t.replaceChildren(el('div', { klasse: 'karte' }, ...inhalt)); t.hidden = false; t.className = ''; id('hud').classList.add('ruhig'); t.querySelector('button.haupt')?.focus({ preventScroll: true }); return t; }
  startTafel() {
    this.zustand = 'start';
    this.tafel(el('h1', {}, this.info.name), el('p', {}, this.info.erklaerung), el('ul', { klasse: 'steuerung' }, ...this.info.steuerung.map(([t, x]) => el('li', {}, el('kbd', {}, t), x))),
      el('button', { type: 'button', klasse: 'haupt', onclick: () => this.weiter() }, 'Start'), el('a', { klasse: 'knopf', href: './' }, 'Zur Startseite'), einstellungen());
  }
  _mausRegler() { return el('label', { klasse: 'regler' }, 'Mausgeschwindigkeit', el('input', { type: 'range', min: 0.3, max: 2.5, step: 0.1, value: stand.maus, oninput: (e) => einstellen('maus', +e.target.value) })); }
  weiter() { const erst = this.zustand === 'start'; id('tafel').hidden = true; id('hud').classList.remove('ruhig'); this.zustand = 'laeuft'; this._fangen(); ton('klick'); if (erst) this.spiel.start?.(); this.hud.waffen(this.waffen); }
  pause() {
    if (this.zustand !== 'laeuft') return; this.zustand = 'pause'; this._loslassen();
    this.tafel(el('h1', {}, 'Pause'), el('p', {}, 'Dein Geld ist gespeichert.'), el('button', { type: 'button', klasse: 'haupt', onclick: () => this.weiter() }, 'Weiter'), el('button', { type: 'button', onclick: () => this.neuStart() }, 'Neu starten'), el('a', { klasse: 'knopf', href: './' }, 'Zur Startseite'), einstellungen());
  }
  // Menü mitten im Spiel (Laden, Werkbank). fn(schliessen) liefert den Inhalt.
  menue(...inhalt) { this.zustand = 'menue'; this._loslassen(); return this.tafel(...inhalt); }
  neuStart() { this.aufbauen(); this.zustand = 'start'; this.weiter(); }
  // e: { titel, sterne, zeilen, best, besser, bestText }
  beenden(e) {
    if (this.zustand === 'ende') return; this.zustand = 'ende'; this._loslassen(); ton('fertig');
    const neu = bestwert(this.info.id, e.best, this.info.besser), i = SPIELE.indexOf(this.info.id), naechstes = SPIELE[(i + 1) % SPIELE.length];
    this.tafel(el('h1', {}, e.titel), e.sterne !== undefined ? el('div', { klasse: 'sterne' }, sterne(e.sterne)) : null, e.zusatz ?? null,
      el('table', {}, ...e.zeilen.map(([a, b]) => el('tr', {}, el('td', {}, a), el('td', {}, String(b)))), el('tr', { klasse: 'summe' }, el('td', {}, 'Verdient'), el('td', {}, geld(this.verdient))), el('tr', {}, el('td', {}, 'Bestwert'), el('td', {}, this.info.best(stand.best[this.info.id]) + (neu ? '  (neu!)' : '')))),
      el('div', { klasse: 'spass' }, el('b', {}, 'Wie viel Spass hat es gemacht?'), bewertung(stand.spass[this.info.id], (n) => bewerten(this.info.id, n))),
      el('button', { type: 'button', klasse: 'haupt', onclick: () => this.neuStart() }, 'Nochmal'), naechstes && naechstes !== this.info.id ? el('a', { klasse: 'knopf', href: `spiel.html?spiel=${naechstes}` }, 'Nächstes Testspiel') : null, el('a', { klasse: 'knopf', href: './' }, 'Zur Startseite'));
  }

  // ---- Spielregeln für alle ----
  // Geld sofort gutschreiben: Abbrechen kostet nichts
  geldGeben(betrag, punkt = null, art = '') { const n = Math.max(1, Math.round(betrag * verdienstFaktor(this.waffen.akt?.typ))); verdienen(n); this.verdient += n; this.hud.geld(); if (punkt) this.effekte.zahl(punkt, `+${n} $`, art); return n; }
  spaeter(s, fn) { this.warte.push({ t: this.zeit + s, fn }); }
  // Ergebnis: false = zählt nicht, true = Treffer, 'weg' = Ziel zerstört
  treffe(k, h) {
    if (k.weg) return false;
    let e = k.beiTreffer?.(h) ?? false; if (e === 'halt') return true;
    if (k.im) k.stoss(h.punkt, h.richtung.clone().multiplyScalar(h.stoss));
    if (h.art === 'kugel') ton(k.material ?? 'stein');
    if (k.leben !== undefined && !k.weg && !(h.art === 'explosion' && h.schaden < (k.schutz ?? 0))) { /* schutz: schwache Explosionen lassen Fässer stehen */  k.leben -= h.schaden; if (k.leben <= 0) { this.zerbrechen(k, h); e = 'weg'; } }
    return e;
  }
  entfernen(k) { this.welt.weg(k); if (k.netz) this.szene.remove(k.netz); }
  zerbrechen(k, h = null) {
    if (k.weg) return; const p = k.pos.clone(); this.entfernen(k);
    if (k.fass) { this.spaeter(h?.art === 'explosion' ? 0.12 : 0.02, () => { const x = k.explosion; this.explosion(p, x.radius, x.schaden, x.wucht, x.kraft); }); k.beiBruch?.(h); return; }
    if (k.material === 'glas') { ton('glas'); this.effekte.splitter(p, k.netz?.material?.color?.getHex?.() ?? 'glas', 22, 4.5, h?.richtung, 0.045); }
    else if (k.bruch) {
      const [a, b, c] = k.bruch, g = k.halb.map((x, i) => (x * 2) / k.bruch[i]), m = k.masse / (a * b * c); ton(`bruch_${k.material}`); this.effekte.splitter(p, k.material, 14, 4, null, 0.06);
      for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) for (let l = 0; l < c; l++) {
        const o = V((i + 0.5) * g[0] - k.halb[0], (j + 0.5) * g[1] - k.halb[1], (l + 0.5) * g[2] - k.halb[2]).applyQuaternion(k.quat), q = p.clone().add(o);
        const s = this.bau.block({ pos: q.toArray(), groesse: g.map((x) => x * 0.96), dreh: k.quat.clone(), mat: k.netz.material, masse: m, material: k.material, schlaf: false, truemmer: true });
        s.v.copy(k.v).addScaledVector(o, 3 / Math.max(0.2, o.length())); if (h) s.stoss(h.punkt, h.richtung.clone().multiplyScalar(Math.min(h.stoss, m * 14) / (a * b * c) * 2)); this.spaeter(5 + Math.random() * 3, () => this.schrumpfen(s));
      }
    } else { this.effekte.splitter(p, k.material, 16, 4.5, h?.richtung, 0.05); }
    k.beiBruch?.(h);
  }
  schrumpfen(k) { if (!k.weg) { k.schrumpft = 1; } }
  explosion(p, radius, schaden, wucht, kraft = 14) { // kraft: bis zu dieser Masse fliegt alles gleich schnell, Schwereres langsamer
    this.effekte.explosion(p, radius); ton('explosion'); let n = 0;
    for (const { koerper: k, abstand } of this.welt.imUmkreis(p, radius)) {
      const f = 1 - (abstand / radius) ** 1.5, d = k.pos.clone().sub(p); if (d.lengthSq() < 0.01) d.set(0, 1, 0); d.normalize(); d.y += 0.35; d.normalize();
      const q = k.im ? k.pos.clone().addScaledVector(d, -Math.min(...k.halb) * 0.8).add(V((Math.random() - 0.5) * 0.15, (Math.random() - 0.5) * 0.15, (Math.random() - 0.5) * 0.15)) : p;
      if (this.treffe(k, { punkt: q, richtung: d, normale: d, schaden: schaden * f, stoss: wucht * f * Math.min(k.masse, kraft), art: 'explosion' })) n++;
    }
    this.spiel.beiExplosion?.(p); return n;
  }

  // ---- Bild ----
  blickSetzen() { const s = this.spieler, k = this.kamera; s.augen(k.position); k.rotation.set(Math.min(1.55, s.neigung + this.waffen.rueck), s.gier, 0, 'YXZ'); }
  bild(dt) {
    if (this.zustand !== 'pause') this.schritt(dt * this.zeitlupe);
    this.blickSetzen(); const k = this.kamera, b = this.effekte.beben; if (b > 0.001) { k.rotation.x += (Math.random() - 0.5) * b; k.rotation.y += (Math.random() - 0.5) * b; k.rotation.z = (Math.random() - 0.5) * b; }
    this.spiel.kamera?.(k, dt);
    const w = this.waffen, zoom = 1 + ((w.akt?.werte.zoom ?? 1) - 1) * w.zielGrad, f = this.handAus ? k.fov : 2 * Math.atan(Math.tan((BLICK * Math.PI) / 360) / zoom) * (180 / Math.PI); if (Math.abs(k.fov - f) > 0.01) { k.fov = f; k.updateProjectionMatrix(); }
    this.hud.schritt(); this.renderer.clear(); this.renderer.render(this.szene, k); if (w.akt && !this.handAus) w.zeichnen(this.renderer, k.aspect);
    this.maus.dx = this.maus.dy = 0;
  }
  schritt(dt) {
    this.zeit += dt; const fertig = this.warte.filter((x) => x.t <= this.zeit); if (fertig.length) { this.warte = this.warte.filter((x) => x.t > this.zeit); fertig.forEach((x) => x.fn()); }
    if (this.zustand === 'laeuft') this.spieler.schritt(dt);
    const a = this.welt.schritt(dt);
    for (const k of this.welt.koerper) { const n = k.netz; if (!n || !k.im) continue; if (k.schlaeft) { n.position.copy(k.pos); n.quaternion.copy(k.quat); } else { n.position.lerpVectors(k.altPos, k.pos, a); n.quaternion.slerpQuaternions(k.altQuat, k.quat, a); } if (k.schrumpft) { k.schrumpft -= dt * 2; if (k.schrumpft <= 0) this.entfernen(k); else n.scale.multiplyScalar(0.94); } }
    this.spiel.schritt?.(dt); this.blickSetzen(); this.waffen.schritt(dt); this.effekte.schritt(dt); this.hud.geld();
  }
}

const wahl = new URLSearchParams(location.search).get('spiel');
if (!SPIELE.includes(wahl)) location.replace('./');
else {
  try {
    const info = await ladeInfo(wahl); document.title = info.name;
    if (!matchMedia('(any-pointer: fine)').matches) id('tafel').replaceChildren(el('div', { klasse: 'karte' }, el('h1', {}, info.name), el('p', {}, 'Dieses Testspiel braucht Maus und Tastatur und läuft am Handy nicht. Startseite, Waffen und Kisten gehen auch hier.'), el('a', { klasse: 'knopf haupt', href: './' }, 'Zur Startseite')));
    else { const r = new Rahmen(info, await ladeSpiel(wahl)); if (new URLSearchParams(location.search).has('test')) window.r = r; }
  } catch (f) { console.error(f); id('tafel').replaceChildren(el('div', { klasse: 'karte' }, el('h1', {}, 'Das Spiel konnte nicht starten'), el('p', {}, `3D (WebGL) fehlt oder eine Datei wurde nicht geladen: ${f.message}`), el('a', { klasse: 'knopf', href: './' }, 'Zur Startseite'))); }
}
