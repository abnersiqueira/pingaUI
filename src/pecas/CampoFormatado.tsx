import { Check } from "lucide-react";
import { useEffect, useImperativeHandle, useRef, useState, type ChangeEvent, type CompositionEvent, type FocusEvent, type ForwardedRef, type ReactNode } from "react";
import { mudanca, noFim, type Edicao, type Estado, type Formato } from "../formatos/edicao/edicao";
import { useIsoLayoutEffect } from "../ganchos/useIsoLayoutEffect";
import { aoSoltar, ouvirEntrada } from "./aoSoltar";
import { Campo, type FieldProps } from "./Campo";
import leitor from "./so-leitor.module.css";
import styles from "./campo.module.css";
import { traco } from "./icone";
import indicador from "./indicador.module.css";
import { recusar } from "./recusar";

export interface FormattedDetails {
  /** O valor como aparece na tela. */
  formatted: string;
  valid: boolean;
}
export interface FormattedFieldProps<V, D> extends Omit<FieldProps, "value" | "defaultValue" | "onChange" | "type" | "min" | "max" | "minLength" | "maxLength" | "pattern"> {
  value?: V | null;
  defaultValue?: V | null;
  /** A cada mudança feita pela pessoa. */
  onValueChange?: (value: V, details: D) => void;
  /** Mostra a espera de uma consulta, como a de CEP. */
  loading?: boolean;
  /** O que o leitor de tela ouve na espera. */
  loadingLabel?: string;
  /** O react-hook-form usa Controller: o register leria o texto formatado. */
  onChange?: never;
}
export interface FormattedTextFieldProps extends FormattedFieldProps<string, FormattedDetails> {
  /** Mensagem da conferência própria, ao sair do campo. `false` a desliga. */
  invalidMessage?: string | false;
}

interface Props<V, D> extends FormattedFieldProps<V, D> {
  formato: Formato<V>;
  detalhes: (value: V, valid: boolean) => D;
  /** O valor no FormData. */
  envio?: (value: V) => string;
  /** Desenha o visto quando o valor confere. */
  visto?: boolean;
  antes?: ReactNode;
  invalidMessage?: string | false;
  tipo?: "tel";
  campoRef: ForwardedRef<HTMLInputElement>;
}

export const detalhesDeTexto = (formato: Formato<string>) => (value: string, valid: boolean): FormattedDetails => ({ formatted: formato.texto(value), valid });

const semValor = (v: unknown) => !v && v !== 0;

