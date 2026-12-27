"use client";

import { useRef } from "react";
import { juntar } from "../../pecas/aparencia";
import { Marca } from "../../pecas/Marca";
import { Numero } from "../../pecas/Numero";
import { andar } from "../../pecas/setas";
import leitor from "../../pecas/so-leitor.module.css";
import { Troca } from "../../pecas/Troca";
import styles from "./billing-toggle.module.css";

export interface BillingToggleOption {
  value: string;
  label: string;
  badge?: string;
  /** O selo quando a opção está escolhida, como "Você economiza 20%". */
  activeBadge?: string;
}
export interface BillingToggleProps {
  value: string;
  onValueChange: (value: string) => void;
  options?: BillingToggleOption[];
  label?: string;
  size?: "md" | "lg";
  className?: string;
}

const DEFAULT_OPTIONS: BillingToggleOption[] = [{ value: "monthly", label: "Mensal" }, { value: "yearly", label: "Anual", badge: "Economize 20%" }];

export function BillingToggle({ value, onValueChange, options = DEFAULT_OPTIONS, label = "Período de cobrança", size = "md", className }: BillingToggleProps) {
  const lugar = useRef<DOMRect | null>(null), parada = options.some(o => o.value === value) ? value : options[0]?.value;
  const escolher = (novo: string) => { if (novo !== value) onValueChange(novo); };
  return (
    <div role="radiogroup" aria-label={label} className={juntar(styles.grupo, className)} data-size={size} onKeyDown={event => { const novo = andar(event, event.currentTarget.querySelectorAll("button")); if (novo) escolher(novo.dataset.value!); }}>
      {options.map(opcao => {
        const marcada = opcao.value === value, selo = (marcada && opcao.activeBadge) || opcao.badge;
        return (
          <button key={opcao.value} type="button" role="radio" className={styles.opcao} data-value={opcao.value} aria-checked={marcada} tabIndex={opcao.value === parada ? 0 : -1} onClick={() => escolher(opcao.value)}>
            {marcada ? <Marca lugar={lugar} className={styles.marca} /> : null}
            {opcao.label}
            {selo ? <><span className={leitor.srOnly}>, </span><span className={styles.selo}><Troca chave={selo}>{selo}</Troca></span></> : null}
          </button>
        );
      })}
    </div>
  );
}

export interface BillingPriceProps {
  amount: number;
  currency?: string;
  period?: string;
  /** O preço de antes, riscado. */
  was?: number;
  decimals?: number;
  className?: string;
}

export function BillingPrice({ amount, currency = "R$", period, was, decimals = 0, className }: BillingPriceProps) {
  const dinheiro = (n: number) => n.toLocaleString("pt-BR", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  return (
    <span className={juntar(styles.preco, className)}>
      <span className={styles.valor}><span className={styles.moeda}>{currency}</span><Numero texto={dinheiro(amount)} valor={amount} /></span>
      {was !== undefined || period ? (
        <span className={styles.lado}>
          {was !== undefined ? <del><span className={leitor.srOnly}>antes </span>{currency}{dinheiro(was)}</del> : null}
          {period ? <span>{period}</span> : null}
        </span>
      ) : null}
    </span>
  );
}
