"use client";

import { ChevronDown } from "lucide-react";
import { useId, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { useValor } from "../../ganchos/useValor";
import { Ancorado } from "../../pecas/Ancorado";
import { juntar } from "../../pecas/aparencia";
import { semAcento } from "../../pecas/busca";
import campo from "../../pecas/campo.module.css";
import { traco } from "../../pecas/icone";
import { Busca, Grupos, lista as css } from "../../pecas/ListaComBusca";
import { mover, usePorLetra } from "../../pecas/opcoes";
import seletor from "../../pecas/seletor.module.css";
import leitor from "../../pecas/so-leitor.module.css";
import styles from "./morph-select.module.css";

export interface MorphSelectOption {
  value: string;
  label: string;
  icon?: ReactNode;
  /** Texto curto no fim da linha. */
  meta?: string;
  /** Outras palavras que acham a opção. */
  keywords?: string;
  disabled?: boolean;
}
export interface MorphSelectGroup { label: string; options: MorphSelectOption[] }
export type MorphSelectItem = MorphSelectOption | MorphSelectGroup;
export interface MorphSelectProps {
  label: string;
  hideLabel?: boolean;
  items: MorphSelectItem[];
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string, option: MorphSelectOption) => void;
  placeholder?: string;
  /** `"auto"`: com mais de 8 opções. */
  searchable?: boolean | "auto";
  searchPlaceholder?: string;
  panelWidth?: number;
  maxListHeight?: number;
  align?: "start" | "end";
  name?: string;
  disabled?: boolean;
  className?: string;
}

/** Os itens como grupos: os soltos vizinhos formam um grupo sem nome. */
const agrupar = (items: MorphSelectItem[]) => {
  const grupos: { label?: string; options: MorphSelectOption[] }[] = [];
  for (const item of items) {
    if ("options" in item) grupos.push(item);
    else if (grupos.length && !grupos.at(-1)!.label) grupos.at(-1)!.options.push(item);
    else grupos.push({ options: [item] });
  }
  return grupos;
};

