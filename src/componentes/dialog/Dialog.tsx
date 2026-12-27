"use client";

import * as Radix from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { useEffect, useRef, useState, type ReactElement, type ReactNode, type RefObject } from "react";
import camadaCss from "../../pecas/camada.module.css";
import { guardarDuploClique } from "../../pecas/duploClique";
import fechar from "../../pecas/fechar.module.css";
import { traco } from "../../pecas/icone";
import { LembrarQuemAbriu, semFoco, type Abertura } from "../../pecas/quemAbriu";
import toque from "../../pecas/toque.module.css";
import veu from "../../pecas/veu.module.css";
import { DentroDoVidro, useVidro } from "../../pecas/vidro";
import styles from "./dialog.module.css";
import { useCamada } from "../../tema/PingaTheme";
import { useParte } from "../../ganchos/useParte";

export interface DialogProps {
  trigger?: ReactElement;
  title: ReactNode;
  description?: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  closeLabel?: string;
  /** Mantém acesa, através do véu, a peça de que a janela fala. `true`: quem a abriu. Seletor: o elemento em volta dele, como a linha. Ref: qualquer outro. */
  spotlight?: boolean | string | RefObject<Element | null>;
  children?: ReactNode;
}

const baixar = () => import("./Recorte");

export function Dialog({ trigger, title, description, open: controlada, defaultOpen = false, onOpenChange, closeLabel = "Fechar", spotlight, children }: DialogProps) {
  const camada = useCamada(), vidro = useVidro("thick");
  const [propria, setPropria] = useState(defaultOpen);
  const open = controlada ?? propria;
  const gatilho = useRef<HTMLButtonElement>(null), abertura = useRef<Abertura>({ caminho: [] });
  const fundo = useRef<HTMLDivElement>(null), janela = useRef<HTMLDivElement>(null);
  const tecla = useRef<Event | null>(null);
  const saindo = useRef<{ node: HTMLElement; foco: HTMLElement | null; reveladas: Element[] } | null>(null);

  const mudar = (next: boolean) => { setPropria(next); onOpenChange?.(next); };

  /** Devolve o foco a quem abriu ou, se ele saiu da página, ao contêiner mais próximo que o aceite. */
  const devolver = () => {
    const reveladas: Element[] = [], { caminho } = abertura.current;
    // O gatilho pode não ser quem abriu; serve se o botão foi recriado.
    for (const node of [caminho[0], gatilho.current, ...caminho] as (HTMLElement | null | undefined)[]) {
      // Foco na lista de avisos para o tempo deles.
      if (!node?.isConnected || node.matches("[data-toast-list]")) continue;
      // O Radix só mostra a página de volta ao leitor de tela no fim da saída, e ele não leria um foco escondido.
      for (let pai: Element | null = node; pai; pai = pai.parentElement) {
        if (pai.hasAttribute("data-aria-hidden") && pai.hasAttribute("aria-hidden")) { pai.removeAttribute("aria-hidden"); reveladas.push(pai); }
      }
      node.focus?.({ preventScroll: true });
      if (document.activeElement === node) break;
    }
    if (semFoco()) [...document.querySelectorAll<HTMLElement>('[role="dialog"][data-state="open"]')].at(-1)?.focus({ preventScroll: true });
    return reveladas;
  };

  // O Radix só cuida do foco ao montar e ao desmontar. Aqui ele sai já no começo da saída, senão Enter repetiria a ação de dentro, e volta se a janela reabre.
  // Tem de ser useEffect: no useLayoutEffect, a trava de foco do Radix ainda está ligada.
  useEffect(() => {
    const node = janela.current, antes = saindo.current, foco = document.activeElement as HTMLElement | null;
    saindo.current = null;
    if (!node) return;
    if (!open) {
      // O Enter que fechou a janela viraria um clique em quem recebe o foco, e a abriria de novo.
      tecla.current?.preventDefault();
      guardarDuploClique(window.event);
      const dentro = node.contains(foco);
      if (dentro) foco?.blur();
      saindo.current = { node, foco: dentro ? foco : null, reveladas: semFoco() ? devolver() : [] };
    } else if (antes?.node === node) {
      antes.reveladas.forEach(pai => pai.setAttribute("aria-hidden", "true"));
      antes.foco?.focus();
      if (!node.contains(document.activeElement)) node.focus();
    }
  }, [open]);

  const recorte = useParte(Boolean(spotlight), baixar);

  /** A janela nasce do ponto de onde foi chamada. O meio dela não muda com a escala, e a medida sai certa já no primeiro quadro. */
  const nascer = (corpo: HTMLElement | null) => {
    const { ponto } = abertura.current, node = corpo?.parentElement;
    if (!node || !ponto) return;
    const { left, right, top, bottom } = node.getBoundingClientRect();
    node.style.transformOrigin = `${ponto.x - (left + right - node.offsetWidth) / 2}px ${ponto.y - (top + bottom - node.offsetHeight) / 2}px`;
    abertura.current.ponto = undefined;
  };

  return (
    <Radix.Root open={open} onOpenChange={mudar}>
      {trigger ? <Radix.Trigger asChild ref={gatilho}>{trigger}</Radix.Trigger> : null}
      <Radix.Portal container={camada}>
        <Radix.Overlay ref={fundo} className={`${camadaCss.espera} ${veu.veu} ${veu.esmaece}`}>{spotlight && recorte ? <recorte.Recorte aberta={open} alvo={spotlight} abertura={abertura} /> : null}</Radix.Overlay>
        <Radix.Content
          ref={janela}
          className={`${camadaCss.espera} ${vidro.classe} ${styles.content}`}
          {...vidro.atributos}
          onScroll={event => { event.currentTarget.toggleAttribute("data-scrolled", event.currentTarget.scrollTop > 0); }}
          // O Radix adia este aviso até o clique terminar. Quando ele reabre a janela, viria logo depois e a fecharia: só o fundo fecha.
          onPointerDownOutside={event => { if (event.target !== fundo.current) event.preventDefault(); }}
          // O Radix entrega Esc à camada mais nova, que pode ser um aviso. Se ninguém o usou, ele fecha a janela em que a pessoa está.
          // Um menu aberto daqui chega por fora do DOM da janela, e não conta. 229: no Safari, o Esc que só desiste de compor um caractere.
          onKeyDownCapture={event => { tecla.current = event.nativeEvent; }}
          onKeyDown={event => {
            if (event.key !== "Escape" || event.defaultPrevented || event.nativeEvent.isComposing || event.keyCode === 229 || !event.currentTarget.contains(event.target as Node)) return;
            event.preventDefault();
            mudar(false);
          }}
          // Quem já foi para outro lugar durante a saída fica lá.
          onCloseAutoFocus={event => { event.preventDefault(); if (semFoco()) devolver(); }}
          {...(description ? {} : { "aria-describedby": undefined })}
        >
          <LembrarQuemAbriu abertura={abertura} />
          <div ref={nascer} className={styles.body}>
            <Radix.Title className={styles.title}>{title}</Radix.Title>
            {description ? <Radix.Description className={styles.description}>{description}</Radix.Description> : null}
            <DentroDoVidro>{children}</DentroDoVidro>
          </div>
          <Radix.Close className={`${toque.toque} ${fechar.fechar} ${styles.close}`} aria-label={closeLabel}><X size={16} {...traco} /></Radix.Close>
        </Radix.Content>
      </Radix.Portal>
    </Radix.Root>
  );
}
/** Exportação própria: `Dialog.Close` não existe quando a página é de servidor. */
export const DialogClose = Radix.Close;
Dialog.Close = DialogClose;
