let ponteiro = false, apertado = false;
const soltar = ["pointerup", "pointercancel"];
const anotar = ({ type }: Event) => { ponteiro = type !== "keydown"; apertado = type === "pointerdown"; };

/** Acompanha a última entrada da pessoa. Chamar de novo não repete: o ouvinte é o mesmo. */
export const ouvirEntrada = () => { for (const tipo of ["keydown", "pointerdown", ...soltar]) addEventListener(tipo, anotar, true); };

/**
 * Chama `fim` na hora se a última entrada foi o teclado; senão, depois do ponteiro solto e de um quadro. Uma mensagem que
 * abre antes disso tira o botão de baixo do clique. Devolve como desistir.
 */
export function aoSoltar(fim: () => void): () => void {
  let vale = true;
  const abrir = () => { requestAnimationFrame(() => { if (vale) fim(); }); };
  if (!ponteiro) fim();
  else if (!apertado) abrir();
  else for (const tipo of soltar) addEventListener(tipo, abrir, { once: true });
  return () => { vale = false; };
}
