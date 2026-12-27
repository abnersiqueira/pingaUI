"use client";

import * as Radix from "@radix-ui/react-dropdown-menu";
import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";
import gatilho from "../../pecas/gatilho.module.css";
import { traco } from "../../pecas/icone";
import { CaixaDeMenu, Itens } from "../../pecas/MenuDeAcoes";
import { Button } from "../button/Button";
import styles from "./split-button.module.css";

export interface SplitButtonAction {
  label: string;
  onSelect?: () => void;
  disabled?: boolean;
  destructive?: boolean;
  icon?: ReactNode;
}
export interface SplitButtonProps {
  label: string;
  /** As outras ações, no menu. */
  actions: SplitButtonAction[];
  onClick?: () => void;
  disabled?: boolean;
  icon?: ReactNode;
  variant?: "primary" | "secondary";
}

export function SplitButton({ label, actions, onClick, disabled, icon, variant = "primary" }: SplitButtonProps) {
  return (
    <div role="group" aria-label={label} className={styles.grupo} data-variant={variant}>
      <Button variant={variant} disabled={disabled} onClick={onClick} className={styles.acao}>{icon}{label}</Button>
      <Radix.Root>
        <Radix.Trigger asChild><Button variant={variant} iconOnly disabled={disabled} aria-label={`Mais opções de ${label}`} className={styles.mais}><ChevronDown size={16} {...traco} className={gatilho.seta} /></Button></Radix.Trigger>
        <CaixaDeMenu align="end"><Itens itens={actions} /></CaixaDeMenu>
      </Radix.Root>
    </div>
  );
}
