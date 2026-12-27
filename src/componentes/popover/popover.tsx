"use client";

import * as PopoverPrimitive from "@radix-ui/react-popover";
import { forwardRef, useRef, useState } from "react";
import type { ComponentPropsWithoutRef, ReactNode, RefObject } from "react";
import styles from "./popover.module.css";
import css from "./fixar.module.css";
import { useParte } from "../../ganchos/useParte";
import { juntar } from "../../pecas/aparencia";
import { guardarDuploClique } from "../../pecas/duploClique";
import fechar from "../../pecas/fechar.module.css";
import { traco } from "../../pecas/icone";
import toque from "../../pecas/toque.module.css";
import { useCamada } from "../../tema/PingaTheme";
import { nasce } from "../../pecas/menu";
import { SobreVidro, useVidro } from "../../pecas/vidro";

export const Popover = PopoverPrimitive.Root;
export const PopoverClose = PopoverPrimitive.Close;

/** Só responde ao toque com cor: o painel se posiciona pela medida dele, e encolhido no clique abriria fora do lugar. */
export const PopoverTrigger = forwardRef<HTMLButtonElement, ComponentPropsWithoutRef<typeof PopoverPrimitive.Trigger>>((props, ref) => (
  <PopoverPrimitive.Trigger {...props} ref={ref} className={juntar(styles.gatilho, props.className)} />
));
PopoverTrigger.displayName = "PopoverTrigger";

export interface PopoverLabels { pin: string; pinHint: string; move: string; close: string }
export type PopoverPart = "header" | "heading" | "body";
export interface PopoverPinProps {
  /** Mostra "Fixar": o painel sai do botão e fica na página, para usar enquanto se olha o resto. */
  pinnable?: boolean;
  /** Fixado ou não, controlado de fora. */
  pinned?: boolean;
  /** Fechar o painel fixado também o solta. */
  onPinnedChange?: (pinned: boolean) => void;
  /** De onde o painel fixado não sai. Sem ele, a janela do navegador. */
  pinContainer?: RefObject<HTMLElement | null>;
  /** Título do cabeçalho que `pinnable` mostra. Sem ele, o `aria-label`. */
  heading?: ReactNode;
  labels?: Partial<PopoverLabels>;
  classNames?: Partial<Record<PopoverPart, string>>;
}
export type PopoverContentProps = ComponentPropsWithoutRef<typeof PopoverPrimitive.Content> & PopoverPinProps;
/** O que o painel fixado guarda sem redesenhar: o botão que o abriu e tudo em volta dele, o arraste em curso (sem argumentos, volta ao começo) e como se fecha. */
export interface Guarda { caminho: HTMLElement[]; fechar: () => void; gesto?: (x?: number, y?: number) => void }

const baixar = () => import("./fixar");
// O que a parte de fixar divide com outras peças vai por aqui: importado por ela, o empacotador o embrulharia para todos.
const botao = `${toque.toque} ${fechar.fechar}`;

export const PopoverContent = forwardRef<HTMLDivElement, PopoverContentProps>(function PopoverContent({ className, align = "start", sideOffset = 6, collisionPadding = 10, pinnable = false, pinned, onPinnedChange, pinContainer, heading, labels, classNames, children, ...props }, ref) {
  const camada = useCamada(), vidro = useVidro(), partes = useParte(pinnable, baixar), guarda = useRef<Guarda>({ caminho: [], fechar() {} }).current;
  const [pedido, setPedido] = useState(false), fixo = pinnable && (pinned ?? pedido);
  const aoFixar = (v: boolean) => { setPedido(v); onPinnedChange?.(v); };
  return <SobreVidro.Provider value={!fixo}><PopoverPrimitive.Portal container={camada}>
    <PopoverPrimitive.Content
      {...vidro.atributos}
      {...props}
      {...(fixo && partes?.doPainel(guarda, aoFixar, props))}
      ref={ref}
      align={align}
      sideOffset={sideOffset}
      collisionPadding={collisionPadding}
      className={juntar(vidro.classe, nasce, styles.painel, pinnable && css.painel, className)}
    >
      {pinnable ? <>
        <div className={juntar(css.corpo, classNames?.body)}>{children}</div>
        {/* Depois do conteúdo no HTML, para o foco entrar pelo primeiro campo. */}
        {partes
          ? <partes.Cabecalho {...{ fixo, guarda, botao, traco, guardarDuploClique, pinContainer, labels, classNames, aoFixar }} titulo={heading ?? props["aria-label"]} />
          : <div className={css.cabeca} />}
      </> : children}
    </PopoverPrimitive.Content>
  </PopoverPrimitive.Portal></SobreVidro.Provider>;
});

PopoverContent.displayName = "PopoverContent";
