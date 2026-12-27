"use client";

import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, type ReactNode, type Ref } from "react";
import { ArrowRight, Check } from "lucide-react";
import { useAction, type UseActionOptions } from "../../ganchos/useAction";
import { BotaoDeFaces, faceDeErro, faceDeEspera } from "../../pecas/BotaoDeFaces";
import { mensagemDaFalha } from "../../pecas/falha";
import faces from "../../pecas/faces.module.css";
import { traco } from "../../pecas/icone";
import type { ButtonProps, IconOnlyProps } from "../button/Button";

export interface ActionButtonHandle { cancel(): void }

export interface ActionButtonProps
  extends Omit<ButtonProps, "loading" | "asChild" | "showSpinner" | "onClick" | "onError">, UseActionOptions {
  /** Ícone à direita do texto, com o botão parado. Com `iconOnly`, o ícone é o `children`. */
  icon?: ReactNode;
  pendingLabel?: string;
  successLabel?: string;
  errorLabel?: string;
  /** Anunciada a leitores de tela quando o erro não traz mensagem. */
  failureMessage?: string;
  actionRef?: Ref<ActionButtonHandle>;
  /** Mantém a largura do maior texto. Use ao lado de outra ação e em linha de tabela: um vizinho que anda recebe o clique errado. */
  reserveWidth?: boolean;
}

export const ActionButton = forwardRef<HTMLButtonElement, ActionButtonProps & IconOnlyProps>(function ActionButton(
  { onAction, signal, resetAfterMs, onError, actionRef, children, reserveWidth = false, iconOnly = false,
    icon: idleIcon = <ArrowRight className={faces.forward} size={16} {...traco} />,
    pendingLabel = "Aguarde…", successLabel = "Pronto", errorLabel = "Tentar de novo",
    failureMessage = "Não foi possível concluir. Tente de novo.", "aria-label": ariaLabel, ...props },
  ref,
) {
  const { status, error, busy, run, cancel, reset } = useAction({ onAction, signal, resetAfterMs, onError });
  const node = useRef<HTMLButtonElement | null>(null);
  const setRefs = useCallback((button: HTMLButtonElement | null) => {
    node.current = button;
    if (typeof ref === "function") ref(button); else if (ref) ref.current = button;
  }, [ref]);
  useImperativeHandle(actionRef, () => ({ cancel }), [cancel]);

  useEffect(() => {
    const form = node.current?.form;
    if (status !== "error" || !form) return;
    form.addEventListener("input", reset);
    return () => form.removeEventListener("input", reset);
  }, [status, reset]);

  useEffect(() => {
    const form = props.type === "submit" ? node.current?.form : null;
    // Enter segurado num campo gera envios em série; numa falha rápida, cada um repetiria a ação.
    const hold = (event: KeyboardEvent) => {
      if (event.repeat && event.key === "Enter" && event.target instanceof HTMLInputElement) event.preventDefault();
    };
    form?.addEventListener("keydown", hold);
    return () => form?.removeEventListener("keydown", hold);
  }, [props.type]);

  // O texto de espera só aparece junto com o indicador, para não piscar.
  const face = status === "pending" ? (busy ? "pending" : "idle") : status;
  // O nome acompanha o texto visível; senão, quem fala "clicar em Tentar de novo" não aciona o botão (WCAG 2.5.3).
  const faceText = { idle: "", pending: pendingLabel, success: successLabel, error: errorLabel }[face];
  const name = ariaLabel && `${faceText} ${ariaLabel}`.trim();

  return (
    <BotaoDeFaces
      {...props}
      ref={setRefs} iconOnly={iconOnly} aria-label={name} reserveWidth={reserveWidth} status={status} busy={busy} atual={face}
      anuncio={busy ? pendingLabel : status === "success" ? successLabel : status === "error" ? mensagemDaFalha(error, failureMessage) : ""}
      faces={[
        { key: "idle", label: children, icon: iconOnly ? null : idleIcon },
        faceDeEspera(pendingLabel, face === "pending"),
        { key: "success", label: successLabel, icon: <Check className={faces.draw} size={16} {...traco} /> },
        faceDeErro(errorLabel),
      ]}
      onClick={event => {
        // Dentro de um <form>, quem envia é a ação, não o navegador.
        if (node.current?.form && props.type === "submit") {
          event.preventDefault();
          const form = node.current.form;
          if (!form.noValidate && !props.formNoValidate && !form.reportValidity()) return;
        }
        run();
      }}
    />
  );
});
