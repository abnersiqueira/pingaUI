"use client";

import { forwardRef, useId, type MouseEvent, type ReactNode } from "react";
import { Campo, type FieldProps } from "../../pecas/Campo";
import styles from "../../pecas/campo.module.css";

export interface InputGroupProps extends FieldProps {
  /** Dentro da borda, antes do texto: prefixo, ícone ou botão. */
  start?: ReactNode;
  /** Dentro da borda, depois do texto: sufixo, ícone ou botões. */
  end?: ReactNode;
}

const temTexto = (no: ReactNode) => typeof no === "string" || typeof no === "number";

// O texto e o ícone parecem parte do campo: apertar neles põe o cursor nele.
const focarCampo = (e: MouseEvent<HTMLElement>) => {
  const controle = (e.target as Element).closest("button, a, input, select, textarea, [role], [tabindex]");
  // Só o que está dentro do grupo: em volta pode haver uma janela, que também tem role.
  if (e.button || (controle && e.currentTarget.contains(controle))) return;
  e.preventDefault();
  e.currentTarget.parentElement?.querySelector<HTMLElement>(`:scope > .${styles.input}`)?.focus();
};

export const InputGroup = forwardRef<HTMLInputElement, InputGroupProps>(function InputGroup({ start, end, id, "aria-describedby": describedBy, ...props }, ref) {
  const auto = useId(), inputId = id ?? auto;
  const lado = (no: ReactNode, nome: string) => no ? <span id={`${inputId}-${nome}`} className={styles.lado} data-lado={nome} onMouseDown={focarCampo}>{no}</span> : null;
  return (
    <Campo
      {...props} ref={ref} id={inputId} grupo antes={lado(start, "start")} depois={lado(end, "end")}
      aria-describedby={[describedBy, temTexto(start) && `${inputId}-start`, temTexto(end) && `${inputId}-end`].filter(Boolean).join(" ") || undefined}
    />
  );
});
