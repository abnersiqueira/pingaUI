"use client";

import { Check } from "lucide-react";
import type { CSSProperties } from "react";
import { juntar } from "../../pecas/aparencia";
import { traco } from "../../pecas/icone";
import leitor from "../../pecas/so-leitor.module.css";
import styles from "./stepper.module.css";

export type StepperOrientation = "horizontal" | "vertical";
export type StepperStatus = "complete" | "current" | "upcoming" | "error";
export interface StepperStep {
  id: string;
  label: string;
  description?: string;
  /** O que falta corrigir. Toma o lugar da descrição. */
  error?: string;
}
export interface StepperProps {
  steps: StepperStep[];
  /** A etapa atual, a partir de 0. Igual ao número de etapas, todas estão prontas. */
  current: number;
  orientation?: StepperOrientation;
  /** Deixa voltar às etapas já feitas. */
  onStepSelect?: (index: number) => void;
  /** De quais etapas mostrar a descrição. */
  details?: "all" | "current";
  /** Só os números, com o nome da etapa atual embaixo dela. Em pouco espaço já é assim. */
  compact?: boolean;
  label?: string;
  completeLabel?: string;
  className?: string;
}

const falas: Record<StepperStatus, string> = { complete: ", Concluída", current: "", upcoming: ", Não iniciada", error: ", Erro" };

export function Stepper({ steps, current, orientation = "horizontal", onStepSelect, details = "all", compact = false, label = "Progresso", completeLabel = "Todas as etapas concluídas", className }: StepperProps) {
  const atual = Math.max(0, current), etapa = steps[atual], Raiz = onStepSelect ? "nav" : "div", Passo = onStepSelect ? "button" : "span";
  return (
    <Raiz role={onStepSelect ? undefined : "group"} aria-label={label} className={juntar(styles.raiz, className)} data-orientation={orientation} data-compact={compact || undefined}>
      <ol className={styles.lista}>
        {steps.map((passo, i) => {
          const status: StepperStatus = passo.error ? "error" : i < atual ? "complete" : i === atual ? "current" : "upcoming", volta = !!onStepSelect && i < atual, detalhe = passo.error ?? (details === "all" || i === atual ? passo.description : undefined);
          return (
            <li key={passo.id} data-status={status} data-atual={i === atual || undefined}>
              {i < steps.length - 1 ? <span className={styles.linha} data-feita={i < atual || undefined} aria-hidden="true" /> : null}
              <Passo className={styles.passo} aria-current={i === atual ? "step" : undefined} {...(onStepSelect ? { type: "button", "aria-disabled": !volta || undefined, tabIndex: volta ? undefined : -1, onClick: () => { if (volta) onStepSelect(i); } } : {})}>
                <span className={styles.marca} aria-hidden="true">{status === "complete" ? <Check {...traco} size={16} strokeWidth={2.25} /> : status === "error" ? "!" : i + 1}</span>
                <span className={styles.texto}><span className={styles.nome}>{passo.label}</span><span className={leitor.srOnly}>{falas[status]}</span>{detalhe ? <span className={styles.detalhe}>{detalhe}</span> : null}</span>
              </Passo>
            </li>
          );
        })}
      </ol>
      {/* O espaço antes do texto o leva para baixo da etapa atual, e encolhe quando o texto não cabe. */}
      <p className={styles.resumo} aria-hidden="true" style={{ "--_onde": etapa && steps.length > 1 ? atual / (steps.length - 1) : 0 } as CSSProperties}><span><b>{etapa?.label ?? completeLabel}</b>{etapa?.error ?? etapa?.description}</span></p>
      <span aria-live="polite" className={leitor.srOnly}>{etapa ? `Etapa ${atual + 1} de ${steps.length}: ${etapa.label}` : completeLabel}</span>
    </Raiz>
  );
}

export default Stepper;
