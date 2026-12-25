// Alle Zahlen zum Einstellen an einem Ort. Zeiten in Sekunden, Strecken in Metern, Geld in Spielgeld.

export const START_GELD = 450;
// Knöpfe im Cheat-Menü. GELD_MAX begrenzt nur die Cheats, damit der Kontostand beim Speichern eine gültige Zahl bleibt.
export const CHEATS = { plus: 1000, mal: 10 };
export const GELD_MAX = 1e12;

// Drehung in rad je Mauspunkt bei Reglerstellung 100 %
export const MAUS_GRUND = 0.0008;

// schaden/stoss je Kugel, takt = Pause zwischen zwei Schuss, rueckstoss = Kamera-Kick (rad), wert = Grundwert,
// mehrzahl = Überschrift in Laden und Register
export const WAFFEN = {
  pistole: {
    mehrzahl: 'Pistolen', wert: 100, schaden: 12, stoss: 5, magazin: 12, takt: 0.17, kugeln: 1, reichweite: 120,
    streuung: 0.010, streuungZiel: 0.002, zoom: 1.45, rueckstoss: 0.022, nachladen: 1.15, dicke: 0.025,
  },
  schrotflinte: {
    mehrzahl: 'Schrotflinten', wert: 150, schaden: 8, stoss: 4, magazin: 6, takt: 0.72, kugeln: 10, reichweite: 60,
    streuung: 0.062, streuungZiel: 0.044, zoom: 1.25, rueckstoss: 0.065, nachladen: 2.0, dicke: 0.02,
  },
  scharfschuetzengewehr: {
    mehrzahl: 'Gewehre', wert: 220, schaden: 80, stoss: 22, magazin: 5, takt: 0.95, kugeln: 1, reichweite: 500,
    streuung: 0.022, streuungZiel: 0, zoom: 5, rueckstoss: 0.075, nachladen: 2.2, dicke: 0.02, fernrohr: true,
  },
  automatik: {
    mehrzahl: 'Automatikwaffen', wert: 200, schaden: 7, stoss: 3, magazin: 30, takt: 0.085, kugeln: 1, reichweite: 130,
    streuung: 0.022, streuungZiel: 0.008, zoom: 1.6, rueckstoss: 0.01, nachladen: 2, dicke: 0.02, dauerfeuer: true,
  },
  granatwerfer: {
    mehrzahl: 'Granatwerfer', wert: 280, schaden: 90, stoss: 0, magazin: 4, takt: 0.85, kugeln: 1, reichweite: 200,
    streuung: 0.006, streuungZiel: 0.001, zoom: 1.3, rueckstoss: 0.06, nachladen: 2.4, dicke: 0.05,
    granate: { tempo: 34, schwerkraft: 11, radius: 4.2, wucht: 11 },
  },
};