export function MorphSelect({ label, hideLabel = false, items, value, defaultValue = null, onValueChange, placeholder = "Selecionar", searchable = "auto", searchPlaceholder = "Buscar", panelWidth = 272, maxListHeight = 296, align = "start", name, disabled = false, className }: MorphSelectProps) {
  const id = useId(), lista = `${id}-list`, botao = useRef<HTMLButtonElement>(null), busca = useRef<HTMLInputElement>(null), porLetra = usePorLetra();
  const [atual, mudar] = useValor<string | null, [MorphSelectOption]>(value, defaultValue, onValueChange as ((v: string | null, o: MorphSelectOption) => void) | undefined);
  const [aberto, setAberto] = useState(false), [texto, setTexto] = useState(""), [ativa, setAtiva] = useState(-1);
  const grupos = agrupar(items), todas = grupos.flatMap(g => g.options), comBusca = searchable === "auto" ? todas.length > 8 : searchable, quer = semAcento(texto.trim());
  const vistos = quer ? grupos.map(g => ({ ...g, options: g.options.filter(o => semAcento(`${o.label} ${o.keywords ?? ""} ${o.meta ?? ""}`).includes(quer)) })).filter(g => g.options.length) : grupos;
  const vistas = vistos.flatMap(g => g.options), escolhida = todas.find(o => o.value === atual), idDe = (i: number) => `${id}-option-${i}`, ativo = aberto && vistas[ativa] ? idDe(ativa) : undefined;

  const abrir = () => { setTexto(""); setAberto(true); const i = todas.findIndex(o => o.value === atual && !o.disabled); setAtiva(i < 0 ? mover("Home", -1, todas) ?? -1 : i); };
  const recolher = () => setAberto(false);
  const escolher = (o?: MorphSelectOption) => { if (!o || o.disabled) return; if (o.value !== atual) mudar(o.value, o); recolher(); };
  const buscar = (novo: string) => { setTexto(novo); setAtiva(0); };
  const teclar = (event: KeyboardEvent) => {
    if (event.nativeEvent.isComposing || event.ctrlKey || event.metaKey) return;
    if (!aberto) { if (event.key === "ArrowDown" || event.key === "ArrowUp") { event.preventDefault(); abrir(); } return; }
    if (event.key === "Enter" || (event.key === " " && !comBusca)) { event.preventDefault(); escolher(vistas[ativa]); return; }
    if (event.key === "Tab" && !comBusca) { recolher(); return; }
    const novo = mover(event.key, ativa, vistas, comBusca) ?? (comBusca ? undefined : porLetra(event.key, ativa, vistas));
    if (novo !== undefined) { event.preventDefault(); setAtiva(novo); }
  };
  const mostra = (o: MorphSelectOption) => <span className={styles.conteudo}>{o.icon ? <span className={seletor.icone} aria-hidden="true">{o.icon}</span> : null}<span className={seletor.nome}>{o.label}</span></span>;
  const fechado = <>{escolhida ? mostra(escolhida) : <span className={juntar(styles.conteudo, seletor.vazio)}>{placeholder}</span>}</>;
  let n = 0;
  return (
    <div className={juntar(campo.field, styles.raiz, className)} data-align={align}>
      <span id={`${id}-label`} className={hideLabel ? leitor.srOnly : juntar(campo.label, styles.rotulo)}>{label}</span>
      <button
        ref={botao} type="button" role="combobox" className={juntar(campo.input, seletor.gatilho, styles.gatilho)} disabled={disabled} aria-labelledby={`${id}-label ${id}-value`} aria-haspopup="listbox" aria-expanded={aberto} aria-controls={lista}
        aria-activedescendant={comBusca ? undefined : ativo} onClick={() => aberto ? recolher() : abrir()} onKeyDown={teclar}
      ><span id={`${id}-value`} className={styles.conteudo}>{fechado}</span><ChevronDown {...traco} size={16} className={seletor.seta} /></button>
      {name ? <input type="hidden" name={name} value={atual ?? ""} disabled={disabled} /> : null}
      <span className={leitor.srOnly} role="status">{aberto && quer ? vistas.length === 1 ? "1 opção" : vistas.length ? `${vistas.length} opções` : "Nada encontrado" : ""}</span>
      <Ancorado
        aberto={aberto} aoFechar={recolher} ancora={botao} cresce align={align} className={juntar(css.painel, styles.painel)} style={{ "--_painel": `${panelWidth}px`, "--_lista": `${maxListHeight}px` } as CSSProperties} ativa={ativo} centro conteudo={vistas.length}
        aoFocar={comBusca ? () => busca.current?.focus({ preventScroll: true }) : undefined}
      >
        {comBusca
          ? <Busca campo={busca} valor={texto} aoMudar={buscar} aoFechar={recolher} fechar="Fechar" aria-label={`${searchPlaceholder}: ${label}`} placeholder={searchPlaceholder} aria-controls={lista} aria-activedescendant={ativo} onKeyDown={teclar} />
          : <div className={juntar(css.topo, styles.fechado)} aria-hidden="true" onClick={recolher}>{fechado}<ChevronDown {...traco} size={16} className={css.seta} /></div>}
        <Grupos
          id={lista} aria-labelledby={`${id}-label`} rolagem={null} vazio="Nada encontrado"
          grupos={vistos.map((g, k) => ({
            key: `group-${k}`, label: g.label, opcoes: g.options.map(o => {
              const i = n++;
              return {
                key: o.value, id: idDe(i), selecionada: o.value === atual, ativa: i === ativa, disabled: o.disabled, aoApontar: () => setAtiva(i), aoEscolher: () => escolher(o),
                conteudo: <>{mostra(o)}{o.meta ? <span className={css.detalhe}>{o.meta}</span> : null}</>,
              };
            }),
          }))}
        />
      </Ancorado>
    </div>
  );
}
export default MorphSelect;
