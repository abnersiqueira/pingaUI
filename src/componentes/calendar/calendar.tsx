"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef, useState } from "react";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";
import { useToday } from "../../lib/use-today";
import { juntar } from "../../pecas/aparencia";
import { diaPorExtenso, inicioDoDia, inicioDoMes, mesmoDia, mesmoMes, nomeDoMes, somarDias, somarMeses } from "../../pecas/calendario";
import { traco } from "../../pecas/icone";
import { focarDia, Mes } from "../../pecas/Mes";
import leitor from "../../pecas/so-leitor.module.css";
import { Button } from "../button/Button";
import styles from "./calendar.module.css";

export { useToday } from "../../lib/use-today";
export { inicioDoDia as startOfDay, mesmoDia as sameDay, somarDias as addDays, somarMeses as addMonths } from "../../pecas/calendario";

export type CalendarDateMatcher = (date: Date) => boolean;
export interface CalendarProps {
  value?: Date;
  onChange?: (date: Date) => void;
  /** Qualquer dia do mês à vista. */
  month?: Date;
  /** Recebe o primeiro dia do mês novo. */
  onMonthChange?: (month: Date) => void;
  minDate?: Date;
  maxDate?: Date;
  /** `true` para os dias que não se pode escolher. */
  disabledDates?: CalendarDateMatcher;
  locale?: string;
  className?: string;
  /** O botão que escolhe hoje. */
  showToday?: boolean;
}

export function Calendar({ value, onChange, month, onMonthChange, minDate, maxDate, disabledDates, locale = "pt-BR", className, showToday = false }: CalendarProps) {
  const raiz = useRef<HTMLElement>(null), hoje = useToday(), min = minDate && inicioDoDia(minDate), max = maxDate && inicioDoDia(maxDate);
  const [proprio, setProprio] = useState<Date>(), [andou, setAndou] = useState<Date>(), [rumo, setRumo] = useState(0), pede = useRef<Date>(undefined);
  const dentro = (d: Date) => (min && d < min ? min : max && d > max ? max : d), desligado = (d: Date) => (min !== undefined && d < min) || (max !== undefined && d > max) || !!disabledDates?.(d);
  const de = month ?? proprio ?? value ?? (hoje && dentro(hoje)), mes = de && inicioDoMes(de), [antes, setAntes] = useState(value);
  // Um valor novo de fora traz o mês dele.
  if (!mesmoDia(antes, value) && antes !== value) { setAntes(value); setAndou(undefined); if (value && !month) setProprio(inicioDoMes(value)); }

  const irPara = (novo: Date) => { if (mes && mesmoMes(novo, mes)) return; setRumo(mes && novo < mes ? -1 : 1); setProprio(inicioDoMes(novo)); onMonthChange?.(inicioDoMes(novo)); };
  const escolher = (dia: Date) => { setAndou(dia); irPara(dia); pede.current = dia; onChange?.(dia); };
  const andar = (dia: Date) => { setAndou(dia); irPara(dia); pede.current = dia; };
  // O dia de outro mês só existe depois que a grade dele chega.
  useIsoLayoutEffect(() => { focarDia(raiz.current, pede.current); pede.current = undefined; });

  const livre = (d?: Date) => (d && mes && mesmoMes(d, mes) && !desligado(d) ? d : undefined);
  const parada = livre(andou) ?? livre(value) ?? livre(hoje) ?? (mes && Array.from({ length: 31 }, (_, i) => somarDias(mes, i)).find(livre));
  const fimAntes = !mes || (min !== undefined && somarDias(mes, -1) < min), fimDepois = !mes || (max !== undefined && inicioDoMes(mes, 1) > max), titulo = mes ? nomeDoMes(mes, locale) : "\u00a0";
  return (
    <section ref={raiz} aria-label={mes ? titulo : undefined} className={juntar(styles.raiz, className)}>
      <header className={styles.topo}>
        <h2>{titulo}</h2>
        {showToday ? <Button variant="ghost" size="sm" disabled={!hoje || desligado(hoje)} aria-label={hoje ? `Hoje, ${diaPorExtenso(hoje, locale)}` : undefined} onClick={() => { if (hoje) escolher(hoje); }}>Hoje</Button> : null}
        <Button variant="ghost" size="sm" iconOnly aria-label="Mês anterior" aria-disabled={fimAntes || undefined} onClick={() => { if (mes && !fimAntes) irPara(inicioDoMes(mes, -1)); }}><ChevronLeft {...traco} size={16} /></Button>
        <Button variant="ghost" size="sm" iconOnly aria-label="Próximo mês" aria-disabled={fimDepois || undefined} onClick={() => { if (mes && !fimDepois) irPara(inicioDoMes(mes, 1)); }}><ChevronRight {...traco} size={16} /></Button>
      </header>
      <Mes mes={mes} hoje={hoje} locale={locale} parada={parada} vizinhos rumo={rumo} desligado={desligado} escolhido={d => mesmoDia(d, value)} aoEscolher={escolher} aoAndar={andar} />
      <span aria-live="polite" className={leitor.srOnly}>{rumo ? titulo : ""}</span>
    </section>
  );
}
