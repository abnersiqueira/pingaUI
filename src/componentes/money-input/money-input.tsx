"use client";

import { Check, ChevronDown } from "lucide-react";
import { forwardRef, useId, useMemo, useRef, useState, type ChangeEvent, type FocusEvent, type KeyboardEvent } from "react";
import { useSeparador } from "../../ganchos/useSeparador";
import { useValor } from "../../ganchos/useValor";
import { Ancorado, opcaoDeLista } from "../../pecas/Ancorado";
import { juntar } from "../../pecas/aparencia";
import { Casca, descrito } from "../../pecas/Campo";
import { limitar } from "../../pecas/degraus";
import { traco } from "../../pecas/icone";
import { juntarRefs } from "../../pecas/juntarRefs";
import { Numero } from "../../pecas/Numero";
import { mover, usePorLetra } from "../../pecas/opcoes";
import { recusar } from "../../pecas/recusar";
import seletor from "../../pecas/seletor.module.css";
import leitor from "../../pecas/so-leitor.module.css";
import toque from "../../pecas/toque.module.css";
import styles from "./money-input.module.css";

export interface MoneyInputDetails {
  currency: string;
  /** Na unidade da moeda: 1500 para R$ 1.500,00. */
  major: number | null;
  formatted: string;
}
export interface MoneyInputProps {
  label: string;
  hideLabel?: boolean;
  /** Em centavos: 150000 é R$ 1.500,00. */
  value?: number | null;
  defaultValue?: number | null;
  onValueChange?: (value: number | null, details: MoneyInputDetails) => void;
  currency?: string;
  defaultCurrency?: string;
  onCurrencyChange?: (currency: string) => void;
  currencies?: string[];
  /** Em centavos, como o valor. */
  min?: number;
  max?: number;
  /** Botões que somam, na unidade da moeda. */
  quickAdd?: number[];
  /** Quanto as setas andam, em centavos. O padrão é 1 unidade da moeda. */
  step?: number;
  locale?: string;
  description?: string;
  error?: string;
  disabled?: boolean;
  name?: string;
  id?: string;
  className?: string;
  onBlur?: (event: FocusEvent<HTMLInputElement>) => void;
}

const MOEDAS = ["BRL", "USD", "EUR", "GBP", "JPY", "CAD", "AUD", "CHF", "INR"];

function moeda(codigo: string, locale: string) {
  const inteiro = new Intl.NumberFormat(locale, { style: "currency", currency: codigo, currencyDisplay: "narrowSymbol", maximumFractionDigits: 0 });
  const cheio = new Intl.NumberFormat(locale, { style: "currency", currency: codigo, currencyDisplay: "narrowSymbol" }), casas = cheio.resolvedOptions().maximumFractionDigits ?? 2;
  const nome = new Intl.DisplayNames(locale, { type: "currency" }).of(codigo) ?? codigo;
  return { codigo, casas, unidade: 10 ** casas, cheio, inteiro, simbolo: inteiro.formatToParts(1).find(p => p.type === "currency")?.value ?? codigo, nome: nome.charAt(0).toLocaleUpperCase(locale) + nome.slice(1) };
}

