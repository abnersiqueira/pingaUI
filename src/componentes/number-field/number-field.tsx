"use client";

import { Minus, Plus } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState, type ChangeEvent, type KeyboardEvent, type PointerEvent } from "react";
import { useEvento } from "../../ganchos/useEvento";
import { useSeparador } from "../../ganchos/useSeparador";
import { useValor } from "../../ganchos/useValor";
import { casasDe, limitar } from "../../pecas/degraus";
import { traco } from "../../pecas/icone";
import { Numero } from "../../pecas/Numero";
import leitor from "../../pecas/so-leitor.module.css";
import styles from "./number-field.module.css";

export type NumberFieldAffix = string | ((value: number) => string);
export interface NumberFieldProps {
  label: string;
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Quanto PageUp, PageDown e Shift com as setas andam. O padrão são 10 passos. */
  largeStep?: number;
  description?: string;
  disabled?: boolean;
  id?: string;
  /** Texto antes do número. A função recebe o valor, para o plural. */
  prefix?: NumberFieldAffix;
  /** Texto depois do número. A função recebe o valor, para o plural. */
  suffix?: NumberFieldAffix;
  /** Arrastar o rótulo para os lados muda o valor. */
  scrub?: boolean;
  locale?: string;
  formatOptions?: { minimumFractionDigits?: number; maximumFractionDigits?: number; useGrouping?: boolean };
  size?: NumberFieldSize;
  /** Mostra o limite ao tentar passar dele. A função escreve o texto. */
  limitHint?: boolean | ((edge: "min" | "max", limit: number) => string);
}
export type NumberFieldSize = "sm" | "md" | "lg";

const escapar = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** Px de arraste por passo. */
const PASSO = 6;

