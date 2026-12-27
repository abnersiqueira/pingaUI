"use client";

import { Root } from "@radix-ui/react-checkbox";
import { Check, Minus } from "lucide-react";
import { forwardRef, useId, type ComponentPropsWithoutRef } from "react";
import { juntar } from "../../pecas/aparencia";
import styles from "./checkbox.module.css";

export interface CheckboxProps extends ComponentPropsWithoutRef<typeof Root> {
  label?: string;
  description?: string;
}

const risco = { strokeWidth: 3, "aria-hidden": true } as const;

export const Checkbox = forwardRef<HTMLButtonElement, CheckboxProps>(function Checkbox({ label, description, className, id, children: _, asChild: __, ...props }, ref) {
  const auto = useId(), meu = id ?? auto, ajuda = `${meu}-description`;
  return (
    <div className={styles.linha}>
      <Root aria-describedby={description ? ajuda : undefined} {...props} ref={ref} id={meu} className={juntar(styles.alvo, className)}>
        <span className={styles.caixa} aria-hidden="true"><Check className={styles.visto} {...risco} /><Minus className={styles.traco} {...risco} /></span>
      </Root>
      {label || description ? <div className={styles.texto}>{label ? <label htmlFor={meu}>{label}</label> : null}{description ? <span id={ajuda}>{description}</span> : null}</div> : null}
    </div>
  );
});
