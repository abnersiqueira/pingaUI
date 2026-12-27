"use client";

import * as Radix from "@radix-ui/react-dropdown-menu";
import { Check, ChevronsDown, ChevronsRight } from "lucide-react";
import { Fragment, useState, type RefObject } from "react";
import { juntar } from "../../pecas/aparencia";
import { guardarDuploClique } from "../../pecas/duploClique";
import { traco } from "../../pecas/icone";
import { Linha, nasce } from "../../pecas/menu";
import menu from "../../pecas/menu.module.css";
import { DentroDoVidro, useVidro } from "../../pecas/vidro";
import { useCamada } from "../../tema/PingaTheme";
import { ToolbarButton } from "./Botao";
import { useBarra } from "./contexto";
import css from "./toolbar.module.css";

/** O desenho do ícone já está na página: copiado, serve para qualquer peça, sem ela saber do menu. */
const copiar = (svg: Element | null) => svg ? <span ref={lugar => { lugar?.replaceChildren(svg.cloneNode(true)); }} /> : null;

/** Os grupos que não couberam. Cada linha aciona o botão de verdade, que continua na página. */
export function Mais({ face, aberto, vertical, aoFechar }: { face: RefObject<HTMLElement | null>; aberto: RefObject<boolean>; vertical: boolean; aoFechar: (event: Event) => void }) {
  const { labels, classNames, dica } = useBarra(), camada = useCamada(), vidro = useVidro();
  const [grupos, setGrupos] = useState<HTMLElement[][]>([]);
  const Icone = vertical ? ChevronsDown : ChevronsRight;
  const abrir = (abre: boolean) => {
    if (!abre) return;
    aberto.current = true;
    setGrupos([...face.current!.querySelectorAll(":scope > [data-prioridade][data-fora]")].map(g => [...g.querySelectorAll<HTMLElement>("button, a[href]")]));
  };
  return (
    <Radix.Root onOpenChange={abrir}>
      <Radix.Trigger asChild><ToolbarButton label={labels.more} className={classNames.more} data-mais="" icon={<Icone size={18} {...traco} />} /></Radix.Trigger>
      <DentroDoVidro><Radix.Portal container={camada}>
        <Radix.Content
          className={juntar(vidro.classe, nasce, menu.menu, classNames.menu)} {...vidro.atributos} side={dica} align="end" sideOffset={8} collisionPadding={12} loop
          onCloseAutoFocus={event => { aberto.current = false; aoFechar(event); }}
        >
          {grupos.map((botoes, g) => (
            <Fragment key={g}>
              {g ? <Radix.Separator className={menu.separator} /> : null}
              {botoes.map((b, i) => {
                const estado = b.getAttribute("aria-pressed") ?? b.getAttribute("aria-checked"), ligado = estado === "true";
                const linha = <Linha icon={copiar(b.querySelector("svg"))} reserva>{b.getAttribute("aria-label") || b.textContent}</Linha>;
                const comum = { disabled: b.matches(":disabled, [aria-disabled=true]"), onSelect: () => { guardarDuploClique(window.event); b.click(); } };
                return estado
                  ? <Radix.CheckboxItem key={i} {...comum} className={juntar(menu.item, ligado && css.ligado)} checked={ligado}>{linha}<Radix.ItemIndicator className={menu.end}><Check size={16} {...traco} /></Radix.ItemIndicator></Radix.CheckboxItem>
                  : <Radix.Item key={i} {...comum} className={menu.item}>{linha}{b.dataset.atalho ? <span className={css.atalho}>{b.dataset.atalho}</span> : null}</Radix.Item>;
              })}
            </Fragment>
          ))}
        </Radix.Content>
      </Radix.Portal></DentroDoVidro>
    </Radix.Root>
  );
}
