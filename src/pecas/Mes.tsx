import type { HTMLAttributes, KeyboardEvent } from "react";
import { chaveDoDia, diaPelaTecla, diaPorExtenso, formatar, mesmoDia, mesmoMes, nomeDoMes, semanasDoMes, somarDias } from "./calendario";
import css from "./mes.module.css";

interface MesProps {
  /** O primeiro dia do mês. Sem ele, as casas ficam vazias: no servidor ainda não se sabe que dia é hoje. */
  mes?: Date;
  hoje?: Date;
  locale: string;
  inicioDaSemana?: number;
  /** O dia que o Tab alcança. */
  parada?: Date;
  /** Mostra os dias dos meses vizinhos. */
  vizinhos?: boolean;
  /** Para que lado o mês chegou: -1, 0 ou 1. */
  rumo?: number;
  desligado: (dia: Date) => boolean;
  escolhido: (dia: Date) => boolean;
  /** O que mais marcar na casa do dia, como a faixa de um período. */
  marcas?: (dia: Date) => Record<`data-${string}`, "" | undefined>;
  aoEscolher: (dia: Date) => void;
  /** As setas pedem outro dia; quem usa troca o mês, se preciso, e leva o foco. */
  aoAndar: (dia: Date) => void;
  aoApontar?: (dia: Date | null) => void;
}

/** A grade de um mês: seis semanas, com os nomes dos dias em cima. */
export function Mes({ mes, hoje, locale, inicioDaSemana = 0, parada, vizinhos = false, rumo = 0, desligado, escolhido, marcas, aoEscolher, aoAndar, aoApontar }: MesProps) {
  const domingo = new Date(2023, 0, 1), dias = Array.from({ length: 7 }, (_, i) => formatar(locale, { weekday: "long" }).format(somarDias(domingo, i + inicioDaSemana)));
  const daCasa = (alvo: EventTarget) => { const chave = (alvo as Element).closest<HTMLElement>("[data-date]")?.dataset.date; if (!chave) return; const [a, m, d] = chave.split("-").map(Number); return new Date(a!, m! - 1, d); };
  const teclar = (event: KeyboardEvent) => { const dia = daCasa(event.target), novo = dia && diaPelaTecla(event, dia, inicioDaSemana, desligado); if (novo) { event.preventDefault(); aoAndar(novo); } };
  const ouvir: HTMLAttributes<HTMLElement> = { onClick: e => { const dia = daCasa(e.target); if (dia && !desligado(dia)) aoEscolher(dia); }, onKeyDown: teclar, ...(aoApontar ? { onPointerOver: e => { const dia = daCasa(e.target); if (dia && !desligado(dia) && e.pointerType === "mouse") aoApontar(dia); }, onPointerLeave: () => aoApontar(null) } : {}) };
  return (
    <div role="grid" aria-label={mes ? nomeDoMes(mes, locale) : undefined} aria-busy={mes ? undefined : true} className={css.mes} {...ouvir}>
      <div role="row" className={css.semana}>{dias.map(nome => <span key={nome} role="columnheader" aria-label={nome}>{nome.slice(0, 2)}</span>)}</div>
      <div role="rowgroup" key={mes ? chaveDoDia(mes) : ""} className={css.dias} data-rumo={rumo || undefined}>
        {(mes ? semanasDoMes(mes, inicioDaSemana) : Array.from({ length: 6 }, () => Array<null>(7).fill(null))).map((semana, s) => (
          <div key={s} role="row" className={css.semana}>
            {semana.map((dia, d) => {
              if (!dia || (!vizinhos && !mesmoMes(dia, mes!))) return <span key={d} role="gridcell" />;
              return (
                <span key={d} role="gridcell" aria-selected={escolhido(dia)} {...marcas?.(dia)}>
                  <button type="button" data-date={chaveDoDia(dia)} aria-label={diaPorExtenso(dia, locale)} aria-current={mesmoDia(dia, hoje) ? "date" : undefined} disabled={desligado(dia)} tabIndex={mesmoDia(dia, parada) ? 0 : -1} data-fora={mesmoMes(dia, mes!) ? undefined : ""}>{dia.getDate()}</button>
                </span>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

/** Leva o foco ao dia, dentro de `raiz`. */
export const focarDia = (raiz: Element | null, dia: Date | undefined) => dia && raiz?.querySelector<HTMLElement>(`[data-date="${chaveDoDia(dia)}"]:not(:disabled)`)?.focus({ preventScroll: true });
