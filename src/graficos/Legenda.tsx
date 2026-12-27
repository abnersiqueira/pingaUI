import type { CSSProperties } from "react";
import css from "./grafico.module.css";

export interface ItemDaLegenda { key: string; label: string; cor: string; linha?: "" | "tracejada" }

/** Um botão por série: apertado, ela está à vista. */
export function Legenda({ rotulo, itens, ocultas, aoMudar }: { rotulo: string; itens: ItemDaLegenda[]; ocultas: string[]; aoMudar: (ocultas: string[]) => void }) {
  return (
    <div role="group" aria-label={rotulo} className={css.legenda}>
      {itens.map(({ key, label, cor, linha }) => { const oculta = ocultas.includes(key); return <button key={key} type="button" className={css.serie} aria-pressed={!oculta} style={{ "--_cor": cor } as CSSProperties} onClick={() => aoMudar(oculta ? ocultas.filter(k => k !== key) : [...ocultas, key])}><i data-linha={linha} aria-hidden="true" />{label}</button>; })}
    </div>
  );
}
