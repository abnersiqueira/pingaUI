import { Children, type ReactNode } from "react";

/** Junta textos vizinhos em um elemento que pode encolher. Um texto solto numa linha flex não pode, e vaza com uma palavra longa. */
export function conteudo(children: ReactNode): ReactNode {
  const partes: ReactNode[] = [];
  let texto = "";
  const fechar = () => {
    if (texto.trim()) partes.push(<span key={`texto-${partes.length}`} data-text="">{texto}</span>);
    texto = "";
  };
  for (const parte of Children.toArray(children)) {
    if (typeof parte === "string" || typeof parte === "number" || typeof parte === "bigint") { texto += parte; continue; }
    fechar();
    partes.push(parte);
  }
  fechar();
  return partes;
}
