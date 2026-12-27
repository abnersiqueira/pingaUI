import { useEffect, useRef, useState, type CSSProperties, type ButtonHTMLAttributes, type KeyboardEvent, type MouseEvent } from "react";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";
import { Item, ItemGroup } from "../item/Item";
import { chave, colunas, dia, distancia, faixas, inteiro, minutoDe, somar, ultimoDia, type CalendarEvent } from "./agenda";
import type { CalendarSlot, EventCalendarLabels } from "./EventCalendar";
import styles from "./event-calendar.module.css";

export interface Vista {
  dias: Date[];
  eventos: CalendarEvent[];
  hoje: Date | undefined;
  data: Date;
  formatos: Record<"hora" | "dia" | "curto", Intl.DateTimeFormat>;
  textos: EventCalendarLabels;
  horas: (h: { start: Date; end: Date }) => string;
  quando: (e: CalendarEvent) => string;
  /** O id do evento na mão. */
  mao: string | undefined;
  verDia: (d: Date) => void;
  onSlotSelect: ((slot: CalendarSlot) => void) | undefined;
  aoEscolher: ((e: CalendarEvent) => void) | undefined;
  evento: (e: CalendarEvent) => ButtonHTMLAttributes<HTMLButtonElement>;
}
const vars = (v: Record<string, number>) => v as CSSProperties;

/** Uma casa vazia por vez entra no Tab; as setas andam entre elas. */
function useVagas(colunas: number, linhas: number, inicio: [number, number]) {
  const [atual, setAtual] = useState(inicio), caixa = useRef<HTMLDivElement>(null);
  const [c, l] = [Math.min(atual[0], colunas - 1), Math.min(atual[1], linhas - 1)];
  const vaga = (coluna: number, linha: number) => ({
    type: "button" as const, className: styles.vaga, "data-vaga": `${coluna},${linha}`, tabIndex: coluna === c && linha === l ? 0 : -1,
    onFocus: () => setAtual([coluna, linha]),
    onKeyDown: (e: KeyboardEvent) => {
      const passo = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, [number, number]>)[e.key];
      if (!passo) return;
      e.preventDefault();
      caixa.current?.querySelector<HTMLElement>(`[data-vaga="${coluna + passo[0]},${linha + passo[1]}"]`)?.focus();
    },
  });
  return { caixa, vaga };
}

/** As barras que ocupam dias inteiros: na faixa de cima da semana e em cada semana do mês. */
function Barras({ v, dias, linhaDe, ate }: { v: Vista; dias: Date[]; linhaDe: number; ate?: number }) {
  return faixas(v.eventos, dias, v.mao).filter(f => ate === undefined || f.linha < ate).map(f => {
    const e = f.evento, comHora = !inteiro(e);
    return (
      // O mesmo evento em outra semana é só a continuação: um Tab basta.
      <button key={e.id} type="button" {...v.evento(e)} className={styles.barraDeDias} tabIndex={f.antes && f.de === 0 && distancia(v.dias[0]!, e.start) >= 0 ? -1 : 0}
        data-antes={f.antes || undefined} data-depois={f.depois || undefined} data-hora={comHora || undefined} style={{ gridColumn: `${f.de + 1} / ${f.ate + 2}`, gridRow: f.linha + linhaDe }}>
        {comHora ? <><span className={styles.ponto} /><span className={styles.hora}>{v.formatos.hora.format(e.start)}</span></> : null}<span className={styles.nome}>{e.title}</span>
        {e.allDay && !f.depois ? <span data-borda="" className={styles.bordaLateral} /> : null}
      </button>
    );
  });
}

function Agora() {
  const [agora, setAgora] = useState(() => new Date());
  useEffect(() => { const relogio = setInterval(() => setAgora(new Date()), 60_000); return () => clearInterval(relogio); }, []);
  return <div className={styles.agora} aria-hidden="true" style={vars({ "--_i": minutoDe(agora) })} />;
}

