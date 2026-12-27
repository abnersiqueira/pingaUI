"use client";

import * as Radix from "@radix-ui/react-tabs";
import { createContext, useContext, useRef, type ComponentPropsWithoutRef } from "react";
import { sobra, useSobra } from "../../ganchos/useSobra";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";
import { useValor } from "../../ganchos/useValor";
import { juntar } from "../../pecas/aparencia";
import { Marca, type LugarDaMarca } from "../../pecas/Marca";
import styles from "./tabs.module.css";

type RootProps = ComponentPropsWithoutRef<typeof Radix.Root>;
const Escolhida = createContext<{ valor: string | undefined; lugar: LugarDaMarca }>({ valor: undefined, lugar: { current: null } });

export function Tabs({ value, defaultValue, onValueChange, className, ...props }: RootProps) {
  const [valor, mudar] = useValor(value, defaultValue ?? "", onValueChange), lugar = useRef<DOMRect | null>(null);
  return <Escolhida.Provider value={{ valor, lugar }}><Radix.Root {...props} value={valor} onValueChange={mudar} className={juntar(styles.raiz, className)} /></Escolhida.Provider>;
}

export function TabsList({ className, ...props }: ComponentPropsWithoutRef<typeof Radix.List>) {
  const fila = useRef<HTMLDivElement>(null), { valor } = useContext(Escolhida);
  useSobra(fila);
  // A aba escolhida fica à vista, com um pouco da vizinha.
  useIsoLayoutEffect(() => {
    const el = fila.current!, aba = el.querySelector<HTMLElement>("[data-state=active]");
    if (!aba || el.scrollWidth <= el.clientWidth + 1) return;
    const f = el.getBoundingClientRect(), a = aba.getBoundingClientRect(), folga = 28;
    if (a.left < f.left + folga) el.scrollLeft -= f.left + folga - a.left; else if (a.right > f.right - folga) el.scrollLeft += a.right - f.right + folga;
  }, [valor]);
  return <div className={styles.caixa}><Radix.List {...props} ref={fila} className={juntar(styles.fila, sobra, className)} /></div>;
}

export function TabsTrigger({ className, children, value, ...props }: ComponentPropsWithoutRef<typeof Radix.Trigger>) {
  const { valor, lugar } = useContext(Escolhida);
  return <Radix.Trigger {...props} value={value} className={juntar(styles.aba, className)}>{valor === value ? <Marca lugar={lugar} className={styles.marca} /> : null}{children}</Radix.Trigger>;
}

export function TabsContent({ className, ...props }: ComponentPropsWithoutRef<typeof Radix.Content>) { return <Radix.Content {...props} className={juntar(styles.conteudo, className)} />; }
