import { forwardRef, useCallback, useRef, type ReactNode } from "react";
import { TriangleAlert } from "lucide-react";
import { Button, type ButtonProps } from "../componentes/button/Button";
import type { ActionStatus } from "../estados/acao";
import leitor from "./so-leitor.module.css";
import styles from "./botao-de-faces.module.css";
import { conteudo } from "./conteudo";
import faces from "./faces.module.css";
import { traco } from "./icone";
import indicador from "./indicador.module.css";
import { Moldura } from "./Moldura";

export interface Face { key: string; label: ReactNode; icon?: ReactNode }
export const faceDeEspera = (label: string, girando: boolean): Face =>
  ({ key: "pending", label, icon: <span className={indicador.spinner} data-spinner="" data-spinning={girando || undefined} aria-hidden="true" /> });
export const faceDeErro = (label: string): Face => ({ key: "error", label, icon: <TriangleAlert size={16} {...traco} /> });

interface Props extends Omit<ButtonProps, "loading" | "asChild" | "showSpinner" | "children"> {
  faces: Face[];
  /** Chave da face à vista. */
  atual: string;
  status: ActionStatus;
  busy: boolean;
  /** Lido por leitores de tela. */
  anuncio: string;
  reserveWidth: boolean;
  iconOnly?: boolean;
}

/** Botão que troca de texto e ícone no mesmo lugar, com o ícone à direita. */
export const BotaoDeFaces = forwardRef<HTMLButtonElement, Props>(function BotaoDeFaces(
  { faces: lista, atual, status, busy, anuncio, reserveWidth, iconOnly = false, className, onKeyDown, "aria-label": ariaLabel, "aria-disabled": ariaDisabled, ...props }, ref,
) {
  const node = useRef<HTMLButtonElement | null>(null);
  const setRefs = useCallback((button: HTMLButtonElement | null) => {
    node.current = button;
    if (typeof ref === "function") ref(button); else if (ref) ref.current = button;
  }, [ref]);
  const label = lista.find(f => f.key === atual)?.label;
  return (
    <>
      <Moldura node={node} texto={`${atual} ${typeof label === "string" ? label : ""}`}>
        <Button
          {...props}
          iconOnly={iconOnly}
          // O tipo exige um nome quando não há texto; ele vem daqui ou de aria-labelledby, em props.
          aria-label={ariaLabel as string}
          ref={setRefs}
          className={[styles.action, className].filter(Boolean).join(" ")}
          loading={busy}
          showSpinner={false}
          onKeyDown={event => {
            // Enter segurado gera cliques em série; só o primeiro conta.
            if (event.repeat && (event.key === "Enter" || event.key === " ")) event.preventDefault();
            onKeyDown?.(event);
          }}
          aria-disabled={status === "pending" || ariaDisabled || undefined}
          data-state={status}
        >
          <span className={faces.faces} data-reserve={reserveWidth || undefined}>
            {lista.map(({ key, icon, label }) => (
              <span key={key} className={faces.face} data-label={key} data-current={key === atual || undefined} aria-hidden={key === atual ? undefined : true}>
                {iconOnly && icon ? null : conteudo(label)}{icon}
              </span>
            ))}
          </span>
        </Button>
      </Moldura>
      <span className={leitor.srOnly} role="status">{anuncio}</span>
    </>
  );
});