export function NumberField({ label, value, defaultValue = 0, onValueChange, min = 0, max = Number.MAX_SAFE_INTEGER, step = 1, largeStep = step * 10, description, disabled, id, prefix, suffix, scrub = false, locale = "pt-BR", formatOptions, size = "md", limitHint = true }: NumberFieldProps) {
  const auto = useId(), meu = id ?? auto, input = useRef<HTMLInputElement>(null), casas = Math.min(20, Math.max(casasDe(step), formatOptions?.maximumFractionDigits ?? 0));
  const [atual, mudar] = useValor(value, defaultValue, onValueChange);
  // Rascunho: o que está sendo digitado. Nulo, o campo mostra o valor.
  const [rascunho, setRascunho] = useState<string | null>(null), [borda, setBorda] = useState<"min" | "max" | null>(null);
  const { minimumFractionDigits, maximumFractionDigits, useGrouping } = formatOptions ?? {};
  const formato = useMemo(() => {
    const maior = Math.max(maximumFractionDigits ?? casas, minimumFractionDigits ?? 0);
    return new Intl.NumberFormat(locale, { minimumFractionDigits: Math.min(maior, minimumFractionDigits ?? casas), maximumFractionDigits: maior, useGrouping: useGrouping ?? true });
  }, [locale, casas, minimumFractionDigits, maximumFractionDigits, useGrouping]);
  const simbolos = useMemo(() => {
    const partes = new Intl.NumberFormat(locale).formatToParts(-1234567.5), achar = (tipo: string, padrao: string) => partes.find(p => p.type === tipo)?.value ?? padrao;
    return { group: achar("group", "."), decimal: achar("decimal", ",") };
  }, [locale]);
  const separador = useSeparador(input, simbolos, casas);

  const arredondar = (n: number) => Number(n.toFixed(casas)), escrever = (n: number) => formato.format(n);
  const lerNumero = (texto: string) => { const n = Number(texto.split(simbolos.group).join("").replace(simbolos.decimal, ".")); return /\d/.test(texto) && Number.isFinite(n) ? arredondar(n) : null; };
  const afixo = (a: NumberFieldAffix | undefined, n: number) => typeof a === "function" ? a(n) : a ?? "", porExtenso = (n: number) => `${afixo(prefix, n)}${escrever(n)}${afixo(suffix, n)}`;
  const por = (bruto: number) => {
    const n = arredondar(limitar(bruto, min, max));
    setBorda(bruto > max ? "max" : bruto < min ? "min" : null);
    if (n !== atual) mudar(n);
  };
  const firmar = () => {
    if (rascunho === null) return;
    const n = lerNumero(rascunho);
    separador.esquecer();
    setRascunho(null);
    if (n !== null) por(n);
  };
  const andar = (quanto: number) => {
    const de = (rascunho === null ? null : lerNumero(rascunho)) ?? atual;
    separador.esquecer();
    setRascunho(null);
    por(arredondar(de + quanto));
  };

  function digitou(event: ChangeEvent<HTMLInputElement>) {
    if (rascunho === null) separador.esquecer();
    const campo = event.currentTarget, antes = rascunho ?? escrever(atual), lido = separador.ler(antes, campo, event.nativeEvent) ?? { texto: antes, cursor: antes.length };
    const fora = new RegExp(`[^0-9${escapar(simbolos.group)}${escapar(simbolos.decimal)}${min < 0 ? "\\-" : ""}]`, "g"), texto = lido.texto.replace(fora, ""), cursor = lido.texto.slice(0, lido.cursor).replace(fora, "").length;
    // Escrito aqui, antes do React: ele levaria o cursor para o fim.
    if (campo.value !== texto) { campo.value = texto; campo.setSelectionRange(cursor, cursor); }
    setRascunho(texto);
    setBorda(null);
    const n = lerNumero(texto);
    // Pela metade, um número fora dos limites ainda pode ser o começo de outro que cabe.
    if (n !== null && n >= min && n <= max && n !== atual) mudar(n);
  }
  function teclou(event: KeyboardEvent) {
    if (event.nativeEvent.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
    const { key } = event, passo = event.shiftKey ? largeStep : step;
    if (key === "Enter") { firmar(); return; }
    const fazer: (() => void) | undefined = { ArrowUp: () => andar(passo), ArrowDown: () => andar(-passo), PageUp: () => andar(largeStep), PageDown: () => andar(-largeStep), ...(rascunho === null && { Home: () => por(min), End: () => { if (max < Number.MAX_SAFE_INTEGER) por(max); } }) }[key];
    if (fazer) { event.preventDefault(); fazer(); }
  }

  // Segurar um botão repete, cada vez mais rápido.
  const espera = useRef<ReturnType<typeof setTimeout>>(undefined), repetiu = useRef(false), repetir = useEvento(andar);
  const soltar = () => clearTimeout(espera.current);
  useEffect(() => soltar, []);
  const noFim = (sinal: 1 | -1) => sinal > 0 ? atual >= max : atual <= min;
  const paradoNoFim = useEvento(noFim);
  const segurar = (event: PointerEvent, sinal: 1 | -1) => {
    if (event.button || disabled) return;
    repetiu.current = false;
    soltar();
    let vez = 0;
    const outra = () => { if (paradoNoFim(sinal)) return; repetiu.current = true; repetir(sinal * step); espera.current = setTimeout(outra, Math.max(40, 120 - vez++ * 8)); };
    espera.current = setTimeout(outra, 400);
  };
  const arraste = useRef<{ x: number; de: number } | null>(null);

  const limite = borda === "max" ? max : min, texto = rascunho ?? escrever(atual);
  const aviso = borda && limitHint ? typeof limitHint === "function" ? limitHint(borda, limite) : `${borda === "max" ? "Máx." : "Mín."} ${porExtenso(limite)}` : "";
  const botao = (sinal: 1 | -1) => {
    const Icone = sinal > 0 ? Plus : Minus;
    return (
      <button
        type="button" className={styles.passo} aria-controls={meu} aria-label={`${sinal > 0 ? "Aumentar" : "Diminuir"} ${label}`} disabled={disabled} aria-disabled={!disabled && noFim(sinal) || undefined}
        onPointerDown={event => segurar(event, sinal)} onPointerUp={soltar} onPointerLeave={soltar} onPointerCancel={soltar} onContextMenu={event => event.preventDefault()}
        // Depois de segurar, o clique que vem ao soltar não conta mais um.
        onClick={() => { if (repetiu.current) { repetiu.current = false; return; } andar(sinal * step); }}
      ><Icone {...traco} /></button>
    );
  };
  return (
    <div className={styles.raiz} data-size={size}>
      <div className={styles.corpo}>
        <div className={styles.cabeca}>
          <label
            htmlFor={meu} data-scrub={scrub && !disabled ? "" : undefined}
            onPointerDown={event => { if (!scrub || disabled || event.button) return; arraste.current = { x: event.clientX, de: atual }; event.currentTarget.setPointerCapture?.(event.pointerId); }}
            onPointerMove={event => { const a = arraste.current; if (a) por(a.de + Math.trunc((event.clientX - a.x) / PASSO) * (event.shiftKey ? largeStep : step)); }}
            onPointerUp={() => { arraste.current = null; }} onPointerCancel={() => { const a = arraste.current; arraste.current = null; if (a) por(a.de); }}
          >{label}</label>
          {aviso ? <span className={styles.limite}>{aviso}</span> : null}
        </div>
        <div className={styles.caixa} data-disabled={disabled || undefined}>
          {botao(-1)}
          <div className={styles.valor} onMouseDown={event => { if (event.target !== input.current) { event.preventDefault(); input.current?.focus(); } }}>
            {prefix ? <span className={styles.afixo} aria-hidden="true">{afixo(prefix, atual)}</span> : null}
            <span className={styles.numero} data-editando={rascunho === null ? undefined : ""}>
              <span className={styles.espelho} aria-hidden="true">{rascunho === null ? <Numero texto={texto} valor={atual} /> : texto || " "}</span>
              <input
                ref={input} id={meu} role="spinbutton" type="text" inputMode={min < 0 ? "text" : casas ? "decimal" : "numeric"} autoComplete="off" spellCheck={false} disabled={disabled} value={texto} aria-describedby={description ? `${meu}-description` : undefined}
                aria-valuenow={atual} aria-valuetext={porExtenso(atual)} aria-valuemin={min} aria-valuemax={max < Number.MAX_SAFE_INTEGER ? max : undefined} onChange={digitou} onKeyDown={teclou} onBlur={() => { firmar(); setBorda(null); }}
              />
            </span>
            {suffix ? <span className={styles.afixo} aria-hidden="true">{afixo(suffix, atual)}</span> : null}
          </div>
          {botao(1)}
        </div>
      </div>
      {description ? <span id={`${meu}-description`} className={styles.ajuda}>{description}</span> : null}
      <span className={leitor.srOnly} aria-live="polite" aria-atomic="true">{borda ? `${porExtenso(limite)}, ${borda === "max" ? "máximo" : "mínimo"}` : ""}</span>
    </div>
  );
}