export const MoneyInput = forwardRef<HTMLInputElement, MoneyInputProps>(function MoneyInput({ label, hideLabel = false, value, defaultValue = null, onValueChange, currency, defaultCurrency = "BRL", onCurrencyChange, currencies = MOEDAS, min, max, quickAdd = [10, 50, 100], step, locale = "pt-BR", description, error, disabled = false, name, id, className, onBlur }, ref) {
  const auto = useId(), meu = `${id ?? auto}-amount`, lista = `${meu}-currencies`, faixa = `${meu}-range`;
  const caixa = useRef<HTMLDivElement>(null), input = useRef<HTMLInputElement>(null), botao = useRef<HTMLButtonElement>(null);
  const [atual, mudar] = useValor<number | null, [MoneyInputDetails]>(value, defaultValue, onValueChange), [codigo, trocar] = useValor(currency, defaultCurrency, onCurrencyChange);
  const m = useMemo(() => moeda(codigo, locale), [codigo, locale]);
  const numero = useMemo(() => new Intl.NumberFormat(locale, { minimumFractionDigits: m.casas, maximumFractionDigits: m.casas }), [locale, m.casas]);
  const simbolos = useMemo(() => {
    const partes = new Intl.NumberFormat(locale).formatToParts(-1234567.5), achar = (tipo: string, padrao: string) => partes.find(p => p.type === tipo)?.value ?? padrao;
    return { group: achar("group", "."), decimal: achar("decimal", ",") };
  }, [locale]);
  const separador = useSeparador(input, simbolos, m.casas);
  // O que está sendo digitado. Nulo, o campo mostra o valor.
  const [rascunho, setRascunho] = useState<string | null>(null), [focado, setFocado] = useState(false), [saiu, setSaiu] = useState(false), [aviso, setAviso] = useState("");
  const [aberto, setAberto] = useState(false), [ativa, setAtiva] = useState(0), porLetra = usePorLetra();

  const dizer = (v: number, de = m) => de.cheio.format(v / de.unidade);
  /** O que um texto de tela vale. `undefined`: grande demais para guardar sem perder centavos. */
  const ler = (texto: string): number | null | undefined => {
    const [inteiro = "", fracao = ""] = texto.replace("-", "").split(simbolos.decimal), numeros = inteiro.replace(/\D/g, "");
    if (!numeros && !fracao) return null;
    const v = Number(numeros + fracao.slice(0, m.casas).padEnd(m.casas, "0"));
    return Number.isSafeInteger(v) ? (texto.startsWith("-") ? -v : v) || 0 : undefined;
  };
  // Quem controla o valor pode não ter aceitado o que foi digitado.
  const digitando = rascunho !== null && ler(rascunho) === atual, texto = digitando ? rascunho : atual === null ? "" : numero.format(atual / m.unidade);
  const por = (v: number | null, de = m) => { if (v !== atual || de !== m) mudar(v, { currency: de.codigo, major: v === null ? null : v / de.unidade, formatted: v === null ? "" : dizer(v, de) }); };
  const somar = (quanto: number) => {
    const novo = limitar((atual ?? 0) + quanto, min ?? Math.min(0, atual ?? 0), max ?? Number.MAX_SAFE_INTEGER);
    separador.esquecer();
    setRascunho(null);
    if (novo === atual) recusar(caixa.current); else por(novo);
    return novo;
  };

  function digitou(event: ChangeEvent<HTMLInputElement>) {
    const no = event.currentTarget, lido = separador.ler(texto, no, event.nativeEvent);
    let novo = texto, cursor = no.selectionStart ?? texto.length;
    if (lido && !lido.negativo) {
      const sinal = texto.startsWith("-") && lido.texto.includes("-") ? "-" : "", util = (t: string) => [...t].filter(c => /\d/.test(c) || c === simbolos.decimal).join("");
      const corte = util(lido.texto).indexOf(simbolos.decimal), limpo = util(lido.texto), casas = Math.max(m.casas, 2);
      const bruto = corte < 0 ? limpo : limpo.slice(0, corte), inteiro = bruto.replace(/^0+(?=\d)/, "") || (corte < 0 ? "" : "0"), fracao = corte < 0 ? "" : limpo.slice(corte + 1).replace(/\D/g, "").slice(0, casas);
      const agrupado = inteiro.replace(/\B(?=(\d{3})+$)/g, simbolos.group);
      novo = inteiro || sinal ? sinal + agrupado + (corte < 0 ? "" : simbolos.decimal + fracao) : "";
      // O cursor fica depois dos mesmos algarismos, contados sem os zeros que saíram da frente.
      let faltam = util(lido.texto.slice(0, lido.cursor)).length - (bruto.length - inteiro.length);
      for (cursor = sinal && lido.cursor > lido.texto.indexOf("-") ? 1 : 0; faltam > 0 && cursor < novo.length; cursor++) if (/\d/.test(novo[cursor]!) || novo[cursor] === simbolos.decimal) faltam--;
    }
    const v = ler(novo);
    if (!lido || lido.negativo || v === undefined || (max !== undefined && v !== null && v > max && v > (atual ?? 0))) {
      recusar(caixa.current);
      if (max !== undefined && v && v > max) setAviso(`O máximo é ${dizer(max)}`);
      [novo, cursor] = [texto, Math.min(cursor, texto.length)];
    } else setAviso("");
    // Escrito aqui, antes do React: ele levaria o cursor para o fim.
    if (no.value !== novo) no.value = novo;
    no.setSelectionRange(cursor, cursor);
    setRascunho(novo);
    if (novo !== texto) por(ler(novo)!);
  }
  const sair = (event: FocusEvent<HTMLInputElement>) => { separador.esquecer(); setRascunho(null); setFocado(false); setSaiu(true); onBlur?.(event); };
  function teclou(event: KeyboardEvent) {
    if (event.nativeEvent.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
    const passo = step ?? m.unidade, quanto = { ArrowUp: event.shiftKey ? passo * 10 : passo, ArrowDown: event.shiftKey ? passo * -10 : -passo, PageUp: passo * 10, PageDown: passo * -10 }[event.key];
    if (quanto) { event.preventDefault(); somar(quanto); }
  }

  const opcoes = useMemo(() => aberto ? currencies.map(c => { const dela = moeda(c, locale); return { ...dela, label: `${c} ${dela.nome}` }; }) : [], [aberto, currencies, locale]);
  const escolher = (i: number) => {
    const nova = opcoes[i];
    if (!nova) return;
    setAberto(false);
    if (nova.codigo === codigo) return;
    separador.esquecer();
    setRascunho(null);
    trocar(nova.codigo);
    // Continua o mesmo número na outra moeda: R$ 12,50 vira US$ 12,50, e não 1250 dólares.
    if (atual !== null) por(Math.round(atual / m.unidade * nova.unidade), nova);
  };
  const navegar = (event: KeyboardEvent) => {
    const novo = mover(event.key, ativa, opcoes) ?? porLetra(event.key, ativa, opcoes);
    if (novo !== undefined) { event.preventDefault(); setAtiva(novo); } else if (event.key === "Enter" || event.key === " ") { event.preventDefault(); escolher(ativa); }
  };

  const pouco = saiu && !focado && min !== undefined && atual !== null && atual < min, erro = error || (pouco ? `O mínimo é ${dizer(min)}` : undefined);
  const limites = min !== undefined && max !== undefined ? `${dizer(min)} a ${dizer(max)}` : min !== undefined ? `No mínimo ${dizer(min)}` : max !== undefined ? `No máximo ${dizer(max)}` : "";
  // O que falta para a forma final, apagado: ",00" depois de "12".
  const resto = !texto ? numero.format(0) : digitando && m.casas ? texto.includes(simbolos.decimal) ? "0".repeat(Math.max(0, m.casas - texto.split(simbolos.decimal)[1]!.length)) : simbolos.decimal + "0".repeat(m.casas) : "";
  return (
    <Casca id={meu} label={label} semRotulo={hideLabel} help={description} error={erro} className={className} extra={<>
      {name ? <input type="hidden" name={name} value={atual ?? ""} disabled={disabled} /> : null}
      <span className={leitor.srOnly} role="status" aria-live="polite">{aviso}</span>
    </>}>
      <div ref={caixa} className={styles.caixa} data-disabled={disabled || undefined} data-invalid={erro ? "" : undefined} onMouseDown={event => { if (!(event.target as Element).closest("input, button")) { event.preventDefault(); input.current?.focus(); } }}>
        <span className={styles.simbolo} aria-hidden="true">{m.simbolo}</span>
        <span className={styles.area}>
          <span className={styles.valor} data-vazio={texto ? undefined : ""} style={{ "--_n": texto.length + resto.length } as object}>
            <span className={styles.espelho} data-espelho="" aria-hidden="true">{digitando || atual === null ? texto : <Numero texto={texto} valor={atual} />}<span className={styles.resto}>{resto}</span></span>
            <input
              ref={juntarRefs(input, ref)} id={meu} role="spinbutton" type="text" inputMode="decimal" autoComplete="off" spellCheck={false} disabled={disabled} value={texto} data-digitando={digitando ? "" : undefined}
              aria-invalid={erro ? true : undefined} aria-describedby={descrito(meu, { help: description, error: erro }, limites ? faixa : undefined)} aria-valuenow={atual === null ? undefined : atual / m.unidade} aria-valuetext={atual === null ? "Vazio" : dizer(atual)}
              aria-valuemin={min === undefined ? undefined : min / m.unidade} aria-valuemax={max === undefined ? undefined : max / m.unidade} onChange={digitou} onKeyDown={teclou} onFocus={() => setFocado(true)} onBlur={sair}
            />
          </span>
        </span>
        <button
          ref={botao} type="button" className={juntar(styles.moeda, toque.toque)} disabled={disabled} aria-haspopup="listbox" aria-expanded={aberto} aria-controls={aberto ? lista : undefined} aria-label={`Moeda, ${m.nome}`}
          onClick={() => { setAtiva(Math.max(0, currencies.indexOf(codigo))); setAberto(a => !a); }} onKeyDown={event => { if (!aberto && (event.key === "ArrowDown" || event.key === "ArrowUp")) { event.preventDefault(); botao.current!.click(); } }}
        >{codigo}<ChevronDown {...traco} size={16} className={seletor.seta} /></button>
      </div>
      {quickAdd.length || limites ? (
        <div className={styles.baixo}>
          {quickAdd.length ? (
            <div className={styles.somas} role="group" aria-label="Adição rápida">
              {quickAdd.map(n => { const quanto = m.inteiro.format(n); return <button key={n} type="button" className={juntar(styles.soma, toque.toque)} disabled={disabled} aria-controls={meu} aria-label={`Adicionar ${quanto}`} onClick={() => setAviso(dizer(somar(n * m.unidade)))}>+{quanto}</button>; })}
            </div>
          ) : null}
          {limites ? <span id={faixa} className={styles.limites}>{limites}</span> : null}
        </div>
      ) : null}
      <Ancorado
        aberto={aberto} aoFechar={() => setAberto(false)} ancora={caixa} raiz={botao} volta={botao} align="end" aoFocar={no => no.focus({ preventScroll: true })} role="listbox" id={lista} aria-label="Moeda" tabIndex={-1} centro
        aria-activedescendant={aberto ? `${lista}-${ativa}` : undefined} ativa={aberto ? `${lista}-${ativa}` : undefined} className={styles.lista} onKeyDown={navegar}
      >
        {opcoes.map((o, i) => (
          <div key={o.codigo} id={`${lista}-${i}`} role="option" aria-selected={o.codigo === codigo} data-active={i === ativa || undefined} className={juntar(opcaoDeLista, styles.opcao)} onPointerMove={event => { if (event.pointerType === "mouse" && i !== ativa) setAtiva(i); }} onClick={() => escolher(i)}>
            <span className={styles.sinal} aria-hidden="true">{o.simbolo}</span><span className={styles.codigo}>{o.codigo}</span><span className={styles.nome}>{o.nome}</span>
            {o.codigo === codigo ? <Check {...traco} size={16} className={seletor.visto} /> : null}
          </div>
        ))}
      </Ancorado>
    </Casca>
  );
});
