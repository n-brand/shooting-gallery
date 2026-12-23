// Alle Zahlen zum Einstellen an einem Ort. Zeiten in Sekunden, Strecken in Metern, Geld in Spielgeld.

export const START_GELD = 450;

// Drehung in rad je Mauspunkt bei Reglerstellung 100 %
export const MAUS_GRUND = 0.0008;

// schaden/stoss je Kugel, takt = Pause zwischen zwei Schuss, rueckstoss = Kamera-Kick (rad), wert = Grundwert
export const WAFFEN = {
  pistole: {
    name: 'Pistole', wert: 100, schaden: 12, stoss: 5, magazin: 12, takt: 0.17, kugeln: 1, reichweite: 120,
    streuung: 0.010, streuungZiel: 0.002, zoom: 1.45, rueckstoss: 0.022, nachladen: 1.15, dicke: 0.025,
  },
  schrotflinte: {
    name: 'Schrotflinte', wert: 150, schaden: 8, stoss: 4, magazin: 6, takt: 0.72, kugeln: 10, reichweite: 60,
    streuung: 0.062, streuungZiel: 0.044, zoom: 1.25, rueckstoss: 0.065, nachladen: 2.0, dicke: 0.02,
  },
  scharfschuetzengewehr: {
    name: 'Scharfschützengewehr', wert: 220, schaden: 80, stoss: 22, magazin: 5, takt: 0.95, kugeln: 1, reichweite: 500,
    streuung: 0.022, streuungZiel: 0, zoom: 5, rueckstoss: 0.075, nachladen: 2.2, dicke: 0.02, fernrohr: true,
  },
  granatwerfer: {
    name: 'Granatwerfer', wert: 280, schaden: 90, stoss: 0, magazin: 4, takt: 0.85, kugeln: 1, reichweite: 200,
    streuung: 0.006, streuungZiel: 0.001, zoom: 1.3, rueckstoss: 0.06, nachladen: 2.4, dicke: 0.05,
    granate: { tempo: 34, schwerkraft: 11, radius: 4.2, wucht: 11 },
  },
};

// chance in Prozent (Summe 100). wert = Faktor auf den Grundwert.
// verdienst = Zuschlag auf verdientes Geld, ruhe = weniger Rückstoss. Leihwaffen haben keinen Bonus.
export const STUFEN = [
  { id: 'gewoehnlich', name: 'Gewöhnlich', farbe: '#a9b4c0', chance: 55, wert: 1, verdienst: 0.05, ruhe: 0 },
  { id: 'ungewoehnlich', name: 'Ungewöhnlich', farbe: '#5fc46a', chance: 27, wert: 1.8, verdienst: 0.10, ruhe: 0.05 },
  { id: 'selten', name: 'Selten', farbe: '#4b9bff', chance: 12, wert: 3.5, verdienst: 0.20, ruhe: 0.10 },
  { id: 'episch', name: 'Episch', farbe: '#b26bff', chance: 5, wert: 8, verdienst: 0.35, ruhe: 0.15 },
  { id: 'legendaer', name: 'Legendär', farbe: '#ffb02e', chance: 1, wert: 25, verdienst: 0.60, ruhe: 0.20 },
];

export const KISTE = {
  preis: 400,
  garantieNach: 10,      // spätestens jede 10. Kiste ist mindestens "garantieStufe"
  garantieStufe: 2,      // Index in STUFEN (2 = Selten)
  zustandMin: 0.15,      // Zustand ist gleichverteilt zwischen zustandMin und 1
  dauer: 2.6,            // Animation bis zum Aufdecken
};

// Wert = Grundwert x Stufe x (zustandSockel + (1 - zustandSockel) x Zustand)
export const ZUSTAND_SOCKEL = 0.5;
export const ZUSTAENDE = [
  { ab: 0.9, name: 'Fabrikneu' }, { ab: 0.65, name: 'Gut' }, { ab: 0.4, name: 'Gebraucht' }, { ab: 0, name: 'Abgenutzt' },
];
export const DIREKTKAUF_FAKTOR = 1.3; // Direktkauf (immer Zustand 100 %) kostet Wert x Faktor

