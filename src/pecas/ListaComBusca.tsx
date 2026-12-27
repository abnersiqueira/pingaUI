"use client";

import { Check, ChevronDown, Search, X } from "lucide-react";
import type { InputHTMLAttributes, Key, ReactNode, Ref, RefObject } from "react";
import { opcaoDeLista, rola } from "./Ancorado";
import { traco } from "./icone";
import css from "./lista-com-busca.module.css";

/** Do painel, da linha de cima (a que cobre o campo) e das partes de uma opção. */
export const lista = css as Record<"painel" | "topo" | "seta" | "opcao" | "detalhe", string>;

interface BuscaProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "onChange"> {
  campo: RefObject<HTMLInputElement | null>;
  valor: string;
  aoMudar: (valor: string) => void;
  aoFechar: () => void;
  /** Nome do botão que fecha. */
  fechar: string;
}

/** A busca no lugar do campo fechado. Limpar e fechar ficam fora do Tab: apagar e Esc já fazem isso no teclado. */
export function Busca({ campo, valor, aoMudar, aoFechar, fechar, ...props }: BuscaProps) {
  return <div className={css.topo}>
    <Search {...traco} size={16} className={css.lupa} />
    <input {...props} ref={campo} className={css.busca} type="text" role="combobox" aria-expanded aria-autocomplete="list" value={valor} autoComplete="off" spellCheck={false} onChange={event => aoMudar(event.target.value)} />
    {valor && <button type="button" tabIndex={-1} className={css.botao} aria-label="Limpar busca" onPointerDown={event => event.preventDefault()} onClick={() => { aoMudar(""); campo.current?.focus(); }}><X {...traco} size={14} /></button>}
    <button type="button" tabIndex={-1} className={css.botao} aria-label={fechar} onClick={aoFechar}><ChevronDown {...traco} size={16} className={css.seta} /></button>
  </div>;
}

export interface OpcaoDeGrupo { key: Key; id: string; selecionada: boolean; ativa: boolean; disabled?: boolean; conteudo: ReactNode; aoApontar: () => void; aoEscolher: () => void }
interface GruposProps {
  id: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  rolagem: Ref<HTMLDivElement>;
  grupos: { key: string; label?: string; opcoes: OpcaoDeGrupo[] }[];
  vazio: ReactNode;
}

/** A lista de opções, com ou sem grupos, na parte que rola. */
export function Grupos({ id, rolagem, grupos, vazio, ...nomes }: GruposProps) {
  return <div ref={rolagem} className={`${rola} ${css.rolagem}`}>
    <div {...nomes} id={id} role="listbox">
      {grupos.map(({ key, label, opcoes }) => <div key={key} role={label ? "group" : "presentation"} aria-labelledby={label ? `${id}-${key}` : undefined} className={css.grupo}>
        {label && <div id={`${id}-${key}`} className={css.nome} role="presentation">{label}</div>}
        {opcoes.map(o => <div key={o.key} id={o.id} role="option" aria-selected={o.selecionada} aria-disabled={o.disabled || undefined} data-active={o.ativa || undefined} className={`${opcaoDeLista} ${css.opcao}`}
          onPointerMove={event => { if (event.pointerType === "mouse" && !o.disabled && !o.ativa) o.aoApontar(); }}
          onPointerDown={event => event.preventDefault()} onClick={o.aoEscolher}>
          {o.conteudo}
          <Check {...traco} size={16} className={css.marca} />
        </div>)}
      </div>)}
      {grupos.every(g => !g.opcoes.length) && <p className={css.vazio}>{vazio}</p>}
    </div>
  </div>;
}
