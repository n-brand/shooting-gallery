import { zeit } from '../../gemeinsam/anzeige.js';
export default {
  name: 'Parcours auf Zeit', farbe: '#6fc79a', besser: 'tief', best: (n) => zeit(n),
  kurz: 'Durch die Strecke laufen, alle Ziele treffen, Bestzeit und Medaille holen.',
  erklaerung: 'Jedes Tor geht erst auf, wenn alle Ziele im Abschnitt getroffen sind. Wer in eine Lücke fällt, steht sofort wieder am letzten Tor, nur die Zeit läuft weiter.',
  steuerung: [['W A S D', 'laufen'], ['Umschalt', 'rennen'], ['Leertaste', 'springen'], ['Linksklick', 'schiessen'], ['R', 'nachladen'], ['1 bis 3', 'Waffe wechseln'], ['N', 'sofort neu starten'], ['Esc', 'Pause']],
};
