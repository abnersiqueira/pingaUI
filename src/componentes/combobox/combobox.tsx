"use client";

import { Check, ChevronDown, Search, X } from "lucide-react";
import { forwardRef, useId, useMemo, useRef, useState, type InputHTMLAttributes, type KeyboardEvent, type ReactNode } from "react";
import { useValor } from "../../ganchos/useValor";
import { Ancorado, opcaoDeLista } from "../../pecas/Ancorado";
import { juntar } from "../../pecas/aparencia";
import { semAcento } from "../../pecas/busca";
import campo from "../../pecas/campo.module.css";
import fechar from "../../pecas/fechar.module.css";
import { traco } from "../../pecas/icone";
import { mover } from "../../pecas/opcoes";
import seletor from "../../pecas/seletor.module.css";
import toque from "../../pecas/toque.module.css";
import styles from "./combobox.module.css";

export interface ComboboxOption {
  value: string;
  label: string;
  disabled?: boolean;
  /** Outras palavras que acham a opção. */
  keywords?: string[];
  icon?: ReactNode;
}
export interface ComboboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "defaultValue" | "onChange" | "placeholder"> {
  label: string;
  options: ComboboxOption[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  description?: string;
  placeholder?: string;
  emptyMessage?: string;
  className?: string;
}

export const Combobox = forwardRef<HTMLInputElement, ComboboxProps>(function Combobox({ label, options, value, defaultValue = "", onValueChange, description, placeholder = "Buscar ou selecionar…", emptyMessage = "Nada encontrado", className, id, name, form, disabled, onFocus, onKeyDown, onClick, ...props }, ref) {
  const auto = useId(), meu = id ?? auto, lista = `${meu}-listbox`, ajuda = `${meu}-description`;
  const caixa = useRef<HTMLDivElement>(null), digita = useRef<HTMLInputElement | null>(null);
  const [atual, mudar] = useValor(value, defaultValue, onValueChange), escolhida = options.find(o => o.value === atual);
  // `texto`: a busca. Nula, o campo mostra a opção escolhida.
  const [aberto, setAberto] = useState(false), [texto, setTexto] = useState<string | null>(null), [ativa, setAtiva] = useState<string | null>(null);
  const achadas = useMemo(() => {
    const quer = semAcento((texto ?? "").trim());
    return quer ? options.filter(o => [o.label, ...(o.keywords ?? [])].some(t => semAcento(t).includes(quer))) : options;
  }, [options, texto]);
  const i = aberto ? achadas.findIndex(o => o.value === ativa) : -1, idDe = (o: ComboboxOption) => `${meu}-option-${options.indexOf(o)}`;

  const abrir = () => { if (!disabled && !props.readOnly && !aberto) { setAberto(true); setTexto(t => t ?? ""); setAtiva(null); } };
  const recolher = () => { setAberto(false); setTexto(null); setAtiva(null); };
  const escolher = (o: ComboboxOption) => { if (o.disabled) return; if (o.value !== atual) mudar(o.value); recolher(); };
  const teclar = (event: KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || event.nativeEvent.isComposing) return;
    const { key } = event;
    if (key === "ArrowDown" || key === "ArrowUp") {
      event.preventDefault();
      if (event.altKey && aberto) { recolher(); return; }
      abrir();
      // A primeira seta para na escolhida, se ela está à vista.
      const comeco = i < 0 ? achadas.findIndex(o => o.value === atual && !o.disabled) : -1, novo = comeco >= 0 ? comeco : mover(key, i, achadas, true)!;
      setAtiva(achadas[novo]?.value ?? null);
    } else if (key === "Enter" && aberto && i >= 0) { event.preventDefault(); escolher(achadas[i]!); }
    // Um texto pela metade não é uma escolha: o Enter dele não pode enviar o formulário.
    else if (key === "Enter" && texto) event.preventDefault();
    else if (key === "Tab" && aberto) recolher();
  };
  return (
    <div className={juntar(campo.field, className)}>
      <label className={campo.label} htmlFor={meu}>{label}</label>
      <div ref={caixa} className={juntar(campo.grupo, styles.caixa, aberto && seletor.aberto)} data-disabled={disabled || undefined} onMouseDown={event => { if (event.target !== digita.current && !(event.target as Element).closest("button")) { event.preventDefault(); digita.current?.focus(); abrir(); } }}>
        <Search {...traco} size={16} className={styles.lupa} />
        <input
          aria-describedby={description ? ajuda : undefined} autoComplete="off" spellCheck={false} {...props} id={meu} disabled={disabled} className={juntar(campo.input, styles.digita)}
          ref={no => { digita.current = no; if (typeof ref === "function") ref(no); else if (ref) ref.current = no; }}
          type="text" role="combobox" aria-expanded={aberto} aria-autocomplete="list" aria-controls={aberto ? lista : undefined} aria-activedescendant={i >= 0 ? idDe(achadas[i]!) : undefined}
          placeholder={escolhida?.label ?? placeholder} value={texto ?? escolhida?.label ?? ""} onChange={event => { abrir(); setTexto(event.target.value); setAtiva(null); }}
          onFocus={event => { onFocus?.(event); abrir(); }} onClick={event => { onClick?.(event); abrir(); }} onKeyDown={teclar}
        />
        {escolhida && !disabled && !props.readOnly ? (
          <button type="button" className={juntar(fechar.fechar, toque.toque, seletor.limpar)} aria-label="Limpar seleção" onMouseDown={event => event.preventDefault()} onClick={() => { mudar(""); recolher(); digita.current?.focus(); }}><X {...traco} size={14} /></button>
        ) : null}
        <ChevronDown {...traco} size={16} className={juntar(seletor.seta, styles.seta)} />
      </div>
      {description ? <span id={ajuda} className={campo.help}>{description}</span> : null}
      {name ? <input type="hidden" name={name} form={form} value={atual} disabled={disabled} /> : null}
      <Ancorado aberto={aberto} aoFechar={recolher} ancora={caixa} volta={digita} role="listbox" id={lista} aria-label={`Opções de ${label}`} ativa={i >= 0 ? idDe(achadas[i]!) : undefined}>
        {achadas.map(o => (
          <div
            key={o.value} id={idDe(o)} role="option" className={juntar(opcaoDeLista, styles.opcao)} aria-selected={o.value === atual} aria-disabled={o.disabled || undefined} data-active={o.value === ativa || undefined}
            onPointerMove={event => { if (event.pointerType === "mouse" && !o.disabled && o.value !== ativa) setAtiva(o.value); }} onClick={() => escolher(o)}
          >
            <span className={styles.nome}>{o.icon ? <span className={seletor.icone} aria-hidden="true">{o.icon}</span> : null}{o.label}</span>
            {o.value === atual ? <Check {...traco} size={16} className={seletor.visto} /> : null}
          </div>
        ))}
        {achadas.length ? null : <div className={seletor.nada} role="status">{emptyMessage}</div>}
      </Ancorado>
    </div>
  );
});
