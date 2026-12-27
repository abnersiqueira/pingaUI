"use client";

import { Root } from "@radix-ui/react-switch";
import { forwardRef, type ComponentPropsWithoutRef } from "react";
import { juntar } from "../../pecas/aparencia";
import styles from "./switch.module.css";

export interface SwitchProps extends ComponentPropsWithoutRef<typeof Root> {
  label?: string;
}

export const Switch = forwardRef<HTMLButtonElement, SwitchProps>(function Switch({ label, className, children: _, asChild: __, ...props }, ref) {
  return (
    <Root aria-label={label} {...props} ref={ref} className={juntar(styles.chave, className)}>
      <span className={styles.trilho}><span className={styles.botao} /></span>
      {label ? <span>{label}</span> : null}
    </Root>
  );
});
