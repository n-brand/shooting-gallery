export default {
  name: 'Waffen-Werkstatt', farbe: '#7fb7d9', besser: 'hoch', best: (n) => `${n} $ Lohn`,
  kurz: 'Kundenauftrag lesen, Waffe aus Teilen zusammensetzen, am Stand testen und abgeben.',
  erklaerung: 'Drei Kundenaufträge. Wähle Teile, bis alle Wünsche grün sind und das Budget reicht. Am Teststand merkst du, wie sich deine Waffe schiesst.',
  steuerung: [['Maus', 'Teile wählen, umsehen'], ['Linksklick', 'schiessen'], ['Rechtsklick', 'zielen'], ['R', 'nachladen'], ['F', 'Test beenden'], ['Esc', 'Pause']],
};