// Verbesserungen gelten für alle Testspiele. stufen = Preise, wirkung = je Stufe
export const VERBESSERUNGEN = {
  magazin: { name: 'Grösseres Magazin', text: '+25 % Schuss je Stufe', wirkung: 0.25, preise: [80, 180, 350] },
  nachladen: { name: 'Schneller nachladen', text: '−15 % Ladezeit je Stufe', wirkung: 0.15, preise: [80, 180, 350] },
  ruhe: { name: 'Ruhige Hand', text: '−18 % Rückstoss je Stufe', wirkung: 0.18, preise: [60, 140, 280] },
  verdienst: { name: 'Mehr Verdienst', text: '+10 % Geld je Stufe', wirkung: 0.10, preise: [120, 260, 500] },
};

// ---- Testspiele ----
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

export const ZERSTOERUNG = {
  // sterne: [Schuss für 3 Sterne, für 2 Sterne]; anteil = so viel muss kaputt sein
  auto: { name: 'Auto', anteil: 0.9, sterne: [1, 3] },
  mauer: { name: 'Mauer', anteil: 0.75, sterne: [1, 4] },
  turm: { name: 'Turm', anteil: 0.75, sterne: [1, 4] },
  geldJeStern: 35,
};

export const WERKSTATT = {
  auftraege: 3,           // Aufträge je Runde
  testZeit: 20,
  scheiben: 6,
  jeScheibe: 5,           // Lohn je getroffene Testscheibe
  jeWunsch: 30,           // Lohn je erfüllter Wunsch
  allesErfuellt: 25,      // Zuschlag, wenn alle Wünsche und das Budget passen
  // Grundwerte der leeren Waffe. genau/ruhig/leise: 0 bis 10, gewicht in kg
  grund: { genau: 3, ruhig: 3, leise: 2, gewicht: 0.9, schuss: 0 },
  teile: {
    lauf: { name: 'Lauf', wahl: {
      kurz: { name: 'Kurz', kosten: 15, gewicht: 0.3 }, mittel: { name: 'Mittel', kosten: 25, genau: 2, ruhig: 1, gewicht: 0.6 }, lang: { name: 'Lang', kosten: 45, genau: 4, ruhig: 2, gewicht: 1.2 } } },
    magazin: { name: 'Magazin', wahl: {
      klein: { name: 'Klein', kosten: 5, schuss: 6, gewicht: 0.1 }, mittel: { name: 'Mittel', kosten: 15, schuss: 14, gewicht: 0.3 }, gross: { name: 'Gross', kosten: 30, schuss: 28, ruhig: 1, gewicht: 0.8 } } },
    schaft: { name: 'Schaft', wahl: {
      ohne: { name: 'Ohne', kosten: 0 }, holz: { name: 'Holz', kosten: 20, genau: 1, ruhig: 3, gewicht: 0.9 }, leicht: { name: 'Leicht', kosten: 40, genau: 1, ruhig: 2, gewicht: 0.3 } } },
    visier: { name: 'Visier', wahl: {
      offen: { name: 'Offen', kosten: 5 }, punkt: { name: 'Leuchtpunkt', kosten: 20, genau: 1, gewicht: 0.1 }, fernrohr: { name: 'Fernrohr', kosten: 45, genau: 2, gewicht: 0.4 } } },
    muendung: { name: 'Mündung', wahl: {
      ohne: { name: 'Ohne', kosten: 0 }, bremse: { name: 'Bremse', kosten: 20, ruhig: 2, leise: -1, gewicht: 0.2 }, daempfer: { name: 'Dämpfer', kosten: 35, leise: 6, gewicht: 0.4 } } },
  },
};

export const TRICKSCHUSS = {
  abpraller: 5,
  // sterne je Rätsel: [Schuss für 3 Sterne, für 2 Sterne]
  sterne: [1, 3],
  geldJeStern: 30,
};

export const PARCOURS = {
  medaillen: [
    { name: 'Gold', zeit: 35, geld: 260, farbe: '#ffcf4a' },
    { name: 'Silber', zeit: 50, geld: 190, farbe: '#d5dde6' },
    { name: 'Bronze', zeit: 80, geld: 140, farbe: '#d58a4e' },
  ],
  geldOhne: 90,
};

export const LAUFEN = { tempo: 5.2, rennen: 8.2, sprung: 7.2, schwerkraft: 19, stufe: 0.45, augen: 1.65, radius: 0.35, hoehe: 1.75 };
