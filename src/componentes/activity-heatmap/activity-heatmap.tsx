"use client";

import { useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";
import { Dica, dica } from "../../graficos/Dica";
import css from "../../graficos/grafico.module.css";
import { juntar } from "../../pecas/aparencia";
import { andar } from "../../pecas/setas";
import leitor from "../../pecas/so-leitor.module.css";
import styles from "./activity-heatmap.module.css";

export interface ActivityDay {
  /** `AAAA-MM-DD`. */
  date: string;
  count: number;
}
export interface ActivityHeatmapProps {
  days: ActivityDay[];
  label: string;
  /** De quando são os dias, como `2026`. */
  period: string;
  unit?: { one: string; other: string };
  /** Até quanto vai cada um dos três primeiros tons; acima do último, o quarto. Sem ele, quatro partes iguais do maior dia. */
  thresholds?: [number, number, number];
  weekStartsOn?: 0 | 1;
  selectedDate?: string | null;
  /** Com ela, clique e Enter escolhem o dia. */
  onSelectDate?: (date: string) => void;
  /** Ao lado do total. */
  actions?: ReactNode;
  locale?: string;
  className?: string;
}

const CONTRIBUICOES = { one: "contribuição", other: "contribuições" }, DIA = 86_400_000;
const semDia = (data: string) => Date.parse(`${data}T00:00:00Z`);

export function ActivityHeatmap({ days, label, period, unit = CONTRIBUICOES, thresholds, weekStartsOn = 0, selectedDate = null, onSelectDate, actions, locale = "pt-BR", className }: ActivityHeatmapProps) {
  const id = useId(), caixa = useRef<HTMLDivElement>(null), rola = useRef<HTMLDivElement>(null), grade = useRef<HTMLDivElement>(null);
  const [lido, setLido] = useState<{ i: number; x: number; y: number } | null>(null), [foco, setFoco] = useState<number | null>(null), [nivel, setNivel] = useState<number | null>(null), [espia, setEspia] = useState<number | null>(null);
  const { dias, semanas, total, maior, antes, meses, sete } = useMemo(() => {
    const dias = days.filter(d => Number.isFinite(semDia(d.date))).map(d => ({ ...d, t: semDia(d.date) })).sort((a, b) => a.t - b.t), t0 = dias[0]?.t ?? 0, antes = (new Date(t0).getUTCDay() - weekStartsOn + 7) % 7;
    const fmtMes = new Intl.DateTimeFormat(locale, { month: "short", timeZone: "UTC" }), fmtDia = new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" });
    const onde = (t: number) => Math.round((t - t0) / DIA) + antes, semanas = dias.length ? Math.floor(onde(dias.at(-1)!.t) / 7) + 1 : 0;
    // Um mês ganha nome na primeira semana que começa nele, se sobra espaço até o seguinte.
    const meses: { semana: number; nome: string }[] = [];
    for (let s = 0; s < semanas; s++) { const d = new Date(t0 + (s * 7 - antes) * DIA), a = new Date(d.getTime() - 7 * DIA); if (s === 0 || d.getUTCMonth() !== a.getUTCMonth()) { if (meses.length && s - meses.at(-1)!.semana < 3) meses.pop(); meses.push({ semana: s, nome: fmtMes.format(d) }); } }
    return { dias: dias.map(d => ({ ...d, casa: onde(d.t) })), semanas, antes, meses, total: dias.reduce((a, d) => a + d.count, 0), maior: Math.max(0, ...dias.map(d => d.count)), sete: Array.from({ length: 7 }, (_, l) => fmtDia.format(new Date(Date.UTC(2023, 0, 1 + ((l + weekStartsOn) % 7))))) };
  }, [days, locale, weekStartsOn]);
  const [a, b, c] = thresholds ?? [0.25, 0.5, 0.75].map(p => Math.max(1, Math.ceil(maior * p))) as [number, number, number], tom = (n: number) => (n <= 0 ? 0 : n <= a ? 1 : n <= b ? 2 : n <= c ? 3 : 4);
  const numero = useMemo(() => new Intl.NumberFormat(locale), [locale]), conta = (n: number) => (n > 0 ? `${numero.format(n)} ${n === 1 ? unit.one : unit.other}` : `Nenhuma ${unit.one}`);
  const longa = useMemo(() => new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }), [locale]), curta = useMemo(() => new Intl.DateTimeFormat(locale, { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }), [locale]);
  const faixa = (n: number) => { const de = [0, 1, a + 1, b + 1, c + 1][n]!, ate = [0, a, b, c, Infinity][n]!; return n === 0 ? `nenhuma ${unit.one}` : ate === Infinity ? `${numero.format(de)} ou mais ${unit.other}` : de >= ate ? `${numero.format(ate)} ${ate === 1 ? unit.one : unit.other}` : `${numero.format(de)} a ${numero.format(ate)} ${unit.other}`; };
  const porCasa = useMemo(() => new Map(dias.map((d, i) => [d.casa, i])), [dias]), escolhido = dias.findIndex(d => d.date === selectedDate), parada = Math.min(foco ?? (escolhido >= 0 ? escolhido : dias.length - 1), dias.length - 1), aceso = espia ?? nivel, noNivel = aceso === null ? 0 : dias.filter(d => tom(d.count) === aceso).length;

  // O fim é o que interessa: em tela estreita, a rolagem já começa nele.
  useIsoLayoutEffect(() => { const el = rola.current; if (el) el.scrollLeft = el.scrollWidth; }, [semanas]);

  const ler = (i: number | null) => {
    if (i === null) { setLido(null); return; }
    const el = grade.current!.querySelector<HTMLElement>(`[data-index="${i}"]`)!.getBoundingClientRect(), r = caixa.current!.getBoundingClientRect();
    setLido({ i, x: el.left - r.left + el.width / 2, y: el.top - r.top + el.height / 2 });
  };
  const daqui = (alvo: EventTarget) => { const el = (alvo as Element).closest<HTMLElement>("[data-index]"); return el ? Number(el.dataset.index) : null; };
  const teclar = (event: KeyboardEvent) => {
    const i = daqui(event.target);
    if (i === null) return;
    if ((event.key === "Enter" || event.key === " ") && onSelectDate) { event.preventDefault(); onSelectDate(dias[i]!.date); return; }
    if (event.key === "Escape") { if (lido) { event.stopPropagation(); setLido(null); } return; }
    const casa = dias[i]!.casa, salto = { ArrowRight: 7, ArrowLeft: -7, ArrowDown: 1, ArrowUp: -1, PageDown: 28, PageUp: -28 }[event.key], alvo = event.key === "Home" ? 0 : event.key === "End" ? dias.length - 1 : salto && porCasa.get(casa + salto);
    if (alvo === undefined && !salto) return;
    event.preventDefault();
    if (alvo === undefined || alvo === 0 && salto === 0) return;
    grade.current!.querySelector<HTMLElement>(`[data-index="${alvo}"]`)!.focus();
  };
  const dia = lido ? dias[lido.i] : undefined;
  return (
    <div ref={caixa} className={juntar(css.raiz, styles.raiz, className)}>
      <div className={styles.topo}>
        <p><strong>{total > 0 ? conta(total) : `Nenhuma ${unit.one}`}</strong> em {period}</p>
        {actions}
      </div>
      <div className={styles.quadro}>
        <div aria-hidden="true" className={styles.dias}>{sete.map((nome, l) => <span key={l}>{(l + weekStartsOn) % 7 % 2 ? nome : ""}</span>)}</div>
        <div ref={rola} className={styles.rola} onScroll={() => setLido(null)}>
          <div aria-hidden="true" className={styles.meses} style={{ gridTemplateColumns: `repeat(${semanas}, var(--_passo))` }}>{meses.map(m => <span key={m.semana} style={{ gridColumnStart: m.semana + 1 }}>{m.nome}</span>)}</div>
          <div ref={grade} role="grid" aria-label={label} aria-readonly="true" aria-describedby={`${id}-ajuda`} className={styles.grid} data-escolhe={onSelectDate ? "" : undefined}
            onKeyDown={teclar} onPointerOver={event => { const i = daqui(event.target); if (i !== null) ler(i); }} onPointerLeave={() => setLido(null)} onFocus={event => { const i = daqui(event.target); if (i !== null) { setFoco(i); ler(i); } }} onBlur={() => setLido(null)}
            onClick={event => { const i = daqui(event.target); if (i !== null) onSelectDate?.(dias[i]!.date); }}>
            {Array.from({ length: 7 }, (_, l) => (
              <div key={l} role="row">
                {Array.from({ length: semanas }, (_, s) => {
                  const i = porCasa.get(s * 7 + l), d = i === undefined ? undefined : dias[i]!;
                  if (!d) return <span key={s} role="presentation" className={styles.falta} />;
                  const n = tom(d.count);
                  return <span key={s} role="gridcell" data-index={i} data-level={n} data-longe={(aceso !== null && n !== aceso) || undefined} tabIndex={i === parada ? 0 : -1} aria-selected={onSelectDate || selectedDate ? d.date === selectedDate : undefined} aria-label={`${conta(d.count)}, ${longa.format(d.t)}`} />;
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className={styles.legenda}>
        <p id={`${id}-ajuda`} className={leitor.srOnly}>Quanto mais forte a cor, mais {unit.other} no dia.</p>
        <span role="status">{aceso === null ? "" : `${noNivel === 1 ? "1 dia" : `${numero.format(noNivel)} dias`} com ${faixa(aceso)}`}</span>
        <span aria-hidden="true">Menos</span>
        <div role="group" aria-label="Destacar dias por nível" onKeyDown={event => { if (/^(Arrow|Home$|End$)/.test(event.key)) andar(event, event.currentTarget.querySelectorAll("button")); }}>
          {[0, 1, 2, 3, 4].map(n => <button key={n} type="button" data-level={n} tabIndex={n === (nivel ?? 0) ? 0 : -1} aria-pressed={nivel === n} aria-label={`Destacar dias com ${faixa(n)}`} onClick={() => setNivel(nivel === n ? null : n)} onPointerEnter={event => { if (event.pointerType === "mouse") setEspia(n); }} onPointerLeave={() => setEspia(null)}><i /></button>)}
        </div>
        <span aria-hidden="true">Mais</span>
      </div>
      <Dica lado="cima" em={lido && dia ? lido : null}>{dia ? <><p className={dica.forte}>{conta(dia.count)}</p><p>{curta.format(dia.t)}</p></> : null}</Dica>
    </div>
  );
}

export default ActivityHeatmap;
