"use client";

import { forwardRef, useContext, useId, useImperativeHandle, useReducer, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";
import { juntar } from "../../pecas/aparencia";
import { FontesContexto, lerCitacao, type Fontes, type No } from "./mesa";
import styles from "./sources.module.css";

export interface CitationProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "type"> {
  /** O `id` de uma fonte do `Sources` em volta. */
  sourceId: string;
  /** O que aparece no lugar da citação quando não há essa fonte. */
  children?: ReactNode;
}

const Marca = forwardRef<HTMLButtonElement, Omit<CitationProps, "children"> & { fontes: Fontes }>(function Marca({ sourceId, fontes, className, onClick, onMouseDown, ...props }, ref) {
  const { mesa, classes } = fontes, chave = useId(), botao = useRef<HTMLButtonElement>(null);
  const [, redesenhar] = useReducer((n: number) => n + 1, 0);
  const [no] = useState<No>(() => ({ chave, el: null!, id: sourceId, ids: [sourceId], redesenhar }));
  useImperativeHandle(ref, () => botao.current!, []);
  useIsoLayoutEffect(() => { no.el = botao.current!; return mesa.entrar(no); }, [mesa, no]);
  const { juntas, texto, nome } = lerCitacao(fontes, no.ids), aberta = mesa.aberta === no;
  // A pior situação do grupo aparece antes de abrir.
  const status = (juntas.find(i => i.source.status && i.source.status !== "ready") ?? juntas[0])?.source.status;
  return (
    <button
      aria-label={nome} {...props} ref={botao} type="button" hidden={!juntas.length} className={juntar(styles.numero, styles.citacao, classes.citation, className)}
      data-status={status} aria-haspopup="dialog" aria-expanded={aberta} aria-controls={aberta ? chave : undefined}
      // Apertar a citação aberta tiraria o foco do painel e o fecharia; ao soltar, o clique o reabriria. O Safari não foca botão clicado, então o foco nem viria para cá.
      onMouseDown={e => { onMouseDown?.(e); e.preventDefault(); }}
      onClick={e => { onClick?.(e); if (!e.defaultPrevented) mesa.abrir(aberta ? null : no); }}
    ><span>{texto}</span></button>
  );
});

/** A citação no meio do texto. A resposta em markdown cria a dela sozinha; use esta em texto escrito por você. */
export const Citation = forwardRef<HTMLButtonElement, CitationProps>(function Citation({ children, ...props }, ref) {
  const fontes = useContext(FontesContexto);
  return fontes?.itens.has(props.sourceId) ? <Marca key={props.sourceId} {...props} ref={ref} fontes={fontes} /> : <>{children}</>;
});
