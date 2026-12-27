"use client";

import * as Radix from "@radix-ui/react-dropdown-menu";
import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { CaixaDeMenu, Itens } from "../../pecas/MenuDeAcoes";
import { semFoco } from "../../pecas/quemAbriu";
import { useCamada } from "../../tema/PingaTheme";
import styles from "./context-menu.module.css";

export interface ContextMenuItem {
  id: string;
  label: string;
  icon?: ReactNode;
  onSelect?: () => void;
  disabled?: boolean;
  destructive?: boolean;
  /** Com ela, a linha marca e desmarca. */
  checked?: boolean;
}
export interface ContextMenuProps {
  children: ReactNode;
  items: ContextMenuItem[];
  /** Nome da área e do menu. */
  label?: string;
}

/** O Radix só faz isto quando o menu abre pelo teclado. */
const focarPrimeiro = (menu: HTMLElement | null) => menu?.querySelector<HTMLElement>("[role^=menuitem]:not([data-disabled])")?.focus({ preventScroll: true });
/** Parado, em ms, e quanto o dedo pode andar, em px. */
const TOQUE = 500, FOLGA = 10;

export function ContextMenu({ children, items, label = "Menu de contexto" }: ContextMenuProps) {
  const area = useRef<HTMLDivElement>(null), dedo = useRef<{ x: number; y: number; espera: ReturnType<typeof setTimeout> }>(undefined);
  const [ponto, setPonto] = useState<{ x: number; y: number }>(), [aberto, setAberto] = useState(false), camada = useCamada();
  const abrir = (x: number, y: number) => { setPonto({ x, y }); setAberto(true); };
  const largar = () => { clearTimeout(dedo.current?.espera); dedo.current = undefined; };
  useEffect(() => largar, []);

  const direito = (event: MouseEvent) => {
    // Um menu ou janela aberto daqui chega pelo React, mas não está na área.
    if (!area.current!.contains(event.target as Node)) return;
    event.preventDefault();
    largar();
    abrir(event.clientX, event.clientY);
  };
  const teclar = (event: KeyboardEvent) => {
    if (event.target !== area.current || (event.key !== "Enter" && event.key !== " ")) return;
    event.preventDefault();
    const { left, top, width, height } = area.current!.getBoundingClientRect();
    abrir(left + width / 2, top + height / 2);
  };
  const apertar = ({ pointerType, isPrimary, clientX: x, clientY: y }: PointerEvent) => {
    largar();
    if (pointerType === "touch" && isPrimary) dedo.current = { x, y, espera: setTimeout(() => abrir(x, y), TOQUE) };
  };
  const mover = ({ clientX, clientY }: PointerEvent) => { if (dedo.current && Math.hypot(clientX - dedo.current.x, clientY - dedo.current.y) > FOLGA) largar(); };

  return (
    <>
      <div ref={area} role="group" tabIndex={0} aria-label={label} className={styles.area} onContextMenu={direito} onKeyDown={teclar} onPointerDown={apertar} onPointerMove={mover} onPointerUp={largar} onPointerCancel={largar}>{children}</div>
      <Radix.Root open={aberto} onOpenChange={setAberto} modal={false}>
        {ponto ? createPortal(<Radix.Trigger asChild><span className={styles.ponto} style={{ left: ponto.x, top: ponto.y }} aria-hidden="true" tabIndex={-1} /></Radix.Trigger>, camada ?? document.body) : null}
        <CaixaDeMenu ref={focarPrimeiro} key={`${ponto?.x} ${ponto?.y}`} aria-label={label} align="start" sideOffset={2} onCloseAutoFocus={event => { event.preventDefault(); if (semFoco()) area.current?.focus({ preventScroll: true }); }}><Itens itens={items} /></CaixaDeMenu>
      </Radix.Root>
    </>
  );
}
