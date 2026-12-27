"use client";

import { Check } from "lucide-react";
import { useState } from "react";
import { juntar } from "../../pecas/aparencia";
import { andar } from "../../pecas/setas";
import toque from "../../pecas/toque.module.css";
import styles from "./chip-group.module.css";

export interface ChipOption { value: string; label: string }
export interface ChipGroupProps {
  options: ChipOption[];
  value: string[];
  onValueChange: (value: string[]) => void;
  label: string;
  /** Sem ela, escolher uma tira a outra. */
  multiple?: boolean;
  /** Quantas aparecem antes de "+N". */
  maxVisible?: number;
  className?: string;
}

const MAIS = "\0mais";

export function ChipGroup({ options, value, onValueChange, label, multiple = true, maxVisible = Infinity, className }: ChipGroupProps) {
  const [tudo, setTudo] = useState(false), [foco, setFoco] = useState<string>();
  const sobram = Math.max(0, options.length - maxVisible), vistas = tudo || !sobram ? options : options.slice(0, maxVisible);
  const parada = foco === MAIS && sobram ? MAIS : (vistas.find(o => o.value === foco) ?? vistas.find(o => value.includes(o.value)) ?? vistas[0])?.value ?? MAIS;
  const tocar = (item: string) => onValueChange(value.includes(item) ? value.filter(v => v !== item) : multiple ? [...value, item] : [item]);
  const ficha = juntar(styles.ficha, toque.toque);
  return (
    <div role="group" aria-label={label} className={juntar(styles.grupo, className)} onKeyDown={event => { andar(event, event.currentTarget.querySelectorAll("button")); }}>
      {vistas.map(({ value: item, label: nome }) => (
        <button key={item} type="button" className={ficha} aria-pressed={value.includes(item)} tabIndex={item === parada ? 0 : -1} onFocus={() => setFoco(item)} onClick={() => tocar(item)}>
          <span className={styles.visto} aria-hidden="true"><Check strokeWidth={2.5} /></span>{nome}
        </button>
      ))}
      {sobram ? (
        <button type="button" className={juntar(ficha, styles.mais)} aria-expanded={tudo} aria-label={tudo ? undefined : `Mostrar mais ${sobram}`} tabIndex={parada === MAIS ? 0 : -1} onFocus={() => setFoco(MAIS)} onClick={() => setTudo(!tudo)}>
          {tudo ? "Mostrar menos" : `+${sobram}`}
        </button>
      ) : null}
    </div>
  );
}
