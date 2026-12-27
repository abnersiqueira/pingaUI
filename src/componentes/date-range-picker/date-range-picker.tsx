"use client";

import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { useId, useRef, useState } from "react";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";
import { useValor } from "../../ganchos/useValor";
import { useToday } from "../../lib/use-today";
import { Ancorado } from "../../pecas/Ancorado";
import { juntar } from "../../pecas/aparencia";
import { formatar, inicioDoDia, inicioDoMes, mesmoDia, mesmoMes, nomeDoMes, somarDias } from "../../pecas/calendario";
import campo from "../../pecas/campo.module.css";
import { traco } from "../../pecas/icone";
import { focarDia, Mes } from "../../pecas/Mes";
import seletor from "../../pecas/seletor.module.css";
import { andar } from "../../pecas/setas";
import { Button } from "../button/Button";
import styles from "./date-range-picker.module.css";
import { defaultDateRangePresets, type DateRange, type DateRangePreset } from "./periodos";

export { useToday } from "../../lib/use-today";
export { defaultDateRangePresets, type DateRange, type DateRangePreset } from "./periodos";

export interface DateRangePickerProps {
  value?: DateRange | null;
  defaultValue?: DateRange | null;
  /** Só depois de "Aplicar". */
  onChange?: (range: DateRange) => void;
  label?: string;
  placeholder?: string;
  /** Os períodos prontos. Uma lista vazia os tira. */
  presets?: DateRangePreset[];
  minDate?: Date;
  maxDate?: Date;
  /** 0 é domingo; 1, segunda. */
  weekStartsOn?: 0 | 1;
  locale?: string;
  /** `auto`: dois meses quando cabem. */
  months?: "auto" | 1 | 2;
  /** O painel não passa das bordas deste elemento. */
  boundary?: () => HTMLElement | null;
  className?: string;
}

const curta = { day: "numeric", month: "short", year: "numeric" } as const, DOIS = 700;
const escrever = ({ start, end }: DateRange, locale: string) => formatar(locale, curta).formatRange(start, end), dias = ({ start, end }: DateRange) => Math.round((+inicioDoDia(end) - +inicioDoDia(start)) / 86_400_000) + 1;
const iguais = (a?: DateRange | null, b?: DateRange | null) => !!a && !!b && mesmoDia(a.start, b.start) && mesmoDia(a.end, b.end);

