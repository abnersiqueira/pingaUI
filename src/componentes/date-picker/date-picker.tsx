"use client";

import { CalendarDays, ChevronDown } from "lucide-react";
import { useId, useRef, useState, type ButtonHTMLAttributes } from "react";
import { Ancorado } from "../../pecas/Ancorado";
import { juntar } from "../../pecas/aparencia";
import { formatar } from "../../pecas/calendario";
import campo from "../../pecas/campo.module.css";
import { traco } from "../../pecas/icone";
import seletor from "../../pecas/seletor.module.css";
import { Button } from "../button/Button";
import { Calendar, type CalendarDateMatcher } from "../calendar/calendar";
import styles from "./date-picker.module.css";

export interface DatePickerProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "value" | "onChange"> {
  label: string;
  value?: Date;
  /** `undefined` quando alguém limpa o campo. */
  onChange?: (date: Date | undefined) => void;
  description?: string;
  placeholder?: string;
  minDate?: Date;
  maxDate?: Date;
  /** `true` para os dias que não se pode escolher. */
  disabledDates?: CalendarDateMatcher;
  locale?: string;
  /** Como a data aparece no campo. */
  format?: Intl.DateTimeFormatOptions;
  /** O botão que escolhe hoje. */
  showToday?: boolean;
}

export function DatePicker({ label, value, onChange, description, placeholder = "Selecione uma data", minDate, maxDate, disabledDates, locale = "pt-BR", format = { month: "short", day: "numeric", year: "numeric" }, showToday, id, className, disabled, onClick, ...props }: DatePickerProps) {
  const auto = useId(), meu = id ?? auto, painel = `${meu}-panel`, ajuda = `${meu}-description`, botao = useRef<HTMLButtonElement>(null), [aberto, setAberto] = useState(false);
  const escolher = (dia: Date | undefined) => { onChange?.(dia); setAberto(false); };
  return (
    <div className={juntar(campo.field, className)}>
      <label htmlFor={meu} className={campo.label}>{label}</label>
      <button {...props} ref={botao} type="button" id={meu} disabled={disabled} className={juntar(campo.input, seletor.gatilho)} aria-haspopup="dialog" aria-expanded={aberto} aria-controls={aberto ? painel : undefined} aria-describedby={description ? ajuda : undefined} onClick={event => { onClick?.(event); if (!event.defaultPrevented) setAberto(!aberto); }}>
        <CalendarDays {...traco} size={16} className={seletor.icone} /><span className={juntar(seletor.texto, value ? undefined : seletor.vazio)}>{value ? formatar(locale, format).format(value) : placeholder}</span><ChevronDown {...traco} size={16} className={seletor.seta} />
      </button>
      {description ? <span id={ajuda} className={campo.help}>{description}</span> : null}
      <Ancorado aberto={aberto} aoFechar={() => setAberto(false)} ancora={botao} role="dialog" id={painel} aria-label={`Calendário: ${label}`} tabIndex={-1} aoFocar={no => (no.querySelector<HTMLElement>("[data-date][tabindex='0']") ?? no).focus({ preventScroll: true })} className={styles.painel}>
        <Calendar value={value} onChange={escolher} minDate={minDate} maxDate={maxDate} disabledDates={disabledDates} locale={locale} showToday={showToday} />
        {value ? <div className={styles.pe}><Button size="sm" variant="ghost" onClick={() => escolher(undefined)}>Limpar</Button><span>Selecionado: {formatar(locale, format).format(value)}</span></div> : null}
      </Ancorado>
    </div>
  );
}
