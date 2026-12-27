"use client";

import { Check, ChevronDown, Clock } from "lucide-react";
import { useId, useRef, useState, type KeyboardEvent } from "react";
import { Ancorado, opcaoDeLista } from "../../pecas/Ancorado";
import { juntar } from "../../pecas/aparencia";
import campo from "../../pecas/campo.module.css";
import { traco } from "../../pecas/icone";
import { mover, usePorLetra } from "../../pecas/opcoes";
import seletor from "../../pecas/seletor.module.css";

export interface TimePickerProps {
  label: string;
  /** `14:30`, sempre em 24 horas. Vazio, mostra o texto de `placeholder`. */
  value?: string;
  /** Sem `value`: o horário do começo. */
  defaultValue?: string;
  /** Recebe `14:30`, sempre em 24 horas. */
  onChange?: (value: string) => void;
  description?: string;
  placeholder?: string;
  minuteStep?: 1 | 5 | 10 | 15 | 30;
  /** Só muda o que se lê. */
  format?: "12h" | "24h";
  disabled?: boolean;
  className?: string;
}

const minutosDe = (v: string | undefined) => { const m = /^(\d{1,2}):(\d{2})/.exec(v ?? ""); return m && +m[1]! < 24 && +m[2]! < 60 ? +m[1]! * 60 + +m[2]! : undefined; };
const dois = (n: number) => String(n).padStart(2, "0"), emTexto = (m: number) => `${dois(Math.floor(m / 60))}:${dois(m % 60)}`;

export function TimePicker(props: TimePickerProps) {
  const { label, value, defaultValue = "09:00", onChange, description, placeholder = "Selecione um horário", minuteStep = 15, format = "12h", disabled = false, className } = props;
  // `value={undefined}` é um campo controlado ainda vazio, e não um campo com o horário do começo.
  const id = useId(), lista = `${id}-listbox`, controlado = "value" in props, botao = useRef<HTMLButtonElement>(null), porLetra = usePorLetra(), [proprio, setProprio] = useState(defaultValue), agora = minutosDe(controlado ? value : proprio);
  const [aberto, setAberto] = useState(false), [ativa, setAtiva] = useState(0), ler = (m: number) => (format === "24h" ? emTexto(m) : `${Math.floor(m / 60) % 12 || 12}:${dois(m % 60)} ${m < 720 ? "AM" : "PM"}`);
  const opcoes = Array.from({ length: 1440 / minuteStep }, (_, i) => ({ m: i * minuteStep, label: ler(i * minuteStep) })), idDe = (i: number) => `${id}-option-${i}`;

  const abrir = () => { setAtiva(Math.min(opcoes.length - 1, Math.round((agora ?? 540) / minuteStep))); setAberto(true); };
  const escolher = (i: number) => { const m = opcoes[i]!.m; if (!controlado) setProprio(emTexto(m)); if (m !== agora) onChange?.(emTexto(m)); setAberto(false); };
  const teclar = (event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (!aberto) { if (event.key === "ArrowDown" || event.key === "ArrowUp") { event.preventDefault(); abrir(); } return; }
    if (event.key === "Enter" || event.key === " ") { event.preventDefault(); escolher(ativa); return; }
    if (event.key === "Tab") { setAberto(false); return; }
    // Uma hora por vez.
    const hora = { PageDown: 60, PageUp: -60 }[event.key], novo = hora ? Math.max(0, Math.min(opcoes.length - 1, ativa + hora / minuteStep)) : mover(event.key, ativa, opcoes) ?? porLetra(event.key, ativa, opcoes);
    if (novo !== undefined) { event.preventDefault(); setAtiva(novo); }
  };
  return (
    <div className={juntar(campo.field, className)}>
      <span id={`${id}-label`} className={campo.label}>{label}</span>
      {/* O Safari não dá foco ao botão clicado, e é o botão que recebe as setas. */}
      <button ref={botao} type="button" role="combobox" disabled={disabled} className={juntar(campo.input, seletor.gatilho)} aria-labelledby={`${id}-label ${id}-value`} aria-describedby={description ? `${id}-description` : undefined} aria-haspopup="listbox" aria-expanded={aberto} aria-controls={lista} aria-activedescendant={aberto ? idDe(ativa) : undefined} onClick={event => { event.currentTarget.focus(); if (aberto) setAberto(false); else abrir(); }} onKeyDown={teclar}>
        <Clock {...traco} size={16} className={seletor.icone} /><span id={`${id}-value`} className={juntar(seletor.texto, agora === undefined ? seletor.vazio : undefined)}>{agora === undefined ? placeholder : ler(agora)}</span><ChevronDown {...traco} size={16} className={seletor.seta} />
      </button>
      {description ? <span id={`${id}-description`} className={campo.help}>{description}</span> : null}
      <Ancorado aberto={aberto} aoFechar={() => setAberto(false)} ancora={botao} role="listbox" id={lista} aria-label={`Opções de ${label}`} ativa={idDe(ativa)} centro>
        {aberto ? opcoes.map((o, i) => <div key={o.m} id={idDe(i)} role="option" className={opcaoDeLista} aria-selected={o.m === agora} data-active={i === ativa} onPointerMove={() => { if (i !== ativa) setAtiva(i); }} onClick={() => escolher(i)}>{o.label}{o.m === agora ? <Check {...traco} size={16} className={seletor.visto} /> : null}</div>) : null}
      </Ancorado>
    </div>
  );
}
