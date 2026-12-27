"use client";

import { Star } from "lucide-react";
import { useId, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { useValor } from "../../ganchos/useValor";
import { juntar } from "../../pecas/aparencia";
import { traco } from "../../pecas/icone";
import { Reservado } from "../../pecas/Reservado";
import leitor from "../../pecas/so-leitor.module.css";
import styles from "./rating.module.css";

export interface RatingProps {
  label: string;
  value?: number;
  defaultValue?: number;
  onChange?: (value: number) => void;
  max?: number;
  readOnly?: boolean;
  disabled?: boolean;
  description?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
  allowHalf?: boolean;
  /** Tocar na nota atual a remove. */
  allowClear?: boolean;
  showValue?: boolean;
  /** Uma palavra por estrela. Com 5 estrelas, o padrão vai de Ruim a Excelente. */
  valueLabels?: readonly string[];
  emptyLabel?: string;
  name?: string;
}

const palavras = ["Ruim", "Regular", "Bom", "Ótimo", "Excelente"], nenhuma: readonly string[] = [];
const numero = (n: number) => n.toLocaleString("pt-BR");

export function Rating({ label, value, defaultValue = 0, onChange, max = 5, readOnly = false, disabled = false, description, size = "md", className, allowHalf = false, allowClear = true, showValue = true, valueLabels, emptyLabel = "Sem nota", name }: RatingProps) {
  const id = useId(), grupo = useRef<HTMLDivElement>(null), passo = allowHalf ? .5 : 1;
  const [bruta, mudar] = useValor(value, defaultValue, onChange), [previa, setPrevia] = useState<number | null>(null), [aviso, setAviso] = useState("");
  const nota = Math.min(max, Math.max(0, Math.round(bruta / passo) * passo)), vista = previa ?? nota;
  const nomes = valueLabels ?? (max === palavras.length ? palavras : nenhuma);
  const palavra = (n: number) => n ? nomes[n - 1] ?? `${numero(n)} de ${max}` : emptyLabel;
  const valores = Array.from({ length: Math.round(max / passo) }, (_, i) => (i + 1) * passo);
  const dar = (n: number, limpa: boolean) => {
    const nova = limpa && n === nota ? 0 : n;
    // Fora do limite de antes, ainda que a estrela seja a mesma, a nota certa precisa chegar a quem usa.
    if (nova === bruta) return;
    setAviso(nova ? "" : "Nota removida");
    if (!nova) setPrevia(null);
    mudar(nova);
  };
  const teclar = (event: KeyboardEvent) => {
    const { key } = event, digito = /^[1-9]$/.test(key) ? Number(key) : 0;
    const novo = key === "ArrowRight" || key === "ArrowUp" ? Math.min(max, nota + passo) : key === "ArrowLeft" || key === "ArrowDown" ? Math.max(passo, nota - passo) : key === "Home" ? passo : key === "End" ? max : digito && digito <= max ? digito : 0;
    if (!novo || event.ctrlKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    dar(novo, false);
    grupo.current!.querySelector<HTMLElement>(`[data-value="${novo}"]`)?.focus();
  };
  const toque = (n: number) => (
    <button
      key={n} type="button" role="radio" className={styles.toque} data-value={n} data-meia={n % 1 ? "" : undefined} disabled={disabled} aria-checked={n === nota} tabIndex={n === (nota || passo) ? 0 : -1}
      aria-label={`${nomes[n - 1] ? `${nomes[n - 1]}, ` : ""}${numero(n)} de ${max} ${max === 1 ? "estrela" : "estrelas"}`}
      onPointerEnter={event => { if (event.pointerType === "mouse") setPrevia(n); }} onClick={() => dar(n, allowClear)}
    />
  );
  return (
    <div className={juntar(styles.nota, className)} data-size={size} data-disabled={disabled || undefined}>
      <span id={`${id}-label`} className={styles.rotulo}>{label}</span>
      <div className={styles.linha}>
        <div
          ref={grupo} className={styles.estrelas} aria-describedby={description ? `${id}-description` : undefined} onPointerLeave={() => setPrevia(null)}
          {...(readOnly ? { role: "img", "aria-label": `${label}: ${nota ? `${numero(nota)} de ${max}` : emptyLabel}` } : { role: "radiogroup", "aria-labelledby": `${id}-label`, "aria-disabled": disabled || undefined, onKeyDown: teclar })}
        >
          {Array.from({ length: max }, (_, i) => {
            const parte = Math.min(1, Math.max(0, vista - i));
            return (
              <span key={i} className={styles.casa} data-sai={nota > i && parte < 1 && vista !== nota ? "" : undefined} style={{ "--_parte": `${parte * 100}%` } as CSSProperties}>
                <Star className={styles.vazia} {...traco} />
                <span className={styles.cheia} aria-hidden="true"><Star {...traco} /></span>
                {readOnly ? null : valores.filter(n => Math.ceil(n) === i + 1).map(toque)}
              </span>
            );
          })}
        </div>
        {showValue ? <span className={styles.palavra} data-vazia={vista ? undefined : ""} aria-hidden="true"><Reservado texto={palavra(vista)} outros={[emptyLabel, ...valores.map(palavra)]} /></span> : null}
      </div>
      {description ? <span id={`${id}-description`} className={styles.ajuda}>{description}</span> : null}
      {readOnly ? null : <span className={leitor.srOnly} aria-live="polite">{aviso}</span>}
      {name ? <input type="hidden" name={name} value={nota} disabled={disabled} /> : null}
    </div>
  );
}
