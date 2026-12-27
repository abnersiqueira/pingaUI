import type { ReactNode } from "react";
import leitor from "../pecas/so-leitor.module.css";

/** O gráfico para quem não o vê: um resumo, os dados em tabela e a leitura do momento. */
export function ParaLeitor({ titulo, resumo, colunas, linhas, aviso }: { titulo: string; resumo?: string; colunas: string[]; linhas: ReactNode[][]; aviso?: string }) {
  return (
    <div className={leitor.srOnly}>
      {resumo ? <p>{resumo}</p> : null}
      {linhas.length ? <table><caption>{titulo}</caption><thead><tr>{colunas.map((c, i) => <th key={i} scope="col">{c}</th>)}</tr></thead><tbody>{linhas.map((l, i) => <tr key={i}>{l.map((v, k) => k ? <td key={k}>{v}</td> : <th key={k} scope="row">{v}</th>)}</tr>)}</tbody></table> : null}
      <p aria-live="polite" aria-atomic="true">{aviso}</p>
    </div>
  );
}
