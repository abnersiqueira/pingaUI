"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { useEsc } from "../../ganchos/useEsc";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";
import { useToday } from "../../lib/use-today";
import { traco } from "../../pecas/icone";
import { usePegar } from "../../pecas/usePegar";
import { Button } from "../button/Button";
import SegmentedControl from "../segmented-control/segmented-control";
import { chave, dia, diasDaVista, distancia, inteiro, MINUTOS, minutoDe, passo, somar, type CalendarEvent, type CalendarView } from "./agenda";
import { Horas, Lista, Mes, type Vista } from "./Vistas";
import leitor from "../../pecas/so-leitor.module.css";
import styles from "./event-calendar.module.css";

export type { CalendarEvent, CalendarView };
export interface CalendarEventChange { event: CalendarEvent; start: Date; end: Date }
export interface CalendarSlot { start: Date; end: Date; allDay: boolean }
export interface EventCalendarLabels {
  today: string;
  previous: string;
  next: string;
  views: Record<CalendarView, string>;
  viewSwitcher: string;
  allDay: string;
  more: (count: number) => string;
  empty: string;
  instructions: string;
  picked: (event: string) => string;
  /** `when` já vem escrito: "quinta-feira, 24 de dezembro, 14:00 às 15:00". */
  moved: (event: string, when: string) => string;
  dropped: (event: string, when: string) => string;
  canceled: (event: string) => string;
  failed: (event: string, when: string) => string;
}
const padrao: EventCalendarLabels = {
  today: "Hoje", previous: "Anterior", next: "Próximo", views: { month: "Mês", week: "Semana", day: "Dia", list: "Lista" }, viewSwitcher: "Vista",
  allDay: "Dia inteiro", more: n => `+${n}`, empty: "Nenhum evento neste mês.",
  instructions: "Espaço pega o evento. As setas mudam dia e hora, e com Shift mudam o fim. Espaço solta, e Esc devolve.",
  picked: e => `${e} na mão.`, moved: (_, quando) => quando, dropped: (e, quando) => `${e} em ${quando}.`,
  canceled: e => `${e} ficou no horário de antes.`, failed: (e, quando) => `Não foi possível mudar ${e}. Voltou para ${quando}.`,
};

export interface EventCalendarProps {
  /** Nome da agenda para o leitor de tela. */
  label: string;
  events: CalendarEvent[];
  view?: CalendarView;
  defaultView?: CalendarView;
  onViewChange?: (view: CalendarView) => void;
  /** Qualquer dia do período à vista. */
  date?: Date;
  /** Sem ela, hoje. */
  defaultDate?: Date;
  onDateChange?: (date: Date) => void;
  /** Atualize `events` aqui. Se devolver uma promessa, o evento espera no lugar novo, e volta se ela falhar. Sem ela, nada se move. */
  onEventChange?: (change: CalendarEventChange) => void | Promise<void>;
  onEventSelect?: (event: CalendarEvent) => void;
  /** Horário vazio, ou dia vazio no mês. */
  onSlotSelect?: (slot: CalendarSlot) => void;
  /** 0 é domingo. */
  weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  /** De quantos em quantos minutos um evento anda. */
  step?: number;
  height?: number | string;
  locale?: string;
  labels?: Partial<EventCalendarLabels>;
  className?: string;
}

interface Horario { start: Date; end: Date }
interface NaMao extends Horario { id: string; modo: "mover" | "fim"; teclado: boolean }
const ordem: CalendarView[] = ["month", "week", "day", "list"];
const igual = (a: Horario, b: Horario) => +a.start === +b.start && +a.end === +b.end;

