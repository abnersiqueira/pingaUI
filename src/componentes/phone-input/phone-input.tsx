"use client";

import { ChevronDown } from "lucide-react";
import { forwardRef, useId, useMemo, useRef, useState, type ChangeEvent, type FocusEvent, type KeyboardEvent } from "react";
import { logica, mudanca, posicao } from "../../formatos/edicao/edicao";
import { useValor } from "../../ganchos/useValor";
import { Ancorado } from "../../pecas/Ancorado";
import { juntar } from "../../pecas/aparencia";
import { semAcento } from "../../pecas/busca";
import campo from "../../pecas/campo.module.css";
import { Casca, descrito } from "../../pecas/Campo";
import { traco } from "../../pecas/icone";
import { juntarRefs } from "../../pecas/juntarRefs";
import { Busca, Grupos, lista as partes } from "../../pecas/ListaComBusca";
import { mover } from "../../pecas/opcoes";
import { recusar } from "../../pecas/recusar";
import seletor from "../../pecas/seletor.module.css";
import leitor from "../../pecas/so-leitor.module.css";
import { cabem, flagOf, formatNational, parsePhoneNumber, PHONE_COUNTRIES, semTronco, type PhoneCountry } from "./paises";
import styles from "./phone-input.module.css";

export { flagOf, formatNational, formatPhoneNumber, parsePhoneNumber, PHONE_COUNTRIES, type PhoneCountry } from "./paises";

export type PhoneStatus = "empty" | "incomplete" | "valid" | "too-long";
export interface PhoneInputDetails {
  country: PhoneCountry;
  formatted: string;
  status: PhoneStatus;
  valid: boolean;
}
export interface PhoneInputProps {
  label: string;
  hideLabel?: boolean;
  /** Com o código do país: `"+5511961234567"`. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string, details: PhoneInputDetails) => void;
  /** Sigla de duas letras: `"BR"`. */
  country?: string;
  defaultCountry?: string;
  onCountryChange?: (iso: string) => void;
  /** Os países da lista. Sem isto, todos. */
  countries?: string[];
  /** Vão no começo da lista. */
  preferredCountries?: string[];
  description?: string;
  error?: string;
  /** Avisa de um número com algarismos a menos quando a pessoa sai do campo. */
  validate?: boolean;
  disabled?: boolean;
  required?: boolean;
  name?: string;
  id?: string;
  className?: string;
  onBlur?: (event: FocusEvent<HTMLInputElement>) => void;
}

const algarismo = /\d/;
const situacao = (pais: PhoneCountry, numeros: string): PhoneStatus => {
  const n = numeros.length, tamanhos = cabem(pais);
  return !n ? "empty" : tamanhos.includes(n) ? "valid" : n > Math.max(...tamanhos) ? "too-long" : "incomplete";
};

