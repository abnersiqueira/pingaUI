"use client";

import { Check, ChevronDown, X } from "lucide-react";
import { useId, useRef, useState, type KeyboardEvent } from "react";
import { useValor } from "../../ganchos/useValor";
import { Ancorado, opcaoDeLista } from "../../pecas/Ancorado";
import { juntar } from "../../pecas/aparencia";
import campo from "../../pecas/campo.module.css";
import fechar from "../../pecas/fechar.module.css";
import { traco } from "../../pecas/icone";
import { mover, usePorLetra } from "../../pecas/opcoes";
import seletor from "../../pecas/seletor.module.css";
import leitor from "../../pecas/so-leitor.module.css";
import toque from "../../pecas/toque.module.css";
import styles from "./multi-select.module.css";

export interface MultiSelectOption { value: string; label: string; disabled?: boolean }
export interface MultiSelectProps {
  label: string;
  options: MultiSelectOption[];
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  placeholder?: string;
  description?: string;
  /** Quantos nomes aparecem antes de "+N". */
  maxVisible?: number;
  disabled?: boolean;
  className?: string;
}

const nenhum: string[] = [];

export function MultiSelect({ label, options, value, defaultValue = nenhum, onValueChange, placeholder = "Selecione opções", description, maxVisible = 2, disabled = false, className }: MultiSelectProps) {
  const id = useId(), lista = `${id}-listbox`, botao = useRef<HTMLButtonElement>(null), porLetra = usePorLetra();
  const [marcados, mudar] = useValor(value, defaultValue, onValueChange), [aberto, setAberto] = useState(false), [ativa, setAtiva] = useState(-1);
  const nomes = options.filter(o => marcados.includes(o.value)), idDe = (i: number) => `${id}-option-${i}`;
  const abrir = (abre: boolean) => { setAberto(abre); setAtiva(abre ? Math.max(options.findIndex(o => marcados.includes(o.value) && !o.disabled), mover("Home", -1, options)!) : -1); };
  const alternar = (o?: MultiSelectOption) => { if (o && !o.disabled) mudar(marcados.includes(o.value) ? marcados.filter(v => v !== o.value) : [...marcados, o.value]); };
  const teclar = (event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey) return;
    if (!aberto) { if (event.key === "ArrowDown" || event.key === "ArrowUp") { event.preventDefault(); abrir(true); } return; }
    if (event.key === "Tab") { abrir(false); return; }
    if (event.key === "Enter" || event.key === " ") { event.preventDefault(); alternar(options[ativa]); return; }
    const novo = mover(event.key, ativa, options) ?? porLetra(event.key, ativa, options);
    if (novo !== undefined) { event.preventDefault(); setAtiva(novo); }
  };
  return (
    <div className={juntar(campo.field, className)}>
      <span id={`${id}-label`} className={campo.label}>{label}</span>
      <div className={styles.linha} data-limpa={nomes.length ? "" : undefined}>
        {/* O Safari não dá foco ao botão clicado, e é o botão que recebe as setas. */}
        <button
          ref={botao} type="button" role="combobox" className={juntar(campo.input, seletor.gatilho, styles.gatilho)} disabled={disabled} aria-labelledby={`${id}-label ${id}-value`} aria-describedby={description ? `${id}-description` : undefined}
          aria-haspopup="listbox" aria-expanded={aberto} aria-controls={lista} aria-activedescendant={aberto && ativa >= 0 ? idDe(ativa) : undefined} onClick={event => { event.currentTarget.focus(); abrir(!aberto); }} onKeyDown={teclar}
        >
          <span id={`${id}-value`} className={leitor.srOnly}>{nomes.map(o => o.label).join(", ") || placeholder}</span>
          {nomes.length ? (
            <span className={styles.fichas} aria-hidden="true">
              {nomes.slice(0, maxVisible).map(o => <span key={o.value} className={styles.ficha}>{o.label}</span>)}
              {nomes.length > maxVisible ? <span className={juntar(styles.ficha, styles.mais)}>+{nomes.length - maxVisible}</span> : null}
            </span>
          ) : <span className={juntar(seletor.texto, seletor.vazio)} aria-hidden="true">{placeholder}</span>}
          <ChevronDown {...traco} size={16} className={seletor.seta} />
        </button>
        {nomes.length && !disabled ? <button type="button" className={juntar(fechar.fechar, toque.toque, seletor.limpar, styles.limpar)} aria-label="Limpar seleção" onMouseDown={event => event.preventDefault()} onClick={() => { mudar([]); botao.current?.focus(); }}><X {...traco} size={14} /></button> : null}
      </div>
      {description ? <span id={`${id}-description`} className={campo.help}>{description}</span> : null}
      <Ancorado aberto={aberto} aoFechar={() => abrir(false)} ancora={botao} role="listbox" id={lista} aria-label={label} aria-multiselectable ativa={ativa >= 0 ? idDe(ativa) : undefined}>
        {options.map((o, i) => {
          const marcada = marcados.includes(o.value);
          return (
            <div
              key={o.value} id={idDe(i)} role="option" className={opcaoDeLista} aria-selected={marcada} aria-disabled={o.disabled || undefined} data-active={i === ativa || undefined}
              onPointerMove={event => { if (event.pointerType === "mouse" && !o.disabled && i !== ativa) setAtiva(i); }} onClick={() => alternar(o)}
            >
              <span className={seletor.nome}>{o.label}</span>{marcada ? <Check {...traco} size={16} className={seletor.visto} /> : null}
            </div>
          );
        })}
      </Ancorado>
    </div>
  );
}
