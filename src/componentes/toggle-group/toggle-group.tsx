"use client";

import { createContext, useContext, useRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";
import { useValor } from "../../ganchos/useValor";
import { juntar } from "../../pecas/aparencia";
import { Marca, type LugarDaMarca } from "../../pecas/Marca";
import { andar } from "../../pecas/setas";
import styles from "./toggle-group.module.css";

export type ToggleGroupSize = "sm" | "md";
interface ToggleGroupBase { children: ReactNode; label: string; size?: ToggleGroupSize; disabled?: boolean; className?: string }
export interface ToggleGroupSingleProps extends ToggleGroupBase {
  type?: "single";
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string) => void;
}
export interface ToggleGroupMultipleProps extends ToggleGroupBase {
  type: "multiple";
  value?: readonly string[];
  defaultValue?: readonly string[];
  onValueChange?: (value: string[]) => void;
}
export type ToggleGroupProps = ToggleGroupSingleProps | ToggleGroupMultipleProps;
export interface ToggleGroupItemProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "value" | "type"> {
  value: string;
  label?: string;
  children: ReactNode;
}

interface Grupo { varios: boolean; ligados: readonly string[]; disabled?: boolean; lugar: LugarDaMarca; tocar: (value: string) => void }
const Contexto = createContext<Grupo | null>(null);

const emLista = (value: string | readonly string[] | null | undefined) => typeof value === "string" ? [value] : value ?? [];

export function ToggleGroup(props: ToggleGroupProps) {
  const { type = "single", label, size = "md", disabled, className, children, value, defaultValue, onValueChange } = props, varios = type === "multiple";
  const raiz = useRef<HTMLDivElement>(null), lugar = useRef<DOMRect | null>(null), ultimo = useRef<Element | null>(null);
  const [ligados, mudar] = useValor<readonly string[]>(value === undefined ? undefined : emLista(value), () => emLista(defaultValue), novos => {
    (onValueChange as ((v: string | readonly string[]) => void) | undefined)?.(varios ? novos : novos[0]!);
  });
  const tocar = (item: string) => {
    if (varios) mudar(ligados.includes(item) ? ligados.filter(v => v !== item) : [...ligados, item]);
    else if (!ligados.includes(item)) mudar([item]);
  };
  // Uma parada só no Tab: onde o foco esteve por último, o item ligado ou o primeiro. Os itens podem estar em qualquer lugar de `children`, por isso no DOM.
  const parar = () => {
    const itens = [...raiz.current!.querySelectorAll<HTMLButtonElement>("[data-toggle-item]")], livres = itens.filter(i => !i.disabled);
    const parada = livres.find(i => i === ultimo.current) ?? livres.find(i => i.dataset.state === "on") ?? livres[0];
    for (const item of itens) { const quer = item === parada ? 0 : -1; if (item.tabIndex !== quer) item.tabIndex = quer; }
  };
  useIsoLayoutEffect(parar);
  return (
    <div
      ref={raiz} role={varios ? "group" : "radiogroup"} aria-label={label} aria-disabled={disabled || undefined} data-type={type} data-size={size} className={juntar(styles.grupo, className)}
      onKeyDown={event => { andar(event, raiz.current!.querySelectorAll<HTMLElement>("[data-toggle-item]")); }}
      onFocus={event => { ultimo.current = event.target; parar(); }}
    >
      <Contexto.Provider value={{ varios, ligados, disabled, lugar, tocar }}>{children}</Contexto.Provider>
    </div>
  );
}

export function ToggleGroupItem({ value, label, children, disabled: desligado, className, title, onClick, ...rest }: ToggleGroupItemProps) {
  const grupo = useContext(Contexto);
  if (!grupo) throw new Error("ToggleGroupItem precisa estar dentro de um ToggleGroup.");
  const { varios, lugar } = grupo, ligado = grupo.ligados.includes(value);
  return (
    <button
      type="button" aria-label={label} {...rest} title={title ?? label} disabled={grupo.disabled || desligado} className={juntar(styles.item, className)}
      data-toggle-item="" data-value={value} data-state={ligado ? "on" : "off"} {...(varios ? { "aria-pressed": ligado } : { role: "radio", "aria-checked": ligado })}
      onClick={event => { onClick?.(event); if (!event.defaultPrevented) grupo.tocar(value); }}
    >
      {varios ? <span className={styles.fundo} aria-hidden="true" /> : ligado ? <Marca lugar={lugar} className={styles.fundo} /> : null}
      <span className={styles.rosto}>{children}</span>
    </button>
  );
}
ToggleGroup.Item = ToggleGroupItem;