// Waffen. Genaue Bezeichnung = art, magazin und mag, zum Beispiel "Maschinenpistole, 30-Schuss-Magazin". Die Grundform heisst wie ihre Waffenart.
// stufen = Seltenheiten, in denen es sie gibt (Index in STUFEN). werte = nur, was von WAFFEN abweicht.
// Legendäre sind besondere Designs einer normalen Waffe (basis): Sie übernehmen deren Bezeichnung und Werte, ihr eigenes werte kommt obendrauf.
const NORMAL = [0, 1, 2, 3], LEGENDE = [4], MAG = '-Schuss-Magazin', TROMMEL = '-Schuss-Trommel', ROEHRE = ' Patronen im Röhrenmagazin';
export const FORMEN = {
  pistole: { typ: 'pistole', name: 'Pistole', art: 'Halbautomatische Pistole', mag: MAG, stufen: NORMAL },
  taschenpistole: { typ: 'pistole', name: 'Taschenpistole', art: 'Kompaktpistole', mag: MAG, stufen: NORMAL, werte: { magazin: 8, takt: 0.13, streuung: 0.014, rueckstoss: 0.015, nachladen: 0.75 } },
  revolver: { typ: 'pistole', name: 'Revolver', art: 'Trommelrevolver', mag: TROMMEL, stufen: NORMAL, werte: { magazin: 6, schaden: 22, stoss: 9, takt: 0.3, streuung: 0.007, streuungZiel: 0.0012, rueckstoss: 0.038, nachladen: 1.5 } },
  matchpistole: { typ: 'pistole', name: 'Matchpistole', art: 'Sportpistole mit Leuchtpunktvisier', mag: MAG, stufen: NORMAL, werte: { magazin: 10, takt: 0.2, streuung: 0.006, streuungZiel: 0.0006, zoom: 1.9, rueckstoss: 0.018, nachladen: 1.3 } },
  drachenzahn: { typ: 'pistole', basis: 'pistole', name: 'Drachenzahn', stufen: LEGENDE, text: 'Der Schlitten ist ein Drachenkopf und speit Funken.', werte: { magazin: 15, takt: 0.15, stoss: 7 } },
  eisblume: { typ: 'pistole', basis: 'pistole', name: 'Eisblume', stufen: LEGENDE, text: 'Aus klarem Eis geschliffen, bleibt eiskalt ruhig.', werte: { streuung: 0.006, streuungZiel: 0.0008, rueckstoss: 0.01, nachladen: 0.95 } },
  goldrausch: { typ: 'pistole', basis: 'revolver', name: 'Goldrausch', stufen: LEGENDE, text: 'Graviertes Gold, Elfenbein und Rubine in der Trommel.', werte: { magazin: 8, schaden: 24, stoss: 10, takt: 0.26, rueckstoss: 0.034 } },
  neonviper: { typ: 'pistole', basis: 'pistole', name: 'Neonviper', art: 'Vollautomatische Pistole', stufen: LEGENDE, text: 'Eine leuchtende Schlange windet sich um den Lauf.', werte: { magazin: 24, takt: 0.1, streuung: 0.015, rueckstoss: 0.011, nachladen: 1.5, dauerfeuer: true } },

  schrotflinte: { typ: 'schrotflinte', name: 'Schrotflinte', art: 'Vorderschaft-Schrotflinte', mag: ROEHRE, stufen: NORMAL },
  doppelflinte: { typ: 'schrotflinte', name: 'Doppelflinte', art: 'Doppelläufige Flinte', mag: ' Patronen', stufen: NORMAL, werte: { magazin: 2, takt: 0.25, kugeln: 14, nachladen: 1.2, rueckstoss: 0.085, streuung: 0.056 } },
  trommelflinte: { typ: 'schrotflinte', name: 'Trommelflinte', art: 'Halbautomatische Flinte', mag: TROMMEL, stufen: NORMAL, werte: { magazin: 10, takt: 0.5, kugeln: 8, nachladen: 2.7, rueckstoss: 0.055, streuung: 0.07 } },
  stummelflinte: { typ: 'schrotflinte', name: 'Stummelflinte', art: 'Kurze Vorderschaftflinte', mag: ROEHRE, stufen: NORMAL, werte: { magazin: 4, takt: 0.6, kugeln: 12, nachladen: 1.4, streuung: 0.09, streuungZiel: 0.07 } },
  donnerbuechse: { typ: 'schrotflinte', basis: 'stummelflinte', name: 'Donnerbüchse', stufen: LEGENDE, text: 'Alte Piratenbüchse mit Messingtrichter.', werte: { magazin: 3, takt: 0.9, kugeln: 20, stoss: 5, nachladen: 1.7, rueckstoss: 0.1, streuung: 0.085, streuungZiel: 0.06 } },
  haifisch: { typ: 'schrotflinte', basis: 'schrotflinte', name: 'Haifisch', stufen: LEGENDE, text: 'Bei jedem Schuss schnappt das Maul zu.', werte: { magazin: 8, takt: 0.6, kugeln: 11, streuung: 0.052, streuungZiel: 0.034 } },
  popcornkanone: { typ: 'schrotflinte', basis: 'trommelflinte', name: 'Popcornkanone', art: 'Vollautomatische Flinte', stufen: LEGENDE, text: 'Frisch vom Jahrmarkt, der Eimer ist randvoll.', werte: { magazin: 14, takt: 0.32, kugeln: 7, nachladen: 2.5, rueckstoss: 0.032, streuung: 0.068, dauerfeuer: true } },
  kuerbiskoenig: { typ: 'schrotflinte', basis: 'schrotflinte', name: 'Kürbiskönig', stufen: LEGENDE, text: 'Gekrönt, geschnitzt und von innen beleuchtet.', werte: { magazin: 7, kugeln: 13, takt: 0.66, nachladen: 1.7 } },

  scharfschuetzengewehr: { typ: 'scharfschuetzengewehr', name: 'Scharfschützengewehr', art: 'Repetiergewehr mit Zielfernrohr', mag: MAG, stufen: NORMAL },
  jagdbuechse: { typ: 'scharfschuetzengewehr', name: 'Jagdbüchse', art: 'Repetierbüchse mit Zielfernrohr', mag: MAG, stufen: NORMAL, werte: { magazin: 4, takt: 0.75, zoom: 3.5, streuung: 0.016, rueckstoss: 0.06, nachladen: 1.7 } },
  unterhebelbuechse: { typ: 'scharfschuetzengewehr', name: 'Unterhebelbüchse', art: 'Unterhebelrepetierer', mag: ROEHRE, stufen: NORMAL, werte: { magazin: 8, schaden: 50, stoss: 14, takt: 0.5, zoom: 2, fernrohr: false, streuung: 0.012, streuungZiel: 0.001, rueckstoss: 0.045, nachladen: 2.6 } },
  schweresgewehr: { typ: 'scharfschuetzengewehr', name: 'Schweres Gewehr', art: 'Schweres Präzisionsgewehr', mag: MAG, stufen: NORMAL, werte: { magazin: 3, schaden: 95, stoss: 32, takt: 1.25, zoom: 7, streuung: 0.03, rueckstoss: 0.11, nachladen: 2.6 } },
  sternenjaeger: { typ: 'scharfschuetzengewehr', basis: 'scharfschuetzengewehr', name: 'Sternenjäger', stufen: LEGENDE, text: 'Kleine Planeten kreisen um den Lauf.', werte: { magazin: 7, takt: 0.85, zoom: 6, streuung: 0.017 } },
  blitzfaenger: { typ: 'scharfschuetzengewehr', basis: 'schweresgewehr', name: 'Blitzfänger', stufen: LEGENDE, text: 'Kupferspule unter Strom, der Blitz trifft auch knapp daneben.', werte: { magazin: 5, takt: 0.95, dicke: 0.09, nachladen: 2 } },
  phoenix: { typ: 'scharfschuetzengewehr', basis: 'jagdbuechse', name: 'Phönix', stufen: LEGENDE, text: 'Flügel aus Glut. Kaum leer, schon wieder geladen.', werte: { magazin: 6, nachladen: 1 } },
  zuckerstange: { typ: 'scharfschuetzengewehr', basis: 'scharfschuetzengewehr', name: 'Zuckerstange', stufen: LEGENDE, text: 'Lebkuchen, Zuckerguss und eine Stange mit Drall.', werte: { magazin: 9, takt: 0.62, zoom: 4, rueckstoss: 0.045, streuung: 0.018 } },

  automatik: { typ: 'automatik', name: 'MP5', art: 'Maschinenpistole', mag: MAG, stufen: NORMAL },
  mp7: { typ: 'automatik', name: 'MP7', art: 'Maschinenpistole', mag: MAG, stufen: NORMAL, werte: { magazin: 40, takt: 0.065, schaden: 6, stoss: 2.5, streuung: 0.024, rueckstoss: 0.008, nachladen: 1.7 } },
  g36c: { typ: 'automatik', name: 'G36C', art: 'Karabiner', mag: MAG, stufen: NORMAL, werte: { takt: 0.08, schaden: 11, stoss: 4, streuung: 0.018, streuungZiel: 0.005, zoom: 1.8, rueckstoss: 0.013, nachladen: 2.2 } },
  g36: { typ: 'automatik', name: 'G36', art: 'Sturmgewehr', mag: MAG, stufen: NORMAL, werte: { takt: 0.09, schaden: 12, stoss: 4.5, streuung: 0.016, streuungZiel: 0.003, zoom: 3, rueckstoss: 0.014, nachladen: 2.4 } },
  akm: { typ: 'automatik', name: 'AKM', art: 'Sturmgewehr', mag: MAG, stufen: NORMAL, werte: { takt: 0.11, schaden: 14, stoss: 6, streuung: 0.024, streuungZiel: 0.007, zoom: 1.8, rueckstoss: 0.019, nachladen: 2.5 } },
  mg: { typ: 'automatik', name: 'Maschinengewehr', art: 'Leichtes Maschinengewehr', mag: MAG, stufen: NORMAL, werte: { magazin: 60, takt: 0.09, stoss: 4, streuung: 0.023, zoom: 1.8, rueckstoss: 0.012, nachladen: 2.8 } },
  mg34: { typ: 'automatik', name: 'MG34', art: 'Maschinengewehr', mag: '-Schuss-Gurt', stufen: NORMAL, werte: { magazin: 300, takt: 0.067, schaden: 14, stoss: 5, streuung: 0.034, streuungZiel: 0.013, rueckstoss: 0.017, nachladen: 5 } },
  emp: { typ: 'automatik', basis: 'g36', name: 'EMP', stufen: LEGENDE, text: 'Kupferspulen und Leuchtringe, jeder Schuss ein Stromstoss.', werte: { takt: 0.12, dicke: 0.07, streuung: 0.012, rueckstoss: 0.01 } },
  gluecksrad: { typ: 'automatik', basis: 'mg34', name: 'Glücksrad', stufen: LEGENDE, text: 'Jeder Schuss dreht ein Feld weiter, jede volle Runde klingelt.', werte: { takt: 0.06, streuung: 0.028, nachladen: 4 } },
  bienenkorb: { typ: 'automatik', basis: 'automatik', name: 'Bienenkorb', stufen: LEGENDE, text: 'Honigwaben als Lauf, und der Schwarm fliegt mit.', werte: { magazin: 45, takt: 0.07, nachladen: 1.6 } },
  dampflok: { typ: 'automatik', basis: 'mg', name: 'Dampflok', stufen: LEGENDE, text: 'Mit jedem Schuss rollen die Räder weiter, alle 16 pfeift sie.', werte: { magazin: 80, takt: 0.08, nachladen: 2.4 } },

  granatwerfer: { typ: 'granatwerfer', name: 'Granatwerfer', art: 'Revolver-Granatwerfer', mag: '-Granaten-Trommel', stufen: NORMAL },
  einzelrohr: { typ: 'granatwerfer', name: 'Einzelrohr', art: 'Kipplauf-Granatwerfer', mag: ' Granate', stufen: NORMAL, werte: { magazin: 1, nachladen: 1.05, streuung: 0.003, granate: { tempo: 48, schwerkraft: 9 } } },
  vierling: { typ: 'granatwerfer', name: 'Vierling', art: 'Vierläufiger Granatwerfer', mag: ' Granaten', stufen: NORMAL, werte: { takt: 0.35, nachladen: 3, streuung: 0.018 } },
  handmoerser: { typ: 'granatwerfer', name: 'Handmörser', art: 'Kurzer Vorderlader-Mörser', mag: ' Granaten', stufen: NORMAL, werte: { magazin: 2, takt: 1.1, nachladen: 1.8, rueckstoss: 0.08, granate: { tempo: 26, schwerkraft: 13 } } },
  feuerwerk: { typ: 'granatwerfer', basis: 'granatwerfer', name: 'Feuerwerk', stufen: LEGENDE, text: 'Sechs Raketen im Bündel, jede platzt in bunte Sterne.', werte: { magazin: 6, takt: 0.55, granate: { tempo: 40, schwerkraft: 8 } } },
  vulkan: { typ: 'granatwerfer', basis: 'handmoerser', name: 'Vulkan', stufen: LEGENDE, text: 'Glühender Fels. Wenige Schüsse, dafür ein grösserer Krater.', werte: { magazin: 3, takt: 1, granate: { radius: 4.8 } } },
  krake: { typ: 'granatwerfer', basis: 'granatwerfer', name: 'Krake', stufen: LEGENDE, text: 'Acht Arme, acht Schuss.', werte: { magazin: 8, takt: 0.7, nachladen: 3.2 } },
  drehorgel: { typ: 'granatwerfer', basis: 'vierling', name: 'Drehorgel', art: 'Mehrläufiger Granatwerfer', stufen: LEGENDE, text: 'Spielt mit jedem Schuss ein Stück vom lieben Augustin.', werte: { magazin: 5, takt: 0.5, rueckstoss: 0.045, nachladen: 2 } },
};