export function DateRangePicker({ value, defaultValue = null, onChange, label = "Período", placeholder = "Selecione as datas", presets = defaultDateRangePresets, minDate, maxDate, weekStartsOn = 0, locale = "pt-BR", months = "auto", boundary, className }: DateRangePickerProps) {
  const id = useId(), painel = `${id}-panel`, botao = useRef<HTMLButtonElement>(null), corpo = useRef<HTMLDivElement>(null), prontos = useRef<HTMLDivElement>(null), pede = useRef<Date>(undefined), hoje = useToday();
  const [atual, mudar] = useValor<DateRange | null>(value, defaultValue, onChange as ((r: DateRange | null) => void) | undefined);
  const [aberto, setAberto] = useState(false), [rascunho, setRascunho] = useState<DateRange | null>(null), [inicio, setInicio] = useState<Date>(), [previa, setPrevia] = useState<Date>(), [primeiro, setPrimeiro] = useState<Date>(), [parada, setParada] = useState<Date>(), [rumo, setRumo] = useState(0), [area, setArea] = useState({ dois: false, left: 8, right: 8 });
  const min = minDate && inicioDoDia(minDate), max = maxDate && inicioDoDia(maxDate), desligado = (d: Date) => (min !== undefined && d < min) || (max !== undefined && d > max), quantos = months === "auto" ? (area.dois ? 2 : 1) : months;
  // Com só o começo escolhido, o dia sob o foco ou o mouse já conta como fim: é o que o resumo mostra e o que "Aplicar" grava.
  const fim = previa ?? inicio, escolha: DateRange | null = inicio && fim ? (fim < inicio ? { start: fim, end: inicio } : { start: inicio, end: fim }) : rascunho;
  const cortar = (p: DateRangePreset): DateRange | null => { if (!hoje) return null; const r = p.range(hoje), start = min && r.start < min ? min : r.start, end = max && r.end > max ? max : r.end; return start > end ? null : { start: inicioDoDia(start), end: inicioDoDia(end) }; };

  /** Os meses à vista terminam no do fim do período; `dia` fica com o foco. */
  const mostrar = (r: DateRange | null, n: number) => {
    const alvo = r?.end ?? (hoje && (min && hoje < min ? min : max && hoje > max ? max : hoje)) ?? new Date(), mes = inicioDoMes(alvo, 1 - n), de = r ? r.start : alvo;
    let dia = de < mes ? mes : de;
    while (desligado(dia) && dia < inicioDoMes(mes, n)) dia = somarDias(dia, 1);
    setPrimeiro(mes); setParada(dia);
    return dia;
  };
  const abrir = () => {
    const caixa = boundary?.()?.getBoundingClientRect(), left = Math.max(8, caixa ? caixa.left : 0), right = Math.max(8, caixa ? innerWidth - caixa.right : 0), dois = innerWidth - left - right >= DOIS;
    setArea({ dois, left, right }); setRascunho(atual); setInicio(undefined); setPrevia(undefined); setRumo(0);
    mostrar(atual, months === "auto" ? (dois ? 2 : 1) : months);
    setAberto(true);
  };
  const irPara = (dia: Date) => { const mes = primeiro!, depois = inicioDoMes(mes, quantos); if (dia < mes) { setRumo(-1); setPrimeiro(inicioDoMes(dia)); } else if (dia >= depois) { setRumo(1); setPrimeiro(inicioDoMes(dia, 1 - quantos)); } };
  const focar = (dia: Date) => { setParada(dia); irPara(dia); pede.current = dia; if (inicio) setPrevia(dia); };
  const escolher = (dia: Date) => {
    setParada(dia);
    if (!inicio) { setInicio(dia); setPrevia(undefined); setRascunho(null); return; }
    setRascunho(dia < inicio ? { start: dia, end: inicio } : { start: inicio, end: dia });
    setInicio(undefined); setPrevia(undefined);
  };
  const aplicar = () => { if (!escolha) return; if (!iguais(escolha, atual)) mudar(escolha); setAberto(false); };
  useIsoLayoutEffect(() => { if (pede.current) focarDia(corpo.current, pede.current); pede.current = undefined; });

  const meses = primeiro ? Array.from({ length: quantos }, (_, i) => inicioDoMes(primeiro, i)) : [], fimAntes = !!min && !!primeiro && somarDias(primeiro, -1) < min, fimDepois = !!max && !!primeiro && inicioDoMes(primeiro, quantos) > max;
  const virar = (n: 1 | -1) => { if (n < 0 ? fimAntes : fimDepois) return; setRumo(n); const novo = inicioDoMes(primeiro!, n); setPrimeiro(novo); let dia = novo; while (desligado(dia) && dia < inicioDoMes(novo, quantos)) dia = somarDias(dia, 1); if (!parada || parada < novo || parada >= inicioDoMes(novo, quantos)) setParada(dia); };
  const marcas = (d: Date) => { const na = escolha && !mesmoDia(escolha.start, escolha.end) && d >= inicioDoDia(escolha.start) && d <= inicioDoDia(escolha.end); return { "data-faixa": na ? ("" as const) : undefined, "data-comeca": na && mesmoDia(d, escolha.start) ? ("" as const) : undefined, "data-acaba": na && mesmoDia(d, escolha.end) ? ("" as const) : undefined }; };
  const resumo = inicio && !previa ? `Início em ${formatar(locale, curta).format(inicio)}. Escolha a data final.` : escolha ? <><b>{escrever(escolha, locale)}</b> {dias(escolha) === 1 ? "1 dia" : `${dias(escolha)} dias`}</> : "Sem datas";
  return (
    <>
      <button ref={botao} type="button" className={juntar(campo.input, seletor.gatilho, styles.gatilho, className)} aria-haspopup="dialog" aria-expanded={aberto} aria-controls={aberto ? painel : undefined} aria-label={`${label}: ${atual ? escrever(atual, locale) : placeholder}`} onClick={() => { if (aberto) setAberto(false); else abrir(); }}>
        <CalendarDays {...traco} size={16} className={seletor.icone} /><span className={juntar(seletor.texto, atual ? undefined : seletor.vazio)}>{atual ? escrever(atual, locale) : placeholder}</span><ChevronDown {...traco} size={16} className={seletor.seta} />
      </button>
      <Ancorado aberto={aberto} aoFechar={() => setAberto(false)} ancora={botao} cresce margem={{ left: area.left, right: area.right }} role="dialog" id={painel} aria-label={label} tabIndex={-1} className={styles.painel} data-meses={quantos} aoFocar={no => (no.querySelector<HTMLElement>("[data-date][tabindex='0']") ?? no).focus({ preventScroll: true })}>
        <div className={styles.lados}>
          {presets.length ? (
            <div ref={prontos} role="group" aria-label="Períodos prontos" className={styles.prontos} onKeyDown={event => { if (/^(Arrow|Home$|End$)/.test(event.key)) andar(event, prontos.current!.querySelectorAll("button")); }}>
              {presets.map(p => { const r = cortar(p); return <button key={p.label} type="button" disabled={!r} aria-pressed={!inicio && iguais(r, rascunho)} onClick={() => { setInicio(undefined); setPrevia(undefined); setRascunho(r); setRumo(0); mostrar(r, quantos); }}>{p.label}</button>; })}
            </div>
          ) : null}
          <div ref={corpo} className={styles.meses}>
            <Button variant="ghost" size="sm" iconOnly className={styles.volta} aria-label="Mês anterior" aria-disabled={fimAntes || undefined} onClick={() => virar(-1)}><ChevronLeft {...traco} size={16} /></Button>
            <Button variant="ghost" size="sm" iconOnly className={styles.segue} aria-label="Próximo mês" aria-disabled={fimDepois || undefined} onClick={() => virar(1)}><ChevronRight {...traco} size={16} /></Button>
            {meses.map(mes => <div key={+mes} className={styles.mes}><p aria-hidden="true">{nomeDoMes(mes, locale)}</p><Mes mes={mes} hoje={hoje} locale={locale} inicioDaSemana={weekStartsOn} rumo={rumo} parada={parada && mesmoMes(parada, mes) ? parada : undefined} desligado={desligado} escolhido={d => mesmoDia(d, escolha?.start) || mesmoDia(d, escolha?.end)} marcas={marcas} aoEscolher={escolher} aoAndar={focar} aoApontar={d => { if (inicio) setPrevia(d ?? undefined); }} /></div>)}
          </div>
        </div>
        <div className={styles.pe}><span role="status">{resumo}</span><Button size="sm" variant="ghost" onClick={() => setAberto(false)}>Cancelar</Button><Button size="sm" disabled={!escolha} onClick={aplicar}>Aplicar</Button></div>
      </Ancorado>
    </>
  );
}

export default DateRangePicker;
