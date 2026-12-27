"use client";

import * as Radix from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { useRef, useState, useSyncExternalStore, type ComponentPropsWithoutRef, type PointerEvent, type ReactNode } from "react";
import { juntar } from "../../pecas/aparencia";
import { arrastar } from "../../pecas/arrastar";
import camada from "../../pecas/camada.module.css";
import fechar from "../../pecas/fechar.module.css";
import { traco } from "../../pecas/icone";
import { LembrarQuemAbriu, useVoltarFoco } from "../../pecas/quemAbriu";
import toque from "../../pecas/toque.module.css";
import veu from "../../pecas/veu.module.css";
import { DentroDoVidro, useVidro } from "../../pecas/vidro";
import { useCamada } from "../../tema/PingaTheme";
import styles from "./drawer.module.css";

const estreita = "(max-width: 640px)";
const ouvir = (avisar: () => void) => { const m = typeof matchMedia === "function" ? matchMedia(estreita) : undefined; m?.addEventListener("change", avisar); return () => m?.removeEventListener("change", avisar); };
const useEstreita = () => useSyncExternalStore(ouvir, () => typeof matchMedia === "function" && matchMedia(estreita).matches, () => false);

/** O item da gaveta, também enquanto ela fecha: sem isto, o conteúdo sumiria antes dela. */
export function useDrawerItem<T>(item: T | null | undefined): T | null | undefined {
  const [ultimo, setUltimo] = useState(item);
  if (item != null && item !== ultimo) setUltimo(() => item);
  return item ?? ultimo;
}

export function Drawer(props: ComponentPropsWithoutRef<typeof Radix.Root>) { return <Radix.Root {...props} />; }
export const DrawerTrigger = Radix.Trigger;
export const DrawerClose = Radix.Close;

export interface DrawerContentProps extends ComponentPropsWithoutRef<typeof Radix.Content> {
  title: string;
  description?: string;
  children: ReactNode;
  /** Sem dizer, vem da direita, e de baixo em tela estreita. */
  side?: "left" | "right" | "top" | "bottom";
  /** Onde a gaveta mora, em vez da página inteira. Precisa de `position: relative`. */
  container?: HTMLElement | null;
}

export function DrawerContent({ title, description, children, side, container, className, onInteractOutside, onCloseAutoFocus, ...props }: DrawerContentProps) {
  const naTela = useCamada(), vidro = useVidro("thick"), daEstreita = useEstreita(), lado = side ?? (daEstreita ? "bottom" : "right");
  const fundo = useRef<HTMLDivElement>(null), gaveta = useRef<HTMLDivElement>(null), sair = useRef<HTMLButtonElement>(null), [abertura, voltar] = useVoltarFoco();
  const puxar = (e: PointerEvent<HTMLElement>) => {
    const node = gaveta.current;
    if (!node || (e.target as Element).closest("button")) return;
    arrastar(e, {
      mover: dy => { node.dataset.puxada = ""; node.style.translate = `0 ${Math.max(0, dy)}px`; },
      // Fecha antes de soltar o estilo: a saída parte de onde o dedo largou.
      soltar: (dy, velocidade, valeu) => { delete node.dataset.puxada; if (valeu && dy > 0 && (dy > node.offsetHeight / 3 || velocidade > 0.5)) sair.current?.click(); node.style.translate = ""; },
    }, "y");
  };
  return (
    <Radix.Portal container={container ?? naTela}>
      <Radix.Overlay ref={fundo} className={juntar(camada.espera, veu.veu, veu.esmaece, styles.veu)} data-contida={container ? "" : undefined} />
      <Radix.Content
        {...(description ? {} : { "aria-describedby": undefined })} {...props} ref={gaveta} className={juntar(camada.espera, vidro.classe, styles.gaveta, className)} {...vidro.atributos} data-side={lado} data-contida={container ? "" : undefined}
        // Um aviso clicado por cima não fecha a gaveta: só o véu fecha.
        onInteractOutside={e => { onInteractOutside?.(e); if (fundo.current && e.target !== fundo.current) e.preventDefault(); }}
        onCloseAutoFocus={e => { onCloseAutoFocus?.(e); voltar(e); }}
      >
        <LembrarQuemAbriu abertura={abertura} />
        <header className={styles.topo} data-puxa={lado === "bottom" || undefined} onPointerDown={lado === "bottom" ? puxar : undefined}>
          <div><Radix.Title className={styles.titulo}>{title}</Radix.Title>{description ? <Radix.Description className={styles.ajuda}>{description}</Radix.Description> : null}</div>
          <Radix.Close ref={sair} className={juntar(toque.toque, fechar.fechar)} aria-label="Fechar gaveta"><X {...traco} size={16} /></Radix.Close>
        </header>
        <div className={styles.corpo}><DentroDoVidro>{children}</DentroDoVidro></div>
      </Radix.Content>
    </Radix.Portal>
  );
}

export default Drawer;