// Farben und Designs, die es für jede normale Waffe gibt. stufe = Seltenheit. Wie sie aussehen, steht in gemeinsam/designs.js.
export const DESIGNS = {
  werk: { name: 'Ab Werk', stufe: 0 },
  tannengruen: { name: 'Tannengrün', stufe: 1 }, wuestensand: { name: 'Wüstensand', stufe: 1 }, marineblau: { name: 'Marineblau', stufe: 1 }, ziegelrot: { name: 'Ziegelrot', stufe: 1 }, schneeweiss: { name: 'Schneeweiss', stufe: 1 },
  blaustreif: { name: 'Blaustreif', stufe: 2 }, waldtarn: { name: 'Waldtarn', stufe: 2 }, zielflagge: { name: 'Zielflagge', stufe: 2 }, marienkaefer: { name: 'Marienkäfer', stufe: 2 }, zebra: { name: 'Zebra', stufe: 2 },
  waben: { name: 'Violette Waben', stufe: 3 }, flammen: { name: 'Flammenmeer', stufe: 3 }, tiger: { name: 'Tigerfell', stufe: 3 }, polarlicht: { name: 'Polarlicht', stufe: 3 },
  gold: { name: 'Vergoldet', stufe: 4, alt: true }, // nur noch in alten Spielständen
};

