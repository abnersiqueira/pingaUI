/** O lugar de cada item. Quem continua fica onde estava, quem sai deixa a vaga, e quem chega ocupa a primeira livre: nada muda de lugar sob o ponteiro. */
export function alocar(antes: (string | null)[], ids: string[]): (string | null)[] {
  const presentes = new Set(ids), lugares = antes.map(id => (id !== null && presentes.has(id) ? id : null)), sentados = new Set(lugares);
  let livre = 0;
  for (const id of ids) {
    if (sentados.has(id)) continue;
    sentados.add(id);
    while (livre < lugares.length && lugares[livre] !== null) livre++;
    lugares[livre] = id;
  }
  while (lugares.at(-1) === null) lugares.pop();
  return lugares;
}
