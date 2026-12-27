"use client";

import { useId, useRef } from "react";
import { Marca } from "../../pecas/Marca";
import styles from "./radio-group.module.css";

export interface RadioGroupProps {
  label: string;
  options: { value: string; label: string; description?: string }[];
  value: string;
  onValueChange: (value: string) => void;
  name?: string;
}

export function RadioGroup({ label, options, value, onValueChange, name }: RadioGroupProps) {
  const auto = useId(), lugar = useRef<DOMRect | null>(null);
  return (
    <fieldset className={styles.grupo}>
      <legend>{label}</legend>
      <div className={styles.opcoes}>
        {options.map(opcao => (
          <label key={opcao.value} className={styles.opcao}>
            {opcao.value === value ? <Marca lugar={lugar} className={styles.marca} /> : null}
            <input type="radio" name={name ?? auto} value={opcao.value} checked={opcao.value === value} onChange={() => onValueChange(opcao.value)} />
            <span className={styles.bola} aria-hidden="true" />
            <span className={styles.texto}>{opcao.label}{opcao.description ? <small>{opcao.description}</small> : null}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