export const PLAETZE = 5; // so viele eigene Waffen kommen höchstens in eine Runde mit

// Angebote im Laden wechseln nach der Uhr des Geräts: täglich um Mitternacht, die Legendäre am Montag
export const ANGEBOT = { proTag: 2, stufen: { 1: 2, 2: 1 }, faktor: 1.15 }; // stufen = Gewicht je Seltenheit, faktor auf den Wert

// wert = Faktor auf den Grundwert.
// verdienst = Zuschlag auf verdientes Geld, ruhe = weniger Rückstoss. Leihwaffen haben keinen Bonus.
export const STUFEN = [
  { id: 'gewoehnlich', name: 'Gewöhnlich', farbe: '#a9b4c0', wert: 1, verdienst: 0.05, ruhe: 0 },
  { id: 'ungewoehnlich', name: 'Ungewöhnlich', farbe: '#5fc46a', wert: 1.8, verdienst: 0.10, ruhe: 0.05 },
  { id: 'selten', name: 'Selten', farbe: '#4b9bff', wert: 3.5, verdienst: 0.20, ruhe: 0.10 },
  { id: 'episch', name: 'Episch', farbe: '#b26bff', wert: 8, verdienst: 0.35, ruhe: 0.15 },
  { id: 'legendaer', name: 'Legendär', farbe: '#ffb02e', wert: 25, verdienst: 0.60, ruhe: 0.20 },
];

