"use client";

import { Check, ChevronLeft, ChevronRight, Plus, X } from "lucide-react";
import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";
import { Ancorado } from "../../pecas/Ancorado";
import { traco } from "../../pecas/icone";
import { Linha } from "../../pecas/menu";
import menu from "../../pecas/menu.module.css";
import { mover, usePorLetra } from "../../pecas/opcoes";
import leitor from "../../pecas/so-leitor.module.css";
import { Button } from "../button/Button";
import styles from "./filter-toolbar.module.css";

export interface FilterChip {
  id: string;
  label: string;
  value?: string;
}
export interface FilterOption {
  value: string;
  label?: string;
  /** No fim da linha, como uma contagem. */
  hint?: string | number;
  icon?: ReactNode;
}
export interface FilterField {
  id: string;
  label: string;
  icon?: ReactNode;
  options: (string | FilterOption)[];
}
export interface FilterMenuProps {
  fields: FilterField[];
  /** Recebe o filtro com o nome da opção em `value`. */
  onSelect: (filter: FilterChip, field: FilterField) => void;
  /** Os filtros em uso: o menu mostra o valor atual de cada campo. */
  active?: FilterChip[];
  label?: string;
  align?: "start" | "end";
}
export interface FilterToolbarProps {
  filters: FilterChip[];
  onRemove: (id: string) => void;
  onClearAll?: () => void;
  children?: ReactNode;
  label?: string;
  /** Mostra o botão de adicionar, com um menu de campos e opções. */
  addFilter?: { fields: FilterField[]; onAdd: (filter: FilterChip, field: FilterField) => void; label?: string; align?: "start" | "end" };
}

const opcaoDe = (o: string | FilterOption): FilterOption & { label: string } => (typeof o === "string" ? { value: o, label: o } : { ...o, label: o.label ?? o.value });

