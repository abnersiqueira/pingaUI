"use client";

import { CircleAlert, CircleCheck } from "lucide-react";
import { cloneElement, createContext, useContext, useId, useRef, useState, type HTMLAttributes, type ReactElement, type ReactNode } from "react";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";
import { juntar } from "../../pecas/aparencia";
import { traco } from "../../pecas/icone";
import { Numero } from "../../pecas/Numero";
import leitor from "../../pecas/so-leitor.module.css";
import { Troca } from "../../pecas/Troca";
import styles from "./form-field.module.css";

export interface FormFieldControlProps {
  id: string;
  "aria-describedby"?: string;
  "aria-invalid"?: true;
  "aria-required"?: true;
  disabled?: boolean;
}
export interface FormFieldProps extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  label: ReactNode;
  /** O controle, que recebe os ids e o estado, ou uma função que os recebe. */
  children: ReactElement | ((control: FormFieldControlProps) => ReactNode);
  hint?: ReactNode;
  error?: ReactNode;
  success?: ReactNode;
  required?: boolean;
  optional?: boolean;
  /** Mostra o contador. Passar do limite marca o campo com erro, sem cortar o texto. */
  maxLength?: number;
  /** Quantos caracteres, quando o controle não é um campo comum. */
  count?: number;
  id?: string;
  disabled?: boolean;
}

const Contexto = createContext<FormFieldControlProps | null>(null);
/** Os ids e o estado do FormField em volta, para um controle próprio. */
export function useFormField(): FormFieldControlProps | null { return useContext(Contexto); }

const tamanho = (texto: unknown) => [...String(texto ?? "")].length;

export function FormField({ label, children, hint, error, success, required, optional, maxLength, count, id, disabled, className, ...props }: FormFieldProps) {
  const auto = useId(), meu = id ?? auto, caixa = useRef<HTMLDivElement>(null), [digitado, setDigitado] = useState<number>();
  const elemento = typeof children === "function" ? null : children as ReactElement<Record<string, unknown>>;
  const dado = elemento?.props.value ?? (digitado === undefined ? elemento?.props.defaultValue : undefined);
  const total = count ?? (dado !== undefined ? tamanho(dado) : digitado ?? 0), passou = maxLength !== undefined && total > maxLength;
  const tom = error ? "error" : success ? "success" : "hint", texto = error || success || hint, invalido = Boolean(error) || passou;
  const controle: FormFieldControlProps = {
    id: meu, "aria-describedby": [texto && `${meu}-message`, maxLength !== undefined && `${meu}-count`].filter(Boolean).join(" ") || undefined,
    ...(invalido && { "aria-invalid": true }), ...(required && { "aria-required": true }), ...(disabled && { disabled: true }),
  };
  // A lista com a primeira opção vazia, ainda sem escolha, parece um campo em branco. Um :has() que olhasse o value refaria a página a cada tecla.
  const conferir = () => { const lista = caixa.current!.firstElementChild; caixa.current!.toggleAttribute("data-placeholder", lista instanceof HTMLSelectElement && !lista.value && !lista.multiple); };
  useIsoLayoutEffect(conferir);
  const Icone = tom === "error" ? CircleAlert : CircleCheck;
  return (
    <div {...props} className={juntar(styles.raiz, className)} data-invalid={invalido ? "" : undefined} data-disabled={disabled ? "" : undefined}>
      <div className={styles.cabeca}>
        <label htmlFor={meu}>{label}</label>
        {required ? <span className={styles.marca} aria-hidden="true">Obrigatório</span> : optional ? <span className={styles.marca}>Opcional</span> : null}
      </div>
      <div ref={caixa} className={styles.controle} onInput={event => { if (maxLength !== undefined) setDigitado(tamanho((event.target as HTMLInputElement).value)); }} onChange={conferir}>
        <Contexto.Provider value={controle}>
          {typeof children === "function" ? children(controle) : cloneElement(elemento!, { ...controle, "aria-describedby": juntar(elemento!.props["aria-describedby"] as string | undefined, controle["aria-describedby"]) })}
        </Contexto.Provider>
      </div>
      <div className={styles.pe}>
        <div className={styles.mensagem} aria-live="polite">
          <Troca chave={tom} eixo="height">{texto ? <span id={`${meu}-message`} className={styles.linha} data-tone={tom}>{tom === "hint" ? null : <Icone {...traco} />}<span>{texto}</span></span> : null}</Troca>
        </div>
        {maxLength !== undefined ? (
          <span className={styles.conta} data-state={passou ? "over" : undefined}>
            <span id={`${meu}-count`} className={leitor.srOnly}>{total} de {maxLength} caracteres</span>
            <span className={leitor.srOnly} aria-live="polite">{passou ? `${total - maxLength} ${total - maxLength === 1 ? "caractere" : "caracteres"} acima do limite` : ""}</span>
            <span aria-hidden="true"><Numero texto={String(total)} valor={total} />/{maxLength}</span>
          </span>
        ) : null}
      </div>
    </div>
  );
}
