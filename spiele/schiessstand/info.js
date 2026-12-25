export default {
  name: 'Schiessstand', farbe: '#f2b84b', besser: 'hoch', best: (n) => `${n} Punkte`,
  kurz: 'Drei Stände zum Freischalten: Dosen, Flaschen und Scheiben treffen, Serien aufbauen, Knalldosen zünden. Zum Schluss zerlegst du ein Bauwerk.',
  erklaerung: 'Drei kurze Durchgänge, dann das Finale. Wer ohne Fehlschuss trifft, baut eine Serie auf: Alle 5 Treffer steigt der Verdienst. Schwarze Knalldosen räumen ihre Nachbarn mit ab.',
  steuerung: [['Maus', 'umsehen'], ['Linksklick', 'schiessen'], ['Rechtsklick', 'zielen'], ['R', 'nachladen'], ['Ziffern', 'Waffe wechseln'], ['A D', 'zur Seite gehen'], ['T', 'Finale neu aufbauen'], ['M', 'Ton'], ['Esc', 'Pause']],
};
