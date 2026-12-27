"use client";

import { forwardRef, useEffect, useId, useRef, useState, type InputHTMLAttributes, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { useEsc } from "../../ganchos/useEsc";
import { useValor } from "../../ganchos/useValor";
import { juntar } from "../../pecas/aparencia";
import { casasDe, limitar } from "../../pecas/degraus";
import { juntarRefs } from "../../pecas/juntarRefs";
import { recusar } from "../../pecas/recusar";
import { evaluateScrubExpression } from "./conta";
import styles from "./scrub-input.module.css";

export { evaluateScrubExpression } from "./conta";

export type ScrubInputSource = "scrub" | "type" | "key" | "reset";
export interface ScrubInputChangeDetails {
  source: ScrubInputSource;
  unit: string;
}
export interface ScrubInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "defaultValue" | "onChange" | "type" | "size" | "min" | "max" | "step" | "prefix"> {
  label: ReactNode;
  value?: number;
  defaultValue?: number;
  /** A cada mudança, inclusive no meio do arraste. */
  onValueChange?: (value: number, details: ScrubInputChangeDetails) => void;
  /** Uma vez, no fim: ao soltar, no Enter ou na tecla. */
  onValueCommit?: (value: number, details: ScrubInputChangeDetails) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Com Alt. O padrão é um décimo do passo. */
  fineStep?: number;
  /** Com Shift. O padrão são 10 passos. */
  coarseStep?: number;
  /** Casas decimais. */
  precision?: number;
  pixelsPerStep?: number;
  /** Passar do máximo volta ao mínimo, como em um ângulo. */
  wrap?: boolean;
  unit?: string;
  defaultUnit?: string;
  units?: readonly string[];
  onUnitChange?: (unit: string) => void;
  /** Valor do duplo clique no rótulo. */
  resetValue?: number;
  /** Mostra a parte do intervalo já preenchida. Ligado quando há mínimo e máximo. */
  track?: boolean;
  size?: "sm" | "md";
  /** Prende o ponteiro no arraste: ele não para na borda da tela. */
  pointerLock?: boolean;
  className?: string;
}

/** Px até o arraste valer. Antes disso é um clique, que leva ao campo. */
const FOLGA = 3;

export const ScrubInput = forwardRef<HTMLInputElement, ScrubInputProps>(function ScrubInput({ label, value, defaultValue = 0, onValueChange, onValueCommit, min = -Infinity, max = Infinity, step = 1, fineStep = step / 10, coarseStep = step * 10, precision, pixelsPerStep = 2, wrap = false, unit, defaultUnit, units, onUnitChange, resetValue, track, size = "md", pointerLock = true, className, disabled, readOnly, id, onKeyDown, onBlur, onFocus, ...props }, ref) {
  const auto = useId(), meu = id ?? auto, caixa = useRef<HTMLDivElement>(null), input = useRef<HTMLInputElement>(null), arraste = useRef<{ de: number; anda: number; valeu: boolean; ultimo: number } | null>(null);
  const [atual, mudar] = useValor<number, [ScrubInputChangeDetails]>(value, defaultValue, onValueChange), [medida, trocar] = useValor(unit, defaultUnit ?? units?.[0] ?? "", onUnitChange);
  const [rascunho, setRascunho] = useState<string | null>(null), [arrastando, setArrastando] = useState(false);
  const casas = precision ?? Math.max(casasDe(fineStep), casasDe(step)), finito = Number.isFinite(min) && Number.isFinite(max), preso = disabled || readOnly;
  const escrever = (v: number) => v.toLocaleString("pt-BR", { maximumFractionDigits: Math.min(20, casas), useGrouping: false });
  const caber = (v: number) => {
    const volta = max - min;
    return Number((wrap && finito && volta > 0 && (v < min || v > max) ? ((v - min) % volta + volta) % volta + min : limitar(v, min, max)).toFixed(Math.min(100, casas)));
  };
  const por = (v: number, source: ScrubInputSource, firme = true, deMedida = medida) => {
    const novo = caber(v);
    if (novo !== atual) mudar(novo, { source, unit: deMedida });
    if (firme && (novo !== atual || source === "scrub")) onValueCommit?.(novo, { source, unit: deMedida });
    return novo;
  };

  const firmar = () => {
    if (rascunho === null) return;
    const lido = evaluateScrubExpression(rascunho, units ?? (medida ? [medida] : []));
    setRascunho(null);
    if (!lido) { if (rascunho.trim()) recusar(caixa.current); return; }
    if (lido.unit && lido.unit !== medida) trocar(lido.unit);
    por(lido.value, "type", true, lido.unit ?? medida);
  };
  const teclou = (event: KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || event.nativeEvent.isComposing || event.ctrlKey || event.metaKey || readOnly) return;
    if (event.key === "Enter") { firmar(); input.current?.select(); return; }
    const sinal = { ArrowUp: 1, ArrowDown: -1, PageUp: 1, PageDown: -1 }[event.key];
    if (!sinal) return;
    event.preventDefault();
    const largo = event.shiftKey || event.key.startsWith("Page"), passo = largo ? coarseStep : event.altKey ? fineStep : step, de = rascunho === null ? atual : evaluateScrubExpression(rascunho, units ?? [medida])?.value ?? atual;
    setRascunho(null);
    // O passo largo para nos números redondos: de 51 vai a 60, e não a 61.
    por(largo ? (sinal > 0 ? Math.floor(de / passo + 1e-9) + 1 : Math.ceil(de / passo - 1e-9) - 1) * passo : de + sinal * passo, "key");
  };
  useEsc(rascunho !== null, () => { setRascunho(null); });

  const largar = (volta?: boolean) => {
    const a = arraste.current;
    arraste.current = null;
    setArrastando(false);
    if (document.pointerLockElement) document.exitPointerLock();
    if (!a?.valeu) { if (a && !volta) { input.current?.focus(); input.current?.select(); } return; }
    if (volta) por(a.de, "scrub", false); else onValueCommit?.(a.ultimo, { source: "scrub", unit: medida });
  };
  useEsc(arrastando, () => largar(true));
  useEffect(() => () => { if (arraste.current && document.pointerLockElement) document.exitPointerLock(); }, []);
  const pegar = (event: PointerEvent<HTMLElement>) => {
    if (preso || event.button) return;
    // Sem isto, o rótulo levaria o foco ao campo já no toque.
    event.preventDefault();
    firmar();
    arraste.current = { de: atual, anda: 0, valeu: false, ultimo: atual };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };
  const mover = (event: PointerEvent<HTMLElement>) => {
    const a = arraste.current;
    if (!a) return;
    a.anda += event.movementX;
    if (!a.valeu) {
      if (Math.abs(a.anda) < FOLGA) return;
      a.valeu = true;
      a.anda = 0;
      setArrastando(true);
      // O navegador pode negar, e o arraste segue sem ele.
      if (pointerLock && event.pointerType === "mouse") try { void Promise.resolve(event.currentTarget.requestPointerLock?.()).catch(() => {}); } catch { /* sem suporte */ }
    }
    const passo = event.shiftKey ? coarseStep : event.altKey ? fineStep : step;
    a.ultimo = por(a.de + Math.trunc(a.anda / pixelsPerStep) * passo, "scrub", false);
  };

  const cheio = (track ?? finito) && finito ? limitar((atual - min) / (max - min || 1), 0, 1) : 0, texto = rascunho ?? escrever(atual);
  return (
    <div ref={caixa} className={juntar(styles.caixa, className)} data-size={size} data-disabled={disabled || undefined} data-arrastando={arrastando || undefined}>
      {(track ?? finito) && finito ? <span className={styles.trilho} style={{ width: `${cheio * 100}%` }} aria-hidden="true" /> : null}
      <label
        htmlFor={meu} className={styles.rotulo} data-preso={preso || undefined} onPointerDown={pegar} onPointerMove={mover} onPointerUp={() => largar()} onPointerCancel={() => largar(true)}
        // O clique que vem depois do arraste levaria o foco ao campo.
        onClick={event => event.preventDefault()} onDoubleClick={() => { if (!preso && resetValue !== undefined) por(resetValue, "reset"); }}
      >{label}</label>
      <input
        {...props} ref={juntarRefs(input, ref)} id={meu} className={styles.valor} type="text" role="spinbutton" inputMode="decimal" autoComplete="off" spellCheck={false} disabled={disabled} readOnly={readOnly} value={texto}
        aria-valuenow={atual} aria-valuemin={Number.isFinite(min) ? min : undefined} aria-valuemax={Number.isFinite(max) ? max : undefined} aria-valuetext={medida ? `${escrever(atual)} ${medida}` : undefined}
        onChange={event => setRascunho(event.target.value)} onKeyDown={teclou} onFocus={event => { onFocus?.(event); event.currentTarget.select(); }} onBlur={event => { firmar(); onBlur?.(event); }}
      />
      {units && units.length > 1 ? <button type="button" className={styles.unidade} disabled={preso} aria-label={`Unidade: ${medida}. Trocar unidade`} onClick={() => trocar(units[(units.indexOf(medida) + 1) % units.length]!)}>{medida}</button> : medida ? <span className={styles.unidade} aria-hidden="true">{medida}</span> : null}
    </div>
  );
});