// chancen in Prozent je Stufe (Summe 100), typen = nur diese Waffenarten, garantie = spätestens jede nach-te Kiste ist mindestens stufe.
// Der Inhalt ist im Schnitt rund 80 % des Preises wert, das prüft test/kisten.test.js.
export const KISTEN = {
  holz: { name: 'Holzkiste', text: 'Günstig, meist Alltagsware.', preis: 250, chancen: [75, 20, 4.2, 0.7, 0.1] },
  jahrmarkt: { name: 'Jahrmarktkiste', text: 'Von allem etwas.', preis: 400, chancen: [55, 27, 12, 5, 1], garantie: { nach: 10, stufe: 2 } },
  automatik: { name: 'Automatikkiste', text: 'Nur Automatikwaffen.', preis: 500, chancen: [45, 30, 17, 6.5, 1.5], typen: ['automatik'], garantie: { nach: 10, stufe: 2 } },
  gold: { name: 'Goldkiste', text: 'Nichts Gewöhnliches mehr.', preis: 700, chancen: [0, 50, 35, 13, 2] },
  diamant: { name: 'Diamantkiste', text: 'Mindestens selten.', preis: 1250, chancen: [0, 0, 60, 33, 7] },
  legenden: { name: 'Legendenkiste', text: 'Im Schnitt ist jede vierte legendär.', preis: 2400, chancen: [0, 0, 0, 75, 25] },
};
export const KISTEN_ANZAHL = [1, 2, 3, 4, 5, 10]; // so viele lassen sich auf einmal öffnen
export const BAND = { dauer: 5.4, versatz: 0.35 }; // Sekunden, bis das Band steht, und wie viel später jedes weitere
export const ZUSTAND_MIN = 0.15; // Zustand ist gleichverteilt zwischen ZUSTAND_MIN und 1

