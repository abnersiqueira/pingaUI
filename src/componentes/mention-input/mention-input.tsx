"use client";

import { Hash } from "lucide-react";
import { forwardRef, useId, useImperativeHandle, useMemo, useRef, useState, type ChangeEvent, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { useEvento } from "../../ganchos/useEvento";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";
import { useValor } from "../../ganchos/useValor";
import { Ancorado, opcaoDeLista } from "../../pecas/Ancorado";
import { juntar } from "../../pecas/aparencia";
import { semAcento } from "../../pecas/busca";
import { traco } from "../../pecas/icone";
import { mover } from "../../pecas/opcoes";
import { Realce } from "../../pecas/Realce";
import leitor from "../../pecas/so-leitor.module.css";
import { Avatar } from "../avatar/avatar";
import { acharGatilho, acompanhar, inteira, type Gatilho } from "../message-input/rascunho";
import styles from "./mention-input.module.css";

export type MentionKind = "person" | "channel";
export interface MentionPerson {
  id: string;
  name: string;
  role?: string;
  avatar?: string;
}
export interface MentionChannel {
  id: string;
  name: string;
  description?: string;
  members?: number;
}
export interface Mention {
  kind: MentionKind;
  id: string;
  label: string;
  /** Posições em `text`. O trecho inclui o @ ou o #. */
  start: number;
  end: number;
}
export interface MentionValue {
  text: string;
  mentions: Mention[];
}
export interface MentionInputHandle {
  focus: () => void;
  /** Escreve onde o cursor está. */
  insert: (text: string) => void;
  openSuggestions: (kind: MentionKind) => void;
  clear: () => void;
  textarea: HTMLTextAreaElement | null;
}
export interface MentionInputProps {
  value?: MentionValue;
  defaultValue?: MentionValue;
  onChange?: (value: MentionValue) => void;
  people?: MentionPerson[];
  channels?: MentionChannel[];
  onMentionAdd?: (mention: Mention) => void;
  onSubmit?: (value: MentionValue) => void;
  /** Enter envia, e Shift Enter quebra a linha. Sem isto, ⌘ ou Ctrl com Enter envia. */
  submitOnEnter?: boolean;
  placeholder?: string;
  minRows?: number;
  maxRows?: number;
  placement?: "auto" | "top" | "bottom";
  maxSuggestions?: number;
  disabled?: boolean;
  name?: string;
  id?: string;
  "aria-label"?: string;
  "aria-describedby"?: string;
  className?: string;
}

const sinais = { person: "@", channel: "#" } as const, vazio: MentionValue = { text: "", mentions: [] };
export const mentionText = (kind: MentionKind, label: string) => sinais[kind] + label;

/** Troca cada menção pelo que o sistema espera. O padrão é `<@id>` para pessoa e `<#id>` para canal. */
export function serializeMentions(value: MentionValue, format: (mention: Mention) => string = m => `<${sinais[m.kind]}${m.id}>`): string {
  let saida = "", ate = 0;
  for (const m of [...value.mentions].sort((a, b) => a.start - b.start)) { saida += value.text.slice(ate, m.start) + format(m); ate = m.end; }
  return saida + value.text.slice(ate);
}

interface Sugestao { id: string; label: string; detalhe?: string; foto?: string; membros?: number }

export const MentionInput = forwardRef<MentionInputHandle, MentionInputProps>(function MentionInput({ value, defaultValue = vazio, onChange, people, channels, onMentionAdd, onSubmit, submitOnEnter = false, placeholder, minRows = 1, maxRows = 8, placement = "auto", maxSuggestions = 6, disabled, name, id, className, ...props }, ref) {
  const auto = useId(), lista = `${id ?? auto}-list`, caixa = useRef<HTMLDivElement>(null), area = useRef<HTMLTextAreaElement>(null), espelho = useRef<HTMLDivElement>(null), ancora = useRef<HTMLSpanElement>(null);
  const [valor, mudar] = useValor(value, defaultValue, onChange), nova = useRef<Mention | null>(null), largadas = useRef<Mention[]>([]);
  const [alvo, setAlvo] = useState<Gatilho | null>(null), [ativa, setAtiva] = useState(0), fechado = useRef(-1);

  const tipo: MentionKind = alvo?.char === "#" ? "channel" : "person";
  const achadas = useMemo((): Sugestao[] => {
    if (!alvo) return [];
    const quer = semAcento(alvo.query.trim()), bate = (t: string) => { const liso = semAcento(t); return liso.startsWith(quer) || liso.split(/[\s\-_.]+/).some(p => p.startsWith(quer)); };
    const todas: Sugestao[] = tipo === "channel" ? (channels ?? []).map(c => ({ id: c.id, label: c.name, detalhe: c.description, membros: c.members })) : (people ?? []).map(p => ({ id: p.id, label: p.name, detalhe: p.role, foto: p.avatar }));
    return todas.filter(s => bate(s.label)).slice(0, maxSuggestions);
  }, [alvo, tipo, people, channels, maxSuggestions]);
  const aberta = achadas.length > 0, i = Math.min(ativa, achadas.length - 1);

  /** Vê se o cursor está depois de um @ ou #. */
  const olhar = (texto = valor) => {
    const el = area.current!;
    let achado = el === document.activeElement && el.selectionStart === el.selectionEnd ? acharGatilho(texto.text, el.selectionStart, `${people?.length ? "@" : ""}${channels?.length ? "#" : ""}`, texto.mentions) : null;
    // Fechada com Esc, não volta para a mesma palavra.
    if (achado?.start === fechado.current) achado = null; else fechado.current = -1;
    if (achado?.start === alvo?.start && achado?.query === alvo?.query) return;
    setAlvo(achado);
    setAtiva(0);
  };
  const digitou = (event: ChangeEvent<HTMLTextAreaElement>) => {
    const { value: text, selectionEnd: cursor } = event.target, mentions = acompanhar(valor.mentions, valor.text, text, cursor), posta = nova.current;
    // Desfazer devolve o texto da menção, mas não de quem ela é: isso volta pelo lugar e pelo texto.
    for (const m of [posta, ...largadas.current]) if (m && inteira(text, m) && !mentions.some(o => m.start < o.end && o.start < m.end)) mentions.push(m);
    nova.current = null;
    mentions.sort((a, b) => a.start - b.start);
    largadas.current = [...valor.mentions.filter(m => !mentions.some(o => o.id === m.id && o.kind === m.kind)), ...largadas.current].slice(0, 50);
    const novo = { text, mentions };
    mudar(novo);
    if (posta && mentions.includes(posta)) onMentionAdd?.(posta);
    olhar(novo);
  };

  /** Escreve pelo navegador, para entrar no desfazer dele. */
  const escrever = useEvento((texto: string, de: number, ate: number) => {
    const el = area.current;
    if (!el || (!texto && de === ate)) return;
    el.focus({ preventScroll: true });
    el.setSelectionRange(de, ate);
    if (document.activeElement === el && document.execCommand?.(texto ? "insertText" : "delete", false, texto)) return;
    el.setRangeText(texto, de, ate, "end");
    el.dispatchEvent(new Event("input", { bubbles: true }));
  });
  const escolher = (s: Sugestao | undefined) => {
    if (!s || !alvo) return;
    const ficha = mentionText(tipo, s.label), fim = alvo.start + 1 + alvo.query.length;
    nova.current = { kind: tipo, id: s.id, label: s.label, start: alvo.start, end: alvo.start + ficha.length };
    escrever(/^\s/.test(valor.text.slice(fim)) ? ficha : `${ficha} `, alvo.start, fim);
  };
  useImperativeHandle(ref, () => ({
    focus: () => area.current?.focus(),
    insert: texto => { const el = area.current; if (el) escrever(texto, el.selectionStart, el.selectionEnd); },
    openSuggestions: kind => { const el = area.current; if (el) escrever(`${/(^|\s)$/.test(el.value.slice(0, el.selectionStart)) ? "" : " "}${sinais[kind]}`, el.selectionStart, el.selectionEnd); },
    clear: () => { const el = area.current; if (el) escrever("", 0, el.value.length); },
    get textarea() { return area.current; },
  }), [escrever]);

  const teclou = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    const { key, shiftKey } = event, mod = event.ctrlKey || event.metaKey, el = event.currentTarget;
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    if (aberta && !mod && !event.altKey) {
      const outra = shiftKey ? undefined : mover(key, i, achadas, true);
      if (outra !== undefined) { event.preventDefault(); setAtiva(outra); return; }
      if (!shiftKey && (key === "Enter" || key === "Tab")) { event.preventDefault(); escolher(achadas[i]); return; }
    }
    if ((key === "Backspace" || key === "Delete") && !mod && !event.altKey && el.selectionStart === el.selectionEnd) {
      // Seleciona a menção e deixa o navegador apagar: some inteira, e desfazer a traz de volta.
      const em = el.selectionStart, m = valor.mentions.find(m => key === "Delete" ? em >= m.start && em < m.end : em > m.start && em <= m.end);
      if (m) el.setSelectionRange(m.start, m.end);
    } else if (key === "Enter" && onSubmit && (mod || (submitOnEnter && !shiftKey))) { event.preventDefault(); onSubmit(valor); }
  };

  const rolar = () => { espelho.current!.scrollTop = area.current!.scrollTop; };
  useIsoLayoutEffect(rolar, [valor.text]);
  const desenho: ReactNode[] = [];
  let ate = 0;
  const marcas = [...valor.mentions.map(m => ({ em: m.start, no: <span key={`m${m.start}`} className={styles.ficha} data-kind={m.kind}>{valor.text.slice(m.start, m.end)}</span>, fim: m.end })), ...(alvo ? [{ em: alvo.start, no: <span key="ancora" ref={ancora} className={styles.ancora} />, fim: alvo.start }] : [])].sort((a, b) => a.em - b.em);
  for (const m of marcas) { desenho.push(valor.text.slice(ate, m.em), m.no); ate = m.fim; }
  return (
    <div ref={caixa} className={juntar(styles.caixa, className)} data-disabled={disabled || undefined} style={{ "--_min": minRows, "--_max": Math.max(minRows, maxRows) } as CSSProperties}>
      {/* A cópia do texto dá a altura, mostra as menções e diz onde a lista abre. O espaço do fim dá altura à última linha vazia. */}
      <div ref={espelho} className={styles.espelho} aria-hidden="true">{desenho}{valor.text.slice(ate)}{" "}</div>
      <textarea
        {...props} ref={area} id={id} name={name} className={styles.area} rows={minRows} disabled={disabled} placeholder={placeholder} value={valor.text} role="combobox" aria-autocomplete="list" aria-haspopup="listbox" aria-expanded={aberta} aria-controls={aberta ? lista : undefined}
        aria-activedescendant={aberta ? `${lista}-${i}` : undefined} onChange={digitou} onKeyDown={teclou} onScroll={rolar} onSelect={() => olhar()} onBlur={() => setAlvo(null)}
      />
      <Ancorado
        aberto={aberta} aoFechar={motivo => { if (motivo === "esc" && alvo) fechado.current = alvo.start; setAlvo(null); }} ancora={ancora} raiz={caixa} volta={area} side={placement === "top" ? "top" : "bottom"} alignOffset={-10}
        role="listbox" id={lista} aria-label={tipo === "channel" ? "Canais" : "Pessoas"} ativa={aberta ? `${lista}-${i}` : undefined} className={styles.lista}
      >
        {achadas.map((s, k) => (
          <div key={s.id} id={`${lista}-${k}`} role="option" aria-selected={k === i} data-active={k === i || undefined} className={juntar(opcaoDeLista, styles.opcao)} onPointerMove={event => { if (event.pointerType === "mouse" && k !== i) setAtiva(k); }} onClick={() => escolher(s)}>
            <span className={styles.figura} aria-hidden="true">{tipo === "person" ? <Avatar name={s.label} src={s.foto} size="sm" /> : <Hash {...traco} size={16} />}</span>
            <span className={styles.nome}><span><Realce texto={s.label} quer={alvo?.query ?? ""} /></span>{s.detalhe ? <small>{s.detalhe}</small> : null}</span>
            {s.membros !== undefined ? <span className={styles.membros}>{s.membros.toLocaleString("pt-BR")}<span className={leitor.srOnly}>{s.membros === 1 ? " pessoa" : " pessoas"}</span></span> : null}
          </div>
        ))}
      </Ancorado>
      <span className={leitor.srOnly} aria-live="polite">{aberta ? tipo === "channel" ? achadas.length === 1 ? "1 canal" : `${achadas.length} canais` : achadas.length === 1 ? "1 pessoa" : `${achadas.length} pessoas` : ""}</span>
    </div>
  );
});
