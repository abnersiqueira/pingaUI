"use client";

import { Copy } from "lucide-react";
import { forwardRef, type ReactNode } from "react";
import { traco } from "../../pecas/icone";
import { ActionButton, type ActionButtonProps } from "../action-button/ActionButton";
import type { AccessibleName } from "../button/Button";
import { copiar } from "./copiar";

export interface CopyButtonProps extends Omit<ActionButtonProps, "onAction" | "signal" | "actionRef" | "icon" | "successLabel"> {
  /** O que vai para a área de transferência. */
  text: string;
  copiedLabel?: string;
}
/** Sem texto à vista, é só ícone e pede nome acessível. */
type Label = { children: ReactNode } | AccessibleName;

export const CopyButton = forwardRef<HTMLButtonElement, CopyButtonProps & Label>(function CopyButton(
  { text, children, variant = "ghost", copiedLabel = "Copiado", errorLabel = "Não copiou", pendingLabel = "Copiando…",
    failureMessage = "Não foi possível copiar. Selecione o texto e copie.", resetAfterMs = 1800, ...props },
  ref,
) {
  const icon = <Copy size={16} {...traco} />;
  const shared = { ...props, ref, variant, errorLabel, pendingLabel, failureMessage, resetAfterMs, successLabel: copiedLabel, onAction: () => copiar(text) };
  return children === undefined
    ? <ActionButton {...shared} iconOnly aria-label={props["aria-label"] as string}>{icon}</ActionButton>
    : <ActionButton {...shared} icon={icon}>{children}</ActionButton>;
});
