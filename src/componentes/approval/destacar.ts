type Partes = [antes: string, miolo: string, depois: string];

/** Separa, por palavra, o miolo que mudou do começo e do fim iguais. Sem nada em comum, ou sem mudança, `null`: destacar tudo não destaca nada. */
export function destacar(a: string, b: string): [Partes, Partes] | null {
  const x = a.split(/(?<=\s)/), y = b.split(/(?<=\s)/), menor = Math.min(x.length, y.length);
  let i = 0, f = 0;
  while (i < menor && x[i] === y[i]) i++;
  while (f < menor - i && x.at(-1 - f) === y.at(-1 - f)) f++;
  if (a === b || !(i + f)) return null;
  const cortar = (p: string[]): Partes => [p.slice(0, i).join(""), p.slice(i, p.length - f).join(""), p.slice(p.length - f).join("")];
  const [p, q] = [cortar(x), cortar(y)];
  // O espaço depois da palavra não faz parte do que mudou.
  for (const parte of [p, q]) {
    const fim = parte[1].trimEnd();
    if (fim && parte[2]) { parte[2] = parte[1].slice(fim.length) + parte[2]; parte[1] = fim; }
  }
  return [p, q];
}