/** Quantas linhas inteiras do título cabem com a hora embaixo, para uma hora de `px` de altura. */
const linhasDoNome = (minutos: number, px: number) => Math.max(1, Math.floor((minutos / 60 * px - 24) / 16.2));

export function Horas(v: Vista) {
  const { dias, formatos: f, textos: t, hoje } = v;
  const coluna = Math.max(0, dias.findIndex(d => +d === +(hoje ?? 0)));
  const { caixa, vaga } = useVagas(dias.length, 24, [coluna, 8]);
  // Abre com o começo do expediente à vista, e não a madrugada.
  useIsoLayoutEffect(() => {
    const area = caixa.current!, grade = area.querySelector<HTMLElement>("[data-horas]")!;
    area.scrollTop = grade.offsetHeight / 24 * 7.5;
    // Em tela estreita, a semana passa da largura: vai até hoje, se ele ficou de fora.
    const alvo = area.querySelectorAll<HTMLElement>("[data-horas]")[coluna]!;
    if (alvo.getBoundingClientRect().right > area.getBoundingClientRect().right) area.scrollLeft = coluna * alvo.offsetWidth;
  }, []);
  const linhas = Math.max(1, ...faixas(v.eventos.filter(inteiro), dias, v.mao).map(x => x.linha + 1));
  return (
    <div ref={caixa} className={styles.rolagem} data-rolagem="" style={vars({ "--_dias": dias.length })}>
      <div className={styles.topo} data-topo="">
        <span />
        <div className={styles.dias}>
          {dias.map(d => <div key={+d} className={styles.dia} data-hoje={+d === +(hoje ?? 0) || undefined}><span>{f.curto.format(d)}</span><b>{d.getDate()}</b></div>)}
        </div>
        <span className={styles.canto}>{t.allDay}</span>
        <div className={`${styles.dias} ${styles.inteiros}`} style={{ gridTemplateRows: `repeat(${linhas}, var(--_barra))` }}>
          {dias.map((d, i) => <div key={+d} data-dia={chave(d)} className={styles.casa} style={{ gridColumn: i + 1 }} />)}
          <Barras v={{ ...v, eventos: v.eventos.filter(inteiro) }} dias={dias} linhaDe={1} />
        </div>
      </div>
      <div className={styles.corpo}>
        <div className={styles.relogio} aria-hidden="true">{Array.from({ length: 23 }, (_, h) => <span key={h} style={vars({ "--_i": (h + 1) * 60 })}>{f.hora.format(new Date(2000, 0, 1, h + 1))}</span>)}</div>
        <div className={styles.dias}>
          {dias.map((d, c) => (
            <div key={+d} data-horas="" role="group" aria-label={f.dia.format(d)} className={styles.coluna}>
              {v.onSlotSelect ? Array.from({ length: 24 }, (_, h) => (
                <button key={h} {...vaga(c, h)} aria-label={`${f.dia.format(d)}, ${f.hora.format(somar(d, 0, h * 60))}`} onClick={(e: MouseEvent) => {
                  // Com o ponteiro, a metade de baixo é a meia hora. Pelo teclado, detail é 0.
                  const r = e.currentTarget.getBoundingClientRect(), start = somar(d, 0, h * 60 + (e.detail && e.clientY > r.top + r.height / 2 ? 30 : 0));
                  v.onSlotSelect!({ start, end: somar(start, 0, 60), allDay: false });
                }} />
              )) : null}
              {+d === +(hoje ?? 0) ? <Agora /> : null}
              {colunas(v.eventos, d).map(p => {
                const e = p.evento;
                return (
                  <button key={e.id} type="button" {...v.evento(e)} className={styles.evento} tabIndex={p.antes && dia(e.start) >= dias[0]! ? -1 : 0} data-antes={p.antes || undefined} data-depois={p.depois || undefined}
                    data-curto={p.fim - p.inicio < 45 || undefined} style={vars({ "--_i": p.inicio, "--_f": p.fim, "--_c": p.coluna, "--_n": p.colunas, "--_l": linhasDoNome(p.fim - p.inicio, 52), "--_lt": linhasDoNome(p.fim - p.inicio, 72) })}>
                    <span className={styles.nome}>{e.title}</span><span className={styles.hora}>{v.horas(e)}</span>
                    {p.depois ? null : <span data-borda="" className={styles.borda} />}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Quantas barras cabem em cada dia do mês antes do "+2". */
const CABEM = 3;

export function Mes(v: Vista) {
  const { dias, formatos: f, textos: t, hoje, data } = v;
  const semanas = Array.from({ length: dias.length / 7 }, (_, i) => dias.slice(i * 7, i * 7 + 7));
  const { caixa, vaga } = useVagas(7, semanas.length, [data.getDay() - dias[0]!.getDay() + (data.getDay() < dias[0]!.getDay() ? 7 : 0), Math.floor(distancia(dias[0]!, data) / 7)]);
  return (
    <div ref={caixa} className={styles.rolagem} data-rolagem="" data-mes="" style={vars({ "--_dias": 7 })}>
      <div className={`${styles.topo} ${styles.dias}`} data-topo="">{semanas[0]!.map(d => <div key={+d} className={styles.dia}><span>{f.curto.format(d)}</span></div>)}</div>
      {semanas.map((semana, l) => {
        const escondidos = semana.map(() => 0);
        faixas(v.eventos, semana, v.mao).forEach(x => { if (x.linha >= CABEM) for (let i = x.de; i <= x.ate; i++) escondidos[i]!++; });
        return (
          <div key={+semana[0]!} className={`${styles.dias} ${styles.semana}`}>
            {semana.map((d, c) => (
              <div key={+d} data-dia={chave(d)} className={styles.casa} data-fora={d.getMonth() !== data.getMonth() || undefined} data-hoje={+d === +(hoje ?? 0) || undefined} style={{ gridColumn: c + 1 }}>
                {v.onSlotSelect ? <button {...vaga(c, l)} aria-label={f.dia.format(d)} onClick={() => v.onSlotSelect!({ start: d, end: d, allDay: true })} /> : null}
                <b>{d.getDate()}</b>
              </div>
            ))}
            <Barras v={v} dias={semana} linhaDe={2} ate={CABEM} />
            {escondidos.map((n, c) => n ? <button key={c} type="button" className={styles.mais} style={{ gridColumn: c + 1 }} aria-label={`${t.more(n)}, ${f.dia.format(semana[c]!)}`} onClick={() => v.verDia(semana[c]!)}>{t.more(n)}</button> : null)}
          </div>
        );
      })}
    </div>
  );
}

export function Lista(v: Vista) {
  const { formatos: f, textos: t, hoje } = v;
  const doMes = v.dias.map(d => ({ d, eventos: v.eventos.filter(e => dia(e.start) <= d && ultimoDia(e) >= d).sort((a, b) => Number(inteiro(b)) - Number(inteiro(a)) || +a.start - +b.start) })).filter(x => x.eventos.length);
  return (
    <div className={styles.rolagem} data-lista="" tabIndex={v.aoEscolher ? undefined : 0}>
      {doMes.length ? doMes.map(({ d, eventos }) => (
        <div key={+d} role="region" aria-label={f.dia.format(d)}>
          <div className={styles.data} data-hoje={+d === +(hoje ?? 0) || undefined}>{f.dia.format(d)}</div>
          <ItemGroup>
            {eventos.map(e => <Item key={e.id} title={e.title} description={inteiro(e) ? t.allDay : v.horas(e)} media={<span className={styles.ponto} data-tom={e.tone ?? "accent"} />} onSelect={v.aoEscolher && (() => v.aoEscolher!(e))} />)}
          </ItemGroup>
        </div>
      )) : <p className={styles.vazia}>{t.empty}</p>}
    </div>
  );
}
