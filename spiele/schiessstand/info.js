export default {
  name: 'Schiessstand', farbe: '#f2b84b', besser: 'hoch', best: (n) => `${n} Punkte`,
  kurz: 'Dosen, Flaschen und Scheiben treffen. Jede Serie bringt mehr Geld, dazwischen kaufst du Verbesserungen.',
  erklaerung: 'Drei kurze Durchgänge. Wer ohne Fehlschuss trifft, baut eine Serie auf: Alle 5 Treffer steigt der Verdienst. Was von selbst herunterfällt, zählt auch.',
  steuerung: [['Maus', 'umsehen'], ['Linksklick', 'schiessen'], ['Rechtsklick', 'zielen'], ['R', 'nachladen'], ['1 bis 3', 'Waffe wechseln'], ['A D', 'zur Seite gehen'], ['M', 'Ton'], ['Esc', 'Pause']],
};
