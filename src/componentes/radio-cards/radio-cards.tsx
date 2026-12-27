"use client";

import { forwardRef, useId, useRef, type CSSProperties, type HTMLAttributes, type ReactNode } from "react";
import { useValor } from "../../ganchos/useValor";
import { juntar } from "../../pecas/aparencia";
import { Marca } from "../../pecas/Marca";
import { andar } from "../../pecas/setas";
import styles from "./radio-cards.module.css";

export interface RadioCardOption {
  value: string;
  label: ReactNode;
  description?: ReactNode;
  meta?: ReactNode;
  icon?: ReactNode;
  disabled?: boolean;
  /** No lugar da descrição quando a opção está desligada. */
  disabledReason?: ReactNode;
}
export interface RadioCardsProps extends Omit<HTMLAttributes<HTMLDivElement>, "onChange" | "defaultValue"> {
  options: RadioCardOption[];
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string) => void;
  layout?: "grid" | "list";
  minColumnWidth?: number;
  name?: string;
  required?: boolean;
  disabled?: boolean;
}

export const RadioCards = forwardRef<HTMLDivElement, RadioCardsProps>(function RadioCards({ options, value, defaultValue = null, onValueChange, layout = "grid", minColumnWidth = 180, name, required, disabled = false, className, style, onKeyDown, ...props }, ref) {
  const base = useId(), lugar = useRef<DOMRect | null>(null), [atual, mudar] = useValor<string | null>(value, defaultValue, v => onValueChange?.(v!));
  const livres = options.filter(o => !disabled && !o.disabled), parada = (livres.find(o => o.value === atual) ?? livres[0])?.value;
  const escolher = (novo: string) => { if (novo !== atual) mudar(novo); };
  return (
    <div
      {...props} ref={ref} role="radiogroup" aria-required={required || undefined} aria-disabled={disabled || undefined} data-layout={layout} className={juntar(styles.grupo, className)} style={{ "--_minimo": `${minColumnWidth}px`, ...style } as CSSProperties}
      onKeyDown={event => {
        onKeyDown?.(event);
        if (event.defaultPrevented) return;
        const novo = andar(event, event.currentTarget.querySelectorAll<HTMLElement>("[role=radio]"));
        if (novo) escolher(novo.dataset.value!);
      }}
    >
      {options.map((opcao, i) => {
        const desligada = disabled || opcao.disabled, marcada = opcao.value === atual, id = `${base}-${i}`, ajuda = opcao.disabled && opcao.disabledReason ? opcao.disabledReason : opcao.description;
        return (
          <div
            key={opcao.value} role="radio" data-value={opcao.value} className={styles.cartao} aria-checked={marcada} aria-disabled={desligada || undefined} aria-labelledby={id} aria-describedby={ajuda ? `${id}-ajuda` : undefined} tabIndex={opcao.value === parada ? 0 : -1}
            onClick={() => { if (!desligada) escolher(opcao.value); }}
            onKeyDown={event => { if ((event.key === " " || event.key === "Enter") && event.target === event.currentTarget) { event.preventDefault(); if (!desligada) escolher(opcao.value); } }}
          >
            {marcada ? <Marca lugar={lugar} className={styles.marca} /> : null}
            <span className={styles.bola} aria-hidden="true" />
            <span className={styles.corpo}>
              <span id={id} className={styles.nome}>{opcao.icon ? <span className={styles.icone} aria-hidden="true">{opcao.icon}</span> : null}<span>{opcao.label}</span></span>
              {ajuda ? <span id={`${id}-ajuda`} className={styles.ajuda}>{ajuda}</span> : null}
            </span>
            {opcao.meta !== undefined ? <span className={styles.extra}>{opcao.meta}</span> : null}
          </div>
        );
      })}
      {name ? <input type="hidden" name={name} value={atual ?? ""} disabled={disabled} /> : null}
    </div>
  );
});