// Wert = Grundwert x Stufe x (zustandSockel + (1 - zustandSockel) x Zustand)
export const ZUSTAND_SOCKEL = 0.5;
export const ZUSTAENDE = [
  { ab: 0.9, name: 'Fabrikneu' }, { ab: 0.65, name: 'Gut' }, { ab: 0.4, name: 'Gebraucht' }, { ab: 0, name: 'Abgenutzt' },
];
export const DIREKTKAUF_FAKTOR = 1.3; // Direktkauf (immer Zustand 100 %) kostet Wert x Faktor

// Verbesserungen gelten an jedem Stand. stufen = Preise, wirkung = je Stufe
export const VERBESSERUNGEN = {
  magazin: { name: 'Grösseres Magazin', text: '+25 % Schuss je Stufe', wirkung: 0.25, preise: [80, 180, 350] },
  nachladen: { name: 'Schneller nachladen', text: '−15 % Ladezeit je Stufe', wirkung: 0.15, preise: [80, 180, 350] },
  ruhe: { name: 'Ruhige Hand', text: '−18 % Rückstoss je Stufe', wirkung: 0.18, preise: [60, 140, 280] },
  verdienst: { name: 'Mehr Verdienst', text: '+10 % Geld je Stufe', wirkung: 0.10, preise: [120, 260, 500] },
};

// ---- Schiessstand ----
export const SCHIESSSTAND = {
  durchgaenge: [
    { name: 'Dosen und Flaschen', dauer: 35 },
    { name: 'Bewegliche Scheiben', dauer: 35 },
    { name: 'Alles zusammen', dauer: 45 },
  ],
  // preis = einmalig freischalten, geld = Faktor auf den Verdienst, tempo = Scheiben, knall = Anteil Knalldosen,
  // tellerAb = ab welchem Durchgang (0 bis 2) Teller fliegen, sterne = Punkte für 1, 2, 3 Sterne
  staende: {
    jahrmarkt: { name: 'Jahrmarkt', text: 'Dosen, Flaschen und ein Turm zum Schluss.', preis: 0, geld: 1, tempo: 1, knall: 0.08, tellerAb: 2, finale: 'turm', sterne: [2000, 4500, 8000] },
    steinbruch: { name: 'Steinbruch', text: 'Schnellere Scheiben, mehr Knalldosen, zum Schluss eine Mauer.', preis: 500, geld: 1.3, tempo: 1.35, knall: 0.14, tellerAb: 1, finale: 'mauer', sterne: [2000, 4500, 7500] },
    schrottplatz: { name: 'Schrottplatz', text: 'Teller in jedem Durchgang, rasante Scheiben, zum Schluss ein Auto.', preis: 1200, geld: 1.7, tempo: 1.7, knall: 0.2, tellerAb: 0, finale: 'auto', sterne: [2500, 5000, 8500] },
  },
  finale: { punkteJeStern: 500, geldJeStern: 25 },
  geld: { dose: 2, flasche: 2, knalldose: 3, scheibe: 3, teller: 4, gold: 15 },
  serieSchritt: 5,        // alle 5 Treffer steigt der Faktor
  serieFaktor: 0.5,       // um so viel
  serieMax: 3,
  goldAlle: 9,            // etwa alle x Sekunden eine goldene Dose
};

// Bauwerke im Finale
export const BAUWERKE = {
  // sterne: [Schuss für 3 Sterne, für 2 Sterne]; anteil = so viel muss kaputt sein
  auto: { name: 'Auto', anteil: 0.9, sterne: [1, 3] },
  mauer: { name: 'Mauer', anteil: 0.75, sterne: [1, 4] },
  turm: { name: 'Turm', anteil: 0.75, sterne: [1, 4] },
};

export const LAUFEN = { tempo: 5.2, rennen: 8.2, sprung: 7.2, schwerkraft: 19, stufe: 0.45, augen: 1.65, radius: 0.35, hoehe: 1.75 };