export function CampoFormatado<V extends string | number | null, D>({
  formato, detalhes, envio = String, visto = false, antes, tipo, campoRef, invalidMessage = false,
  value, defaultValue, onValueChange, loading = false, loadingLabel = "Consultando…", name, error, onBlur, onCompositionEnd, ...props
}: Props<V, D>) {
  const inicial = (v: V | null | undefined) => noFim(formato.texto(v));
  const [estado, setEstado] = useState(() => inicial(value === undefined ? defaultValue : value));
  const [aberta, setAberta] = useState(false), [montado, setMontado] = useState(false);
  const [externo, setExterno] = useState(value), controlado = value !== undefined;
  const [reiniciado, setReiniciado] = useState(false);
  const node = useRef<HTMLInputElement | null>(null), caixa = useRef<HTMLDivElement>(null);
  const composto = useRef<Estado>(undefined), selecao = useRef<number>(undefined), desistir = useRef<() => void>(undefined);

  // O texto digitado fica enquanto significa o mesmo que `value`; senão, vale o que veio de fora.
  const igual = Object.is(formato.valor(formato.texto(value)), formato.valor(estado.texto));
  if (!Object.is(value, externo)) {
    setExterno(value);
    if (!igual) { setEstado(inicial(value)); setAberta(false); }
  }
  // Lido nesta renderização, e não no evento: o React reinicia o formulário de uma ação antes de entregar o `defaultValue` novo.
  if (reiniciado) {
    setReiniciado(false);
    setAberta(false);
    if (!controlado) setEstado(inicial(defaultValue));
  }
  const atual = igual || !controlado ? estado : inicial(value);
  const valor = formato.valor(atual.texto), vazio = semValor(valor), valido = !vazio && formato.valido(atual);

  const mudar = (input: HTMLInputElement, novo: Estado, inicio = novo.cursor, fim = inicio) => {
    // Escrever no meio da composição a interromperia.
    if (!composto.current) {
      input.value = novo.texto;
      // No Safari, mexer no cursor de quem não está no campo puxa o foco.
      if (document.activeElement === input) input.setSelectionRange(inicio, fim);
    }
    setEstado(novo);
    const depois = formato.valor(novo.texto), confere = formato.valido(novo);
    if (semValor(depois) || confere) setAberta(false);
    if (!Object.is(valor, depois)) onValueChange?.(depois, detalhes(depois, confere));
  };
  const editar = (input: HTMLInputElement, base: Estado, edicao: Edicao, inteiro: boolean) => {
    const novo = formato.editar(base, edicao);
    if (!novo) recusar(caixa.current);
    if (novo && novo !== base) mudar(input, novo);
    else mudar(input, base, inteiro ? edicao.fim : edicao.inicio, edicao.fim);
  };

  const aoMudar = (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget, { inputType, isComposing } = event.nativeEvent as InputEvent;
    // O fim da seleção: um texto arrastado para cá fica selecionado.
    const cursor = input.selectionEnd ?? input.value.length;
    if (isComposing) {
      composto.current ??= atual;
      return mudar(input, { texto: input.value, cursor, digitado: true });
    }
    const edicao = mudanca(atual.texto, input.value, cursor, inputType, selecao.current);
    selecao.current = undefined;
    editar(input, atual, edicao, !inputType || inputType.startsWith("history"));
  };
  const aoCompor = (event: CompositionEvent<HTMLInputElement>) => {
    onCompositionEnd?.(event);
    const base = composto.current, input = event.currentTarget;
    composto.current = selecao.current = undefined;
    if (base) editar(input, base, mudanca(base.texto, input.value, input.selectionEnd ?? input.value.length, "insertCompositionText"), false);
  };
  const aoSair = (event: FocusEvent<HTMLInputElement>) => {
    onBlur?.(event);
    // Resto que não forma valor, como "+", sai; em R$, os centavos se completam.
    setEstado(noFim(formato.texto(valor), atual.digitado));
    desistir.current?.();
    if (!vazio && !valido && !props.readOnly) desistir.current = aoSoltar(() => setAberta(true));
  };

  useEffect(() => () => desistir.current?.(), [value]);
  const monte = useRef(false);
  useIsoLayoutEffect(() => {
    const input = node.current!;
    ouvirEntrada();
    setMontado(true);
    // Escrito ou preenchido antes de o JavaScript chegar. No StrictMode o efeito roda duas vezes.
    if (!monte.current && input.value !== atual.texto) editar(input, atual, mudanca(atual.texto, input.value, 0), true);
    monte.current = true;
    // O onBeforeInput do React não é o do navegador.
    const guardar = () => { selecao.current = input.selectionStart!; };
    // No document, depois de o formulário poder cancelar.
    const aoReiniciar = (event: Event) => {
      if (event.defaultPrevented || event.target !== input.form) return;
      desistir.current?.();
      setReiniciado(true);
    };
    input.addEventListener("beforeinput", guardar);
    document.addEventListener("reset", aoReiniciar);
    // Os do campo saem com ele.
    return () => document.removeEventListener("reset", aoReiniciar);
  }, []);

  useImperativeHandle(campoRef, () => node.current!, []);
  const mensagem = aberta && !error && !props.readOnly && invalidMessage;
  return (
    <Campo
      {...props}
      ref={node}
      caixa={caixa}
      type={tipo}
      name={montado ? undefined : name}
      value={atual.texto}
      error={error || mensagem}
      aria-busy={loading || undefined}
      onChange={aoMudar}
      onBlur={aoSair}
      onCompositionEnd={aoCompor}
      antes={antes}
      depois={
        <span className={styles.sinal} data-ok={(visto && valido && !error && !loading) || undefined} data-loading={loading || undefined} aria-hidden="true">
          {visto ? <Check size={18} {...traco} /> : null}
          <span className={indicador.spinner} data-spinning={loading || undefined} />
        </span>
      }
      extra={
        <>
          {montado && name ? <input type="hidden" name={name} value={envio(valor)} form={props.form} disabled={props.disabled} /> : null}
          <span className={leitor.srOnly} role="status">{loading ? loadingLabel : mensagem}</span>
        </>
      }
    />
  );
}