export const PhoneInput = forwardRef<HTMLInputElement, PhoneInputProps>(function PhoneInput({ label, hideLabel = false, value, defaultValue = "", onValueChange, country, defaultCountry = "BR", onCountryChange, countries, preferredCountries = ["US", "CA", "GB"], description, error, validate = true, disabled = false, required, name, id, className, onBlur }, ref) {
  const auto = useId(), meu = `${id ?? auto}-number`, lista = `${meu}-list`;
  const input = useRef<HTMLInputElement>(null), gatilho = useRef<HTMLSpanElement>(null), botao = useRef<HTMLButtonElement>(null), busca = useRef<HTMLInputElement>(null), caixa = useRef<HTMLDivElement>(null);
  const todos = useMemo(() => countries ? PHONE_COUNTRIES.filter(p => countries.includes(p.iso)) : PHONE_COUNTRIES, [countries]);
  const [valor, mudar] = useValor<string, [PhoneInputDetails]>(value, defaultValue, onValueChange), [iso, trocar] = useValor(country, () => parsePhoneNumber(defaultValue, todos)?.country.iso ?? defaultCountry, onCountryChange);
  const escolhido = todos.find(p => p.iso === iso) ?? todos[0] ?? PHONE_COUNTRIES[0]!;
  // Um valor de outro país que chega de fora mostra o país dele.
  const deFora = valor && !valor.startsWith(`+${escolhido.dial}`) ? parsePhoneNumber(valor, todos) : null, pais = deFora?.country ?? escolhido;
  const numeros = deFora?.national ?? valor.replace(`+${pais.dial}`, "").replace(/\D/g, "");
  // Um código de país ainda pela metade: "+3".
  const [codigo, setCodigo] = useState<string | null>(null), [focado, setFocado] = useState(false), [saiu, setSaiu] = useState(false);
  const [aberto, setAberto] = useState(false), [quer, setQuer] = useState(""), [ativa, setAtiva] = useState(0);
  const texto = codigo ?? formatNational(pais, numeros), estado = situacao(pais, numeros);

  const por = (novo: PhoneCountry, digitos: string) => {
    setCodigo(null);
    if (novo.iso !== iso) trocar(novo.iso);
    const completo = digitos ? `+${novo.dial}${digitos}` : "", s = situacao(novo, digitos);
    if (completo !== valor || novo !== pais) mudar(completo, { country: novo, formatted: formatNational(novo, digitos), status: s, valid: s === "valid" });
  };
  function digitou(event: ChangeEvent<HTMLInputElement>) {
    const no = event.currentTarget, cru = no.value, edicao = mudanca(texto, cru, no.selectionEnd ?? cru.length, (event.nativeEvent as InputEvent).inputType);
    const escrever = (novo: string, cursor = novo.length) => { if (no.value !== novo) no.value = novo; no.setSelectionRange(cursor, cursor); };
    // Colado ou preenchido pelo navegador, com o código do país.
    const inteiro = parsePhoneNumber(edicao.trecho.length > 1 ? edicao.trecho : cru, todos);
    if (inteiro) { escrever(formatNational(inteiro.country, inteiro.national)); por(inteiro.country, inteiro.national); return; }
    if (/^\s*\+/.test(cru)) { const novo = `+${cru.replace(/\D/g, "").slice(0, 3)}`; escrever(novo); setCodigo(novo); return; }
    const maior = Math.max(...cabem(pais)), { a, b } = logica(texto, edicao, algarismo);
    let dentro = edicao.trecho.replace(/\D/g, "");
    if (edicao.trecho && !dentro) { recusar(caixa.current); escrever(texto, edicao.inicio); return; }
    const antes = codigo === null ? numeros : "";
    // Sem o +, mas com o código: "5511961234567".
    if (dentro.length > maior && dentro.startsWith(pais.dial) && cabem(pais).includes(dentro.length - pais.dial.length)) dentro = dentro.slice(pais.dial.length);
    if (a === 0) dentro = semTronco(pais, dentro);
    const novos = antes.slice(0, a) + dentro + antes.slice(b), ultrapassa = novos.length > maior && novos.length > antes.length;
    // Uma tecla a mais é recusada. O que foi colado fica, para a pessoa ver e corrigir.
    if (ultrapassa && edicao.trecho.length === 1) { recusar(caixa.current); escrever(texto, edicao.inicio); return; }
    const novo = formatNational(pais, novos);
    escrever(novo, dentro || a < novos.length ? posicao(novo, algarismo, a + dentro.length) : novo.length);
    por(pais, novos);
  }
  const sair = (event: FocusEvent<HTMLInputElement>) => { setFocado(false); setSaiu(true); setCodigo(null); onBlur?.(event); };

  const grupos = useMemo(() => {
    if (!aberto) return [];
    const alvo = semAcento(quer.trim()), numero = quer.replace(/\D/g, "");
    const achados = todos.filter(p => !alvo || semAcento(p.name).split(" ").some(palavra => palavra.startsWith(alvo)) || semAcento(p.name).startsWith(alvo) || p.iso.toLowerCase() === alvo || (numero && p.dial.startsWith(numero))).sort((x, y) => x.name.localeCompare(y.name, "pt-BR"));
    const antes = alvo ? [] : preferredCountries.flatMap(i => achados.find(p => p.iso === i) ?? []), resto = achados.filter(p => !antes.includes(p));
    return [{ key: "p", paises: antes }, { key: "t", paises: resto }].filter(g => g.paises.length);
  }, [aberto, quer, todos, preferredCountries]);
  const linhas = grupos.flatMap(g => g.paises), idDe = (p: PhoneCountry) => `${lista}-${p.iso}`;
  const abrir = () => {
    if (disabled) return;
    setQuer("");
    const ordem = [...preferredCountries.flatMap(i => todos.find(p => p.iso === i) ?? []), ...todos.filter(p => !preferredCountries.includes(p.iso)).sort((x, y) => x.name.localeCompare(y.name, "pt-BR"))];
    setAtiva(Math.max(0, ordem.indexOf(pais)));
    setAberto(true);
  };
  const escolher = (novo: PhoneCountry | undefined) => {
    if (!novo) return;
    // O foco sai antes de a lista fechar: ela o devolveria ao botão.
    input.current?.focus({ preventScroll: true });
    setAberto(false);
    if (novo !== pais) por(novo, numeros);
  };
  const navegar = (event: KeyboardEvent) => {
    if (event.nativeEvent.isComposing) return;
    const novo = mover(event.key, ativa, linhas.map(p => ({ label: p.name })), true);
    if (novo !== undefined) { event.preventDefault(); setAtiva(novo); } else if (event.key === "Enter") { event.preventDefault(); escolher(linhas[ativa]); }
  };

  const errado = validate && saiu && !focado && !aberto && (estado === "incomplete" || estado === "too-long"), tamanhos = cabem(pais);
  const erro = error || (errado ? `Números deste país (${pais.name}) têm ${tamanhos.join(" ou ")} dígitos` : undefined);
  return (
    <Casca id={meu} label={label} semRotulo={hideLabel} required={required} help={description} error={erro} className={className} extra={name ? <input type="hidden" name={name} value={valor} disabled={disabled} /> : null}>
      <div ref={caixa} className={juntar(campo.grupo, styles.caixa)} data-disabled={disabled || undefined}>
        <span ref={gatilho} className={styles.gatilho}>
          <button ref={botao} type="button" className={styles.pais} disabled={disabled} aria-haspopup="listbox" aria-expanded={aberto} aria-controls={aberto ? lista : undefined} aria-label={`País, ${pais.name} +${pais.dial}`} onClick={abrir} onKeyDown={event => { if (event.key === "ArrowDown" || event.key === "ArrowUp") { event.preventDefault(); abrir(); } }}>
            <span className={styles.bandeira} aria-hidden="true">{flagOf(pais.iso)}</span>+{pais.dial}<ChevronDown {...traco} size={16} className={seletor.seta} />
          </button>
        </span>
        <input
          ref={juntarRefs(input, ref)} id={meu} className={juntar(campo.input, styles.numero)} type="tel" inputMode="tel" autoComplete="tel" required={required} disabled={disabled} placeholder={formatNational(pais, pais.example)} value={texto}
          aria-invalid={erro ? true : undefined} aria-describedby={descrito(meu, { help: description, error: erro })} onChange={digitou} onFocus={() => setFocado(true)} onBlur={sair}
        />
      </div>
      <Ancorado aberto={aberto} aoFechar={() => setAberto(false)} ancora={gatilho} volta={botao} cresce centro aoFocar={() => busca.current?.focus({ preventScroll: true })} className={juntar(partes.painel, styles.painel)} ativa={linhas[ativa] && idDe(linhas[ativa])}>
        <Busca campo={busca} valor={quer} aoMudar={v => { setQuer(v); setAtiva(0); }} aoFechar={() => setAberto(false)} fechar="Fechar países" placeholder="País ou código" aria-label="Buscar país" aria-controls={lista} aria-activedescendant={linhas[ativa] ? idDe(linhas[ativa]) : undefined} onKeyDown={navegar} />
        <Grupos id={lista} aria-label="Países" rolagem={null} vazio="Nenhum país encontrado" grupos={grupos.map(g => ({
          key: g.key, opcoes: g.paises.map(p => {
            const i = linhas.indexOf(p);
            return { key: p.iso, id: idDe(p), selecionada: p === pais, ativa: i === ativa, aoApontar: () => setAtiva(i), aoEscolher: () => escolher(p), conteudo: <><span className={styles.bandeira} aria-hidden="true">{flagOf(p.iso)}</span><span className={styles.nome}>{p.name}</span><span className={partes.detalhe}>+{p.dial}</span></> };
          }),
        }))} />
      </Ancorado>
      <span className={leitor.srOnly} role="status" aria-live="polite">{aberto && quer ? `${linhas.length} ${linhas.length === 1 ? "país" : "países"}` : ""}</span>
    </Casca>
  );
});
