export default {
  name: 'Zerstörung', farbe: '#e8705a', besser: 'hoch', best: (n) => `${n} von 9 Sternen`,
  kurz: 'Auto, Mauer und Turm mit möglichst wenig Schuss zerlegen. Je Ziel gibt es bis zu 3 Sterne.',
  erklaerung: 'Zerlege nacheinander ein Auto, eine Mauer und einen Turm. Jeder Schuss zählt: Wer die schwache Stelle findet, braucht nur einen oder zwei. Rot heisst explosiv.',
  steuerung: [['Linksklick', 'schiessen'], ['Rechtsklick', 'zielen'], ['1 bis 4', 'Waffe wechseln'], ['W A S D', 'gehen'], ['T', 'Ziel neu aufbauen'], ['R', 'nachladen'], ['Esc', 'Pause']],
};