export function EventCalendar({
  label, events, view, defaultView = "week", onViewChange, date, defaultDate, onDateChange, onEventChange, onEventSelect, onSlotSelect,
  weekStartsOn = 0, step = 15, height = 640, locale = "pt-BR", labels, className,
}: EventCalendarProps) {
  const t = { ...padrao, ...labels }, hoje = useToday(), instrucoes = useId();
  const [vistaInterna, setVista] = useState(defaultView), [dataInterna, setData] = useState(defaultDate);
  // No servidor não há "hoje": sem data, a grade só aparece no navegador.
  const vista = view ?? vistaInterna, data = date ?? dataInterna ?? hoje;
  const dias = useMemo(() => data ? diasDaVista(vista, data, weekStartsOn) : [], [vista, data && chave(data), weekStartsOn]);
  const [naMao, setNaMao] = useState<NaMao | null>(null);
  const [pendentes, setPendentes] = useState<ReadonlyMap<string, Horario>>(new Map());
  const [anuncio, setAnuncio] = useState("");
  const raiz = useRef<HTMLDivElement>(null), focar = useRef<string | null>(null);

  const formatos = useMemo(() => {
    const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, o);
    return { hora: f({ hour: "2-digit", minute: "2-digit" }), dia: f({ weekday: "long", day: "numeric", month: "long" }), curto: f({ weekday: "short" }), periodo: f({ day: "numeric", month: "short", year: "numeric" }), mes: f({ month: "long", year: "numeric" }) };
  }, [locale]);
  const horas = (h: Horario) => `${formatos.hora.format(h.start)} às ${formatos.hora.format(h.end)}`;
  const quando = (e: CalendarEvent) => {
    const varios = distancia(e.start, e.end) > 0;
    if (e.allDay) return `${varios ? formatos.dia.formatRange(e.start, e.end) : formatos.dia.format(e.start)}, ${t.allDay.toLowerCase()}`;
    return varios && inteiro(e) ? `${formatos.dia.format(e.start)}, ${formatos.hora.format(e.start)}, até ${formatos.dia.format(e.end)}, ${formatos.hora.format(e.end)}` : `${formatos.dia.format(e.start)}, ${horas(e)}`;
  };

  // O que o sistema ainda não respondeu fica por cima do que ele mandou, e o que está na mão, por cima de tudo.
  const salvos = events.map(e => { const p = pendentes.get(e.id); return p ? { ...e, ...p } : e; });
  const achar = (id: string) => salvos.find(e => e.id === id);
  const original = naMao ? achar(naMao.id) : undefined, mao = original ? naMao : null;
  const vistos = mao ? salvos.map(e => e.id === mao.id ? { ...e, start: mao.start, end: mao.end } : e) : salvos;
  const podeMover = (e: CalendarEvent) => Boolean(onEventChange) && !e.readOnly && !pendentes.has(e.id);

  const irPara = (nova: Date) => { setData(nova); onDateChange?.(nova); };
  const verComo = (nova: CalendarView) => { setVista(nova); onViewChange?.(nova); };
  const navegar = (nova: Date) => { if (mao) soltar(false); irPara(nova); };

  const levar = (novo: Horario, modo = mao?.modo) => {
    if (!mao || !original || igual(mao, novo)) return;
    setNaMao({ ...mao, ...novo, modo: modo! });
    setAnuncio(t.moved(original.title, quando({ ...original, ...novo })));
    // Pelo teclado, o evento pode sair do período à vista: a agenda vai junto.
    const alvo = modo === "fim" ? novo.end : novo.start;
    if (mao.teclado && (dia(alvo) < dias[0]! || dia(alvo) > dias.at(-1)!)) irPara(alvo);
  };
  const soltar = (salvar: boolean) => {
    setNaMao(null);
    if (!mao || !original) return;
    const { id, start, end } = mao, evento = events.find(e => e.id === id)!, antes = quando(original), nome = original.title;
    if (mao.teclado) focar.current = id;
    if (!salvar || igual(original, mao)) { setAnuncio(t.canceled(nome)); return; }
    const falhou = () => { if (raiz.current?.contains(document.activeElement)) focar.current = id; setAnuncio(t.failed(nome, antes)); };
    const tirar = () => setPendentes(p => { const novo = new Map(p); novo.delete(id); return novo; });
    setAnuncio(t.dropped(nome, quando({ ...original, start, end })));
    try {
      const resposta = onEventChange!({ event: evento, start, end });
      if (!(resposta instanceof Promise)) return;
      setPendentes(p => new Map(p).set(id, { start, end }));
      resposta.then(tirar, () => { falhou(); tirar(); });
    } catch { falhou(); }
  };

  /** O dia e o minuto sob o ponto: nas colunas de horas, ou nas casas de dia inteiro e do mês. */
  const onde = (x: number, y: number, emHoras: boolean) => {
    let perto = -1, menor = Infinity, minuto = 0;
    raiz.current!.querySelectorAll<HTMLElement>(emHoras ? "[data-horas]" : "[data-dia]").forEach((casa, i) => {
      const r = casa.getBoundingClientRect(), d = Math.max(r.left - x, x - r.right, 0) + (emHoras ? 0 : Math.max(r.top - y, y - r.bottom, 0));
      if (d < menor) { menor = d; perto = i; minuto = (y - r.top) / r.height * MINUTOS; }
    });
    return perto < 0 ? null : { indice: perto, minuto };
  };
  const rolar = (x: number, y: number) => {
    const area = raiz.current!.querySelector<HTMLElement>("[data-rolagem]");
    if (!area) return;
    const r = area.getBoundingClientRect(), velocidade = (d: number) => Math.max(0, 40 - d) / 4;
    // O cabeçalho dos dias cobre o topo.
    const topo = r.top + (area.querySelector<HTMLElement>("[data-topo]")?.offsetHeight ?? 0);
    area.scrollTop += velocidade(r.bottom - y) - velocidade(y - topo);
    area.scrollLeft += velocidade(r.right - x) - velocidade(x - r.left);
  };

  /** Onde o ponteiro apertou, em dia e minuto: a rolagem no meio do arraste não estraga a conta. */
  const pego = useRef<{ modo: NaMao["modo"]; de: ReturnType<typeof onde> }>({ modo: "mover", de: null });
  const acoes = useRef<Parameters<typeof usePegar>[0]["current"]>(null!);
  useIsoLayoutEffect(() => {
    acoes.current = {
      pegar: ({ id }) => {
        const e = achar(id);
        if (!e) return;
        setNaMao({ id, modo: pego.current.modo, teclado: false, start: e.start, end: e.end });
        setAnuncio(t.picked(e.title));
      },
      arrastar: (x, y) => {
        const { de, modo } = pego.current;
        if (!mao || mao.teclado || !original || !de) return;
        rolar(x, y);
        const emHoras = !inteiro(original) && vista !== "month", ate = onde(x, y, emHoras);
        if (!ate) return;
        const encaixar = (m: number) => Math.min(Math.max(Math.round(m / step) * step, 0), MINUTOS);
        if (modo === "fim") {
          const fim = emHoras ? somar(dias[ate.indice]!, 0, encaixar(ate.minuto)) : somar(dias[ate.indice]!, 0, minutoDe(original.end));
          const minimo = original.allDay ? original.start : somar(original.start, 0, step);
          levar({ start: original.start, end: fim < minimo ? minimo : fim });
          return;
        }
        const antes = minutoDe(original.start), minutos = emHoras ? Math.min(encaixar(antes + ate.minuto - de.minuto), MINUTOS - step) - antes : 0;
        // Sem sair do lugar, um evento às 9:10 não pula para 9:15.
        const parado = ate.indice === de.indice && Math.abs(ate.minuto - de.minuto) < step / 2;
        levar(parado ? original : { start: somar(original.start, ate.indice - de.indice, minutos), end: somar(original.end, ate.indice - de.indice, minutos) });
      },
      soltar,
    };
  });
  const aoApertar = usePegar(acoes);

  const teclar = (e: KeyboardEvent, evento: CalendarEvent) => {
    const comMao = mao?.teclado && mao.id === evento.id;
    if (e.key === " ") {
      e.preventDefault();
      if (comMao) soltar(true);
      else if (podeMover(evento)) { const a = achar(evento.id)!; setNaMao({ id: a.id, modo: "mover", teclado: true, start: a.start, end: a.end }); setAnuncio(t.picked(a.title)); }
      return;
    }
    if (!comMao || !original) return;
    if (e.key === "Enter") { e.preventDefault(); soltar(true); return; }
    const sentido = e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : 0;
    if (!sentido) return;
    e.preventDefault();
    const deLado = e.key === "ArrowLeft" || e.key === "ArrowRight", emDias = vista === "month" || inteiro(original);
    const quantos = deLado ? sentido : emDias ? (vista === "month" ? 7 * sentido : 0) : 0, minutos = deLado || emDias ? 0 : step * sentido;
    if (!e.shiftKey) { levar({ start: somar(mao.start, quantos, minutos), end: somar(mao.end, quantos, minutos) }, "mover"); return; }
    const fim = somar(mao.end, quantos, minutos), minimo = original.allDay ? mao.start : somar(mao.start, 0, step);
    if (fim >= minimo) levar({ start: mao.start, end: fim }, "fim");
  };

  // Mudar de dia recria o evento, e o foco se perderia.
  const botaoDe = (id: string) => [...raiz.current!.querySelectorAll<HTMLElement>("[data-evento]")].find(b => b.dataset.evento === id && b.tabIndex === 0);
  useIsoLayoutEffect(() => {
    const id = mao?.teclado ? mao.id : focar.current;
    if (!id) return;
    focar.current = null;
    const botao = botaoDe(id);
    if (botao && botao !== document.activeElement) botao.focus({ preventScroll: true });
    if (mao) botao?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
  });
  // Levar o foco embora, ou apertar em outro lugar, devolve.
  const comTeclado = Boolean(mao?.teclado);
  useEsc(comTeclado, () => soltar(false));
  const largar = useRef<(alvo: EventTarget | null) => void>(() => {});
  useIsoLayoutEffect(() => { largar.current = alvo => { if (mao && !(alvo instanceof Element && alvo.closest("[data-evento]")?.getAttribute("data-evento") === mao.id)) { soltar(false); focar.current = null; } }; });
  useEffect(() => {
    if (!comTeclado) return;
    const ouvir = (e: Event) => largar.current(e.target);
    addEventListener("pointerdown", ouvir, true);
    document.addEventListener("focusin", ouvir);
    return () => { removeEventListener("pointerdown", ouvir, true); document.removeEventListener("focusin", ouvir); };
  }, [comTeclado]);

  const daVista: Vista = {
    dias, eventos: vistos, hoje, data: data!, formatos, textos: t, horas, quando, mao: mao?.id, onSlotSelect,
    verDia: d => { irPara(d); verComo("day"); },
    aoEscolher: onEventSelect,
    evento: e => ({
      "data-evento": e.id, "data-tom": e.tone ?? "accent", "data-pego": mao?.id === e.id || undefined, "data-fixo": !podeMover(e) || undefined,
      "aria-busy": pendentes.has(e.id) || undefined, "aria-label": `${e.title}, ${quando(e)}`, "aria-describedby": podeMover(e) ? instrucoes : undefined,
      onClick: () => { if (!mao) onEventSelect?.(events.find(x => x.id === e.id)!); },
      onKeyDown: (tecla: KeyboardEvent) => teclar(tecla, e),
      // No Firefox, o Espaço só aciona o botão ao soltar a tecla.
      onKeyUp: (tecla: KeyboardEvent) => { if (tecla.key === " ") tecla.preventDefault(); },
      onPointerDown: (p: PointerEvent<HTMLElement>) => {
        if (!podeMover(e) || mao) return;
        pego.current = { modo: (p.target as Element).closest("[data-borda]") ? "fim" : "mover", de: onde(p.clientX, p.clientY, !inteiro(e) && vista !== "month") };
        aoApertar(p, e.id);
      },
    }),
  };
  const titulo = !data ? "" : vista === "day" ? formatos.dia.format(data) : vista === "week" ? formatos.periodo.formatRange(dias[0]!, dias[6]!) : formatos.mes.format(data);
  return (
    <div ref={raiz} role="group" aria-label={label} className={[styles.agenda, className].filter(Boolean).join(" ")} style={{ height }} data-arrastando={mao && !mao.teclado ? mao.modo : undefined}>
      <div className={styles.barra}>
        <div className={styles.navegar}>
          <Button size="sm" variant="secondary" disabled={!hoje} onClick={() => navegar(hoje!)}>{t.today}</Button>
          <Button size="sm" variant="ghost" iconOnly aria-label={t.previous} title={t.previous} disabled={!data} onClick={() => navegar(passo(vista, data!, -1))}><ChevronLeft {...traco} size={18} /></Button>
          <Button size="sm" variant="ghost" iconOnly aria-label={t.next} title={t.next} disabled={!data} onClick={() => navegar(passo(vista, data!, 1))}><ChevronRight {...traco} size={18} /></Button>
        </div>
        <div className={styles.titulo} aria-live="polite">{titulo}</div>
        <SegmentedControl label={t.viewSwitcher} value={vista} onValueChange={v => { if (mao) soltar(false); verComo(v as CalendarView); }} options={ordem.map(v => ({ value: v, label: t.views[v] }))} />
      </div>
      {!data ? null : vista === "month" ? <Mes {...daVista} /> : vista === "list" ? <Lista {...daVista} /> : <Horas {...daVista} />}
      <span id={instrucoes} hidden>{t.instructions}</span>
      <span role="status" className={leitor.srOnly}>{anuncio}</span>
    </div>
  );
}
