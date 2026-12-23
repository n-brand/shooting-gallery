// Aussehen der drei Stände. Zahlen stehen in gemeinsam/balance.js
import * as THREE from '../../lib/three.module.min.js';
import { material, farbe } from '../../gemeinsam/bau.js';

const kasten = (b, g, pos, mat, dreh) => b.deko(new THREE.Mesh(new THREE.BoxGeometry(...g), mat), pos, dreh);
export const AUSSEHEN = {
  jahrmarkt: {
    karte: '#f2b84b', himmel: [0x3f7fc4, 0xdfe9ee], sonne: [14, 26, 16], boden: 'sand', bodenFarbe: 0xe6d5b0, huegel: 0x6b8a55, brett: 'holz', brettFarbe: 0xd9b48c, klang: 'holz', schiene: 0xb84a3a, wand: 'holz', wandFarbe: 0xc3d3b0, markise: 0xc43d2e, baeume: true,
    deko(b) { // Wimpelkette und Riesenrad in der Ferne
      for (let i = 0; i < 22; i++) { const n = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.5, 3), farbe([0xd8452f, 0xf2b84b, 0x2f7fc4, 0x3f9a5a][i % 4])); b.deko(n, [-11 + i * 1.05, 6.6 - Math.sin((i / 21) * Math.PI) * 1.1, -22], [Math.PI, 0, 0], false); }
      const rad = new THREE.Group(), stahl = farbe(0xf4f1ea); rad.add(new THREE.Mesh(new THREE.TorusGeometry(9, 0.22, 8, 40), stahl)); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2, s = new THREE.Mesh(new THREE.BoxGeometry(18, 0.14, 0.14), stahl); s.rotation.z = a / 2; rad.add(s); const g = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.5, 1.5), farbe([0xd8452f, 0xf2b84b, 0x2f7fc4][i % 3])); g.position.set(Math.cos(a) * 9, Math.sin(a) * 9 - 0.6, 0); rad.add(g); } b.deko(rad, [26, 10.5, -62], [0, -0.3, 0], false);
    },
  },
  steinbruch: {
    karte: '#c9b79a', himmel: [0x5b8fb8, 0xf0e2c8], sonne: [-18, 24, 14], boden: 'beton', bodenFarbe: 0xd9c5a0, huegel: 0xa8987c, brett: 'stein', brettFarbe: 0xe0d2ba, klang: 'stein', schiene: 0xe0a52a, wand: 'stein', wandFarbe: 0xd2c0a0, markise: 0xe0a52a, baeume: false,
    deko(b) { // Felsstufen und Steinhaufen
      for (let i = 0; i < 5; i++) kasten(b, [60 - i * 6, 5, 8], [0, 2.5 + i * 5, -36 - i * 8], material('stein', [0xcbb895, 0xbda986, 0xd6c4a2][i % 3], [14, 1.4])); for (let i = 0; i < 16; i++) { const n = new THREE.Mesh(new THREE.DodecahedronGeometry(0.4 + Math.random() * 0.9), farbe(0xb5a688, { flatShading: true })); b.deko(n, [(i % 2 ? 1 : -1) * (15 + Math.random() * 6), 0.4, -4 - Math.random() * 24], [i, i * 2, 0]); }
    },
  },
  schrottplatz: {
    karte: '#8fa9b8', himmel: [0x4a5f86, 0xf3c39a], sonne: [-22, 15, 8], boden: 'beton', bodenFarbe: 0xb9aea4, huegel: 0x6d6a70, brett: 'beton', brettFarbe: 0xa9b4bc, klang: 'metall', schiene: 0x2f7fa8, wand: 'beton', wandFarbe: 0xa7776a, markise: 0x2f7fa8, baeume: false,
    deko(b) { // Stapel gepresster Autos und ein Kran
      const f = [0x9c4a3a, 0x3f6f93, 0xc99a3a, 0x5a7a5a, 0x8a8f96]; for (const s of [-1, 1]) for (let i = 0; i < 5; i++) for (let k = 0; k < 2 + ((i * 3) % 4); k++) kasten(b, [3.6, 1.1, 2], [s * (17 + (i % 2) * 2), 0.55 + k * 1.12, -4 - i * 5.4], farbe(f[(i + k * 2) % 5], { metalness: 0.4, roughness: 0.6 }), [0, (k % 2) * 0.12, 0]);
      const g = farbe(0xe0a52a); kasten(b, [1.2, 18, 1.2], [-20, 9, -44], g); kasten(b, [24, 1, 1], [-11, 18, -44], g); kasten(b, [0.12, 8, 0.12], [-2, 14, -44], farbe(0x222222)); kasten(b, [3, 0.7, 3], [-2, 9.8, -44], farbe(0x444a50));
    },
  },
};
