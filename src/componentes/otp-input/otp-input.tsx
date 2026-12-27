"use client";

import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";
import { Casca, descrito } from "../../pecas/Campo";
import { recusar } from "../../pecas/recusar";
import styles from "./otp-input.module.css";

export interface OtpInputProps {
  length?: number;
  value?: string;
  onChange?: (value: string) => void;
  label: string;
  description?: string;
  error?: string;
  autoFocus?: boolean;
  disabled?: boolean;
  /** `text` aceita letras e números. */
  inputMode?: "numeric" | "text";
  className?: string;
}

export function OtpInput({ length = 6, value = "", onChange, label, description, error, autoFocus = false, disabled = false, inputMode = "numeric", className }: OtpInputProps) {
  const id = useId(), campo = useRef<HTMLInputElement>(null), caixa = useRef<HTMLDivElement>(null);
  const [ativa, setAtiva] = useState<number | null>(null), cursor = useRef<number | null>(null);
  /** A casa ativa fica selecionada: digitar troca o que está nela. */
  const irPara = (i: number) => {
    const el = campo.current!, casa = Math.max(0, Math.min(i, value.length, length - 1));
    el.setSelectionRange(casa, Math.min(value.length, casa + 1));
    setAtiva(casa);
  };
  useIsoLayoutEffect(() => { if (cursor.current !== null && document.activeElement === campo.current) irPara(cursor.current); cursor.current = null; });
  useEffect(() => { if (error && caixa.current) recusar(caixa.current); }, [error]);
  const mudar = (bruto: string, onde: number) => {
    const limpar = (s: string) => s.replace(inputMode === "numeric" ? /\D/g : /[^\p{L}\p{N}]/gu, ""), novo = limpar(bruto).slice(0, length);
    cursor.current = limpar(bruto.slice(0, onde)).length;
    if (novo !== value) onChange?.(novo); else irPara(cursor.current);
  };
  return (
    <Casca id={id} label={label} help={description} error={error} className={className}>
      <div ref={caixa} className={styles.codigo} data-invalid={error ? "" : undefined} data-disabled={disabled || undefined} style={{ "--_n": length } as CSSProperties}>
        <input
          ref={campo} id={id} type="text" inputMode={inputMode} autoComplete="one-time-code" autoCapitalize="off" autoCorrect="off" spellCheck={false} autoFocus={autoFocus} disabled={disabled} value={value}
          aria-invalid={error ? true : undefined} aria-describedby={descrito(id, { help: description, error })} onChange={event => mudar(event.target.value, event.target.selectionStart ?? event.target.value.length)}
          onFocus={() => irPara(value.length)} onBlur={() => setAtiva(null)}
          onClick={event => { const r = event.currentTarget.getBoundingClientRect(); if (event.detail && r.width) irPara(Math.floor((event.clientX - r.left) / r.width * length)); }}
          onKeyDown={event => {
            const passo = event.key === "ArrowLeft" ? -1 : event.key === "ArrowRight" ? 1 : 0;
            if (passo && !event.shiftKey && !event.metaKey && !event.ctrlKey) { event.preventDefault(); irPara((ativa ?? 0) + passo); }
            // Em uma casa vazia, apagar é da anterior.
            else if (event.key === "Backspace" && !event.metaKey && !event.ctrlKey && !event.altKey && value) {
              const { selectionStart: a, selectionEnd: b } = event.currentTarget, de = a === b ? (a ?? value.length) - 1 : a ?? 0;
              event.preventDefault();
              if (de >= 0) { cursor.current = de; onChange?.(value.slice(0, de) + value.slice(a === b ? de + 1 : b ?? de + 1)); }
            }
          }}
        />
        {Array.from({ length }, (_, i) => <span key={i} className={styles.casa} data-ativa={i === ativa || undefined} aria-hidden="true">{value[i] ? <span key={value[i]}>{value[i]}</span> : null}</span>)}
      </div>
    </Casca>
  );
}
