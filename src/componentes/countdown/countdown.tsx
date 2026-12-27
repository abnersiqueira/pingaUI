"use client";

import { forwardRef, useEffect, useState, type ReactNode, type Ref } from "react";
import { useEvento } from "../../ganchos/useEvento";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";
import { juntar } from "../../pecas/aparencia";
import { Numero } from "../../pecas/Numero";
import leitor from "../../pecas/so-leitor.module.css";
import { Troca } from "../../pecas/Troca";
import styles from "./countdown.module.css";

export type CountdownUnit = "days" | "hours" | "minutes" | "seconds";
export interface CountdownProps {
  /** Um texto sem fuso vale na hora de `timeZone`, ou na de quem vê. */
  target: Date | number | string;
  timeZone?: string;
  /** O que passa da maior unidade se soma nela: sem dias, 50 horas são 50 horas. */
  units?: CountdownUnit[];
  variant?: "large" | "compact";
  completeLabel?: ReactNode;
  onComplete?: () => void;
  label?: string;
  /** O relógio, para testes ou para seguir a hora do servidor. */
  clock?: () => number;
  ref?: Ref<HTMLDivElement>;
  className?: string;
}

const unidades: Record<CountdownUnit, [ms: number, um: string, muitos: string, curto: string]> = {
  days: [86_400_000, "Dia", "Dias", "d"], hours: [3_600_000, "Hora", "Horas", "h"], minutes: [60_000, "Minuto", "Minutos", "min"], seconds: [1000, "Segundo", "Segundos", "s"],
};
const todas = Object.keys(unidades) as CountdownUnit[];
const relogio = () => Date.now();

/** Quantos ms o relógio de `fuso` está à frente do UTC naquele instante. */
function diferenca(instante: number, fuso: string) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: fuso, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }).formatToParts(instante).map(x => [x.type, Number(x.value)]));
  return Date.UTC(p.year!, p.month! - 1, p.day, p.hour, p.minute, p.second) - Math.floor(instante / 1000) * 1000;
}

/** O instante do alvo, em ms. Uma data sem hora é a meia-noite, e não a de Londres, como faz o Date. */
export function toEpoch(target: Date | number | string, timeZone?: string): number {
  if (typeof target !== "string") return Number(target);
  const texto = target.trim(), completo = /^\d{4}-\d{2}-\d{2}$/.test(texto) ? `${texto}T00:00` : texto;
  if (!timeZone || /(z|[+-]\d{2}:?\d{2})$/i.test(completo)) return new Date(completo).getTime();
  const comoUtc = new Date(`${completo}Z`).getTime();
  if (Number.isNaN(comoUtc)) return comoUtc;
  // Duas vezes, porque a diferença é outra do lado de lá da mudança de horário.
  return comoUtc - diferenca(comoUtc - diferenca(comoUtc, timeZone), timeZone);
}

export const Countdown = forwardRef<HTMLDivElement, Omit<CountdownProps, "ref">>(function Countdown({ target, timeZone, units = todas, variant = "large", completeLabel = "No ar", onComplete, label = "Tempo restante", clock = relogio, className }, ref) {
  const fim = toEpoch(target, timeZone), agora = useEvento(clock), acabou = useEvento(() => onComplete?.());
  // Nulo até chegar ao navegador: a hora do servidor é outra, e o texto dos dois não bateria.
  const [falta, setFalta] = useState<number | null>(null);
  const ler = useEvento(() => Math.max(0, fim - agora()) || 0);
  useIsoLayoutEffect(() => { setFalta(ler()); }, [fim, ler]);
  useEffect(() => {
    let espera: ReturnType<typeof setTimeout>;
    const andar = () => {
      const resta = ler();
      setFalta(resta);
      if (!resta) { acabou(); return; }
      espera = setTimeout(andar, resta % 1000 || 1000);
    };
    const primeiro = ler();
    if (primeiro) espera = setTimeout(andar, primeiro % 1000 || 1000);
    return () => clearTimeout(espera);
  }, [fim, ler, acabou]);

  // O último segundo aparece como 1, e não como 0.
  let resto = Math.ceil((falta ?? 0) / 1000) * 1000;
  const partes = todas.filter(u => units.includes(u)).map(u => {
    const [ms, um, muitos, curto] = unidades[u], n = Math.floor(resto / ms);
    resto -= n * ms;
    return { u, n, nome: n === 1 ? um : muitos, curto };
  });
  const pronto = falta === 0;
  return (
    <div ref={ref} role="timer" aria-label={label} className={juntar(styles.raiz, className)} data-variant={variant} data-espera={falta === null || undefined}>
      <span className={leitor.srOnly}>{pronto ? completeLabel : partes.map(p => `${p.n} ${p.nome.toLowerCase()}`).join(", ")}</span>
      <Troca chave={String(pronto)}>
        {pronto ? <span className={styles.fim} aria-hidden="true">{completeLabel}</span> : (
          <span className={styles.partes} aria-hidden="true">
            {partes.map(p => (
              <span key={p.u} className={styles.parte}>
                <span className={styles.numero}><Numero texto={String(p.n).padStart(2, "0")} valor={-p.n} /></span>
                <span className={styles.nome}>{variant === "compact" ? p.curto : p.nome}</span>
              </span>
            ))}
          </span>
        )}
      </Troca>
    </div>
  );
});

export default Countdown;
