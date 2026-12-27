"use client";

import { Slot, Slottable } from "@radix-ui/react-slot";
import { forwardRef, useState, type ButtonHTMLAttributes, type MouseEvent } from "react";
import { conteudo } from "../../pecas/conteudo";
import toque from "../../pecas/toque.module.css";
import indicador from "../../pecas/indicador.module.css";
import styles from "./button.module.css";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "soft" | "secondary" | "ghost" | "danger" | "danger-solid";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
  asChild?: boolean;
  /** false quando o conteúdo já traz o próprio indicador. */
  showSpinner?: boolean;
}
export type AccessibleName = { "aria-label": string } | { "aria-labelledby": string };
/** Botão quadrado, só com ícone: precisa de nome acessível. Fica fora de ButtonProps para ela continuar servindo a `extends` e `Omit`. */
export type IconOnlyProps = { iconOnly?: false } | ({ iconOnly?: boolean } & AccessibleName);

export const Button = forwardRef<HTMLButtonElement, ButtonProps & IconOnlyProps>(function Button(
  { variant = "primary", size = "md", loading = false, asChild = false, showSpinner = true, iconOnly = false, disabled, className, type, onClickCapture, onAuxClickCapture, children, ...props },
  ref,
) {
  const Element = asChild ? Slot : "button";
  const spinning = loading && showSpinner;
  // Depois do primeiro carregamento o indicador fica, para sumir aos poucos. Antes, o botão não paga por ele.
  const [hasSpinner, setHasSpinner] = useState(spinning);
  if (spinning && !hasSpinner) setHasSpinner(true);
  // aria-disabled em vez de disabled: o foco não se perde enquanto carrega, e um link não aceita disabled.
  const off = asChild && disabled;
  const blocked = loading || off;
  // Na captura, para barrar também o onClick do filho em asChild. O clique do meio abriria o link em outra aba.
  const guard = (handler?: (event: MouseEvent<HTMLButtonElement>) => void) => (event: MouseEvent<HTMLButtonElement>) => {
    if (blocked) { event.preventDefault(); event.stopPropagation(); return; }
    handler?.(event);
  };
  return (
    <Element
      ref={ref}
      type={asChild ? undefined : (type ?? "button")}
      className={[toque.toque, styles.button, styles[variant], styles[size], iconOnly && styles.icon, className].filter(Boolean).join(" ")}
      aria-busy={loading || undefined}
      aria-disabled={blocked || undefined}
      data-loading={loading || undefined}
      data-disabled={off || undefined}
      disabled={asChild ? undefined : disabled}
      {...props}
      onClickCapture={guard(onClickCapture)}
      onAuxClickCapture={guard(onAuxClickCapture)}
    >
      <Slottable child={children}>
        {inner => <span key="label" className={styles.label} data-covered={spinning || undefined}>{conteudo(inner)}</span>}
      </Slottable>
      {hasSpinner ? <span key="spinner" className={`${indicador.spinner} ${styles.over}`} data-spinner="" data-spinning={spinning || undefined} aria-hidden="true" /> : null}
    </Element>
  );
});