export function FilterMenu({ fields, onSelect, active = [], label = "Adicionar filtro", align = "end" }: FilterMenuProps) {
  const id = useId(), botao = useRef<HTMLButtonElement>(null), lista = useRef<HTMLDivElement>(null), [aberto, setAberto] = useState(false), [campo, setCampo] = useState<string>(), foco = useRef<number>(undefined), porLetra = usePorLetra();
  const escolhido = fields.find(f => f.id === campo), usado = (f: FilterField) => active.find(a => a.id === f.id)?.value;
  const linhas = escolhido
    ? escolhido.options.map(o => { const { value, label: nome, hint, icon } = opcaoDe(o); return { key: value, label: nome, icon, fim: usado(escolhido) === nome ? <Check {...traco} size={16} /> : hint, marcada: usado(escolhido) === nome, usar: () => { fechar(); onSelect({ id: escolhido.id, label: escolhido.label, value: nome }, escolhido); } }; })
    : fields.map((f, i) => ({ key: f.id, label: f.label, icon: f.icon, fim: <>{usado(f) ? <span className={styles.usado}>{usado(f)}</span> : null}<ChevronRight {...traco} size={16} /></>, marcada: undefined, usar: () => entrar(f.id, i) }));
  const itens = () => [...lista.current!.querySelectorAll<HTMLElement>("[role^=menuitem]")];
  const entrar = (novo: string | undefined, ondeVolta?: number) => { foco.current = novo ? ondeVolta : fields.findIndex(f => f.id === campo); setCampo(novo); };
  const fechar = () => { setAberto(false); };
  // Entrar em um campo leva à opção em uso, ou à primeira; voltar, ao campo de onde se veio.
  useIsoLayoutEffect(() => {
    if (!aberto || !lista.current) return;
    const onde = escolhido ? Math.max(0, linhas.findIndex(l => l.marcada)) : Math.max(0, foco.current ?? 0);
    itens()[onde]?.focus({ preventScroll: true });
  }, [campo]);
  const teclar = (event: KeyboardEvent) => {
    const onde = itens().indexOf(event.target as HTMLElement);
    if (event.key === "ArrowLeft" && escolhido) { event.preventDefault(); entrar(undefined); return; }
    if (event.key === "ArrowRight" && !escolhido && onde >= 0) { event.preventDefault(); linhas[onde]!.usar(); return; }
    const para = mover(event.key, onde, linhas) ?? (event.key === " " ? undefined : porLetra(event.key, onde, linhas));
    if (para === undefined || event.ctrlKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    itens()[para]?.focus();
  };
  const comIcone = linhas.some(l => l.icon);
  return (
    <>
      <Button ref={botao} variant="secondary" size="sm" aria-haspopup="menu" aria-expanded={aberto} aria-controls={aberto ? id : undefined} onClick={() => { if (!aberto) { foco.current = undefined; setCampo(undefined); } setAberto(!aberto); }}><Plus {...traco} size={16} />{label}</Button>
      <Ancorado aberto={aberto} aoFechar={motivo => { if (motivo === "esc" && escolhido) entrar(undefined); else fechar(); }} ancora={botao} align={align} className={styles.painel} conteudo={campo ?? ""} aoFocar={painel => painel.querySelector<HTMLElement>("[role^=menuitem]")?.focus({ preventScroll: true })}>
        {escolhido ? <button type="button" className={`${menu.item} ${styles.linha} ${styles.volta}`} aria-label={`Voltar de ${escolhido.label}`} onClick={() => entrar(undefined)}><ChevronLeft {...traco} size={16} /><span className={menu.label}>{escolhido.label}</span></button> : null}
        <div ref={lista} id={id} key={campo ?? ""} className={styles.nivel} data-fundo={escolhido ? "" : undefined} role="menu" aria-label={escolhido?.label ?? label} onKeyDown={teclar}>
          {linhas.map((l, i) => (
            <button key={l.key} type="button" role={escolhido ? "menuitemradio" : "menuitem"} aria-checked={l.marcada} aria-haspopup={escolhido ? undefined : "menu"} tabIndex={i ? -1 : 0} className={`${menu.item} ${styles.linha}`} onMouseMove={event => { if (document.activeElement !== event.currentTarget) event.currentTarget.focus({ preventScroll: true }); }} onClick={l.usar}>
              <Linha icon={l.icon} reserva={comIcone}>{l.label}</Linha>{l.fim !== undefined ? <span className={styles.fim}>{l.fim}</span> : null}
            </button>
          ))}
        </div>
      </Ancorado>
    </>
  );
}

const nomeDe = (f: FilterChip) => (f.value === undefined ? f.label : `${f.label}: ${f.value}`);

export function FilterToolbar({ filters, onRemove, onClearAll, children, label = "Filtros ativos", addFilter }: FilterToolbarProps) {
  const raiz = useRef<HTMLDivElement>(null), onde = useRef<number>(undefined), antes = useRef(filters), [aviso, setAviso] = useState("");
  useIsoLayoutEffect(() => {
    const velhos = antes.current;
    antes.current = filters;
    const sairam = velhos.filter(v => !filters.some(f => f.id === v.id)), novos = filters.filter(f => !velhos.some(v => v.id === f.id && v.value === f.value));
    if (!sairam.length && !novos.length) return;
    setAviso(novos.length ? novos.map(f => `${nomeDe(f)}, aplicado`).join("; ") : filters.length ? sairam.map(f => `${nomeDe(f)}, removido`).join("; ") : "Nenhum filtro aplicado");
    // Quem tirou um filtro segue no próximo; sem nenhum, no botão de adicionar.
    if (onde.current === undefined || !sairam.length) return;
    const botoes = raiz.current!.querySelectorAll<HTMLElement>("[data-tirar]");
    (botoes[Math.min(onde.current, botoes.length - 1)] ?? raiz.current!.querySelector<HTMLElement>("button, input, [tabindex]") ?? raiz.current!).focus();
    onde.current = undefined;
  }, [filters]);
  return (
    <div ref={raiz} className={styles.raiz} role="group" aria-label={label} tabIndex={-1}>
      <div className={styles.fichas}>
        {filters.length ? filters.map((f, i) => (
          <span key={f.id} className={styles.ficha}>
            <span className={styles.nome}>{f.label}{f.value === undefined ? null : <> · <strong>{f.value}</strong></>}</span>
            <button type="button" className={styles.tirar} data-tirar="" aria-label={`Remover ${nomeDe(f)}`} onClick={() => { onde.current = i; onRemove(f.id); }}><X {...traco} size={14} /></button>
          </span>
        )) : <span className={styles.vazio}>Nenhum filtro aplicado</span>}
      </div>
      <div className={styles.acoes}>
        {children}
        {addFilter ? <FilterMenu fields={addFilter.fields} active={filters} onSelect={addFilter.onAdd} label={addFilter.label} align={addFilter.align} /> : null}
        {onClearAll && filters.length ? <Button variant="ghost" size="sm" onClick={() => { onde.current = 0; onClearAll(); }}>Limpar tudo</Button> : null}
      </div>
      <span className={leitor.srOnly} role="status">{aviso}</span>
    </div>
  );
}

export default FilterToolbar;
