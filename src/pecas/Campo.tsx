import { forwardRef, useId, useReducer, useRef, type InputHTMLAttributes, type ReactNode, type Ref } from "react";
import { useIsoLayoutEffect } from "../ganchos/useIsoLayoutEffect";
import { Moldura } from "./Moldura";
import { aoParar } from "./ritmo";
import { Vao } from "./Vao";
import leitor from "./so-leitor.module.css";
import styles from "./campo.module.css";

export interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: ReactNode;
  help?: ReactNode;
  error?: ReactNode;
  /** Marca visível ao lado do rótulo quando o campo tem `required`. */
  requiredLabel?: string;
}

/** Erro no lugar da ajuda, que continua na página para descrever o campo. O erro que sai guarda o texto até apagar. */
function NoLugar({ helpId, errorId, help, error }: { helpId: string; errorId: string; help: string; error: ReactNode }) {
  const node = useRef<HTMLDivElement>(null), saindo = useRef<HTMLSpanElement>(null);
  const ultimo = useRef(error), [, redesenhar] = useReducer((n: number) => n + 1, 0), temErro = Boolean(error);
  useIsoLayoutEffect(() => { if (error) ultimo.current = error; });
  useIsoLayoutEffect(() => {
    if (!temErro && ultimo.current) return aoParar(saindo.current, () => { ultimo.current = undefined; redesenhar(); });
  }, [temErro]);
  return (
    <Moldura node={node} texto={error || help} eixo="height">
      <div ref={node} className={styles.mensagens}>
        <span id={helpId} className={styles.help} data-off={error ? true : undefined}>{help}</span>
        <span ref={saindo} id={errorId} className={styles.error} data-off={error ? undefined : true}>{error || ultimo.current}</span>
      </div>
    </Moldura>
  );
}

function Erro({ id, children }: { id: string; children: ReactNode }) {
  const node = useRef<HTMLSpanElement>(null);
  return <Moldura node={node} texto={children} eixo="height"><span ref={node} id={id} className={styles.error}>{children}</span></Moldura>;
}

export interface CascaProps {
  id: string;
  label: ReactNode;
  help?: ReactNode;
  error?: ReactNode;
  required?: boolean;
  requiredLabel?: string;
  /** O rótulo só para o leitor de tela. */
  semRotulo?: boolean;
  /** Do outro lado do rótulo. */
  canto?: ReactNode;
  /** Fora da vista, no fim. */
  extra?: ReactNode;
  className?: string;
  children: ReactNode;
}

/** Os ids da ajuda e do erro, para o controle dentro da casca. */
export const descrito = (id: string, { help, error }: { help?: ReactNode; error?: ReactNode }, mais?: string) => [mais, help && `${id}-help`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;

/** Rótulo em cima, ajuda e erro embaixo: o que todo campo tem em volta do controle. */
export function Casca({ id, label, help, error, required, requiredLabel = "(obrigatório)", semRotulo, canto, extra, className, children }: CascaProps) {
  const helpId = `${id}-help`, errorId = `${id}-error`;
  const rotulo = (
    <label className={semRotulo ? leitor.srOnly : styles.label} htmlFor={id}>
      {label}
      {/* Leitores de tela já leem o required do campo. */}
      {required && requiredLabel ? <span className={styles.required} aria-hidden="true"> {requiredLabel}</span> : null}
    </label>
  );
  return (
    <div className={[styles.field, className].filter(Boolean).join(" ")} data-invalid={error ? true : undefined}>
      {canto ? <div className={styles.cabeca}>{rotulo}{canto}</div> : rotulo}
      {children}
      {typeof help === "string" && help ? <NoLugar {...{ helpId, errorId, help, error }} /> : (
        <>
          {/* Pode ter um link: sair de perto na hora do clique tiraria o alvo de baixo do ponteiro. */}
          {help ? <span id={helpId} className={styles.help}>{help}</span> : null}
          <Vao open={Boolean(error)}><Erro id={errorId}>{error}</Erro></Vao>
        </>
      )}
      {extra}
    </div>
  );
}

interface Props extends FieldProps {
  /** No começo e no fim do campo, por cima dele. */
  antes?: ReactNode;
  depois?: ReactNode;
  /** Fora da vista, no fim do contêiner. */
  extra?: ReactNode;
  caixa?: Ref<HTMLDivElement>;
  /** A borda fica na caixa, e `antes` e `depois` ocupam lugar ao lado do texto. */
  grupo?: boolean;
  classeDoInput?: string;
}

/** O que o Field e os campos formatados têm em comum. A caixa em volta do campo só existe quando há algo dentro dela. */
export const Campo = forwardRef<HTMLInputElement, Props>(function Campo(
  { label, help, error, requiredLabel, id, className, classeDoInput, antes, depois, extra, caixa, grupo = false, "aria-describedby": describedBy, ...props },
  ref,
) {
  const auto = useId(), inputId = id ?? auto;
  const input = (
    <input
      {...props}
      ref={ref}
      id={inputId}
      className={classeDoInput ? `${styles.input} ${classeDoInput}` : styles.input}
      aria-invalid={error ? true : props["aria-invalid"]}
      aria-describedby={descrito(inputId, { help, error }, describedBy)}
    />
  );
  return (
    <Casca id={inputId} required={props.required} {...{ label, help, error, requiredLabel, className, extra }}>
      {grupo ? <div className={styles.grupo} data-disabled={props.disabled || undefined}>{antes}{input}{depois}</div>
        : antes || depois ? <div ref={caixa} className={styles.caixa} data-antes={antes ? true : undefined}>{antes}{input}{depois}</div> : input}
    </Casca>
  );
});
