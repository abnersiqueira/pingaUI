"use client";

import { Check, SmilePlus, X, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { juntar } from "../../pecas/aparencia";
import { traco } from "../../pecas/icone";
import { Numero } from "../../pecas/Numero";
import toque from "../../pecas/toque.module.css";
import { Popover, PopoverContent, PopoverTrigger } from "../popover/popover";
import styles from "./reactions.module.css";

export interface ReactionOption {
  id: string;
  label: string;
  icon: LucideIcon;
}
export interface Reaction {
  id: string;
  count: number;
  /** Se quem está usando já reagiu assim. */
  reacted: boolean;
}
export interface ReactionsProps {
  options: ReactionOption[];
  value?: Reaction[];
  defaultValue?: Reaction[];
  onValueChange?: (next: Reaction[], change: { id: string; reacted: boolean }) => void;
  label?: string;
  className?: string;
}

/** Soma ou tira a reação de quem usa. Sem ninguém, ela sai da lista. */
function alternar(lista: Reaction[], id: string) {
  const atual = lista.find(r => r.id === id);
  if (!atual) return [...lista, { id, count: 1, reacted: true }];
  return lista.map(r => (r.id === id ? { ...r, reacted: !r.reacted, count: r.count + (r.reacted ? -1 : 1) } : r)).filter(r => r.count > 0);
}

export function Reactions({ options, value, defaultValue = [], onValueChange, label = "Reações", className }: ReactionsProps) {
  const [propria, setPropria] = useState(defaultValue), [aberto, setAberto] = useState(false), [vista, setVista] = useState("");
  const lista = value ?? propria, minha = (id: string) => lista.some(r => r.id === id && r.reacted);
  const reagir = (id: string) => {
    const nova = alternar(lista, id);
    setPropria(nova);
    onValueChange?.(nova, { id, reacted: nova.some(r => r.id === id && r.reacted) });
  };
  const mostrada = options.find(o => o.id === vista) ?? options[0];
  return (
    <div role="group" aria-label={label} className={juntar(styles.reacoes, className)}>
      <Popover open={aberto} onOpenChange={abre => { setAberto(abre); setVista(""); }}>
        <PopoverTrigger className={`${toque.toque} ${styles.ficha} ${styles.mais}`} aria-label="Adicionar reação">{aberto ? <X size={16} {...traco} /> : <SmilePlus size={16} {...traco} />}</PopoverTrigger>
        <PopoverContent side="top" align="center" aria-label="Escolher reação" className={styles.painel}>
          <div className={styles.opcoes}>
            {options.map(({ id, label: nome, icon: Icone }) => (
              <button key={id} type="button" className={`${toque.toque} ${styles.opcao}`} aria-label={nome} aria-pressed={minha(id)} onPointerEnter={() => setVista(id)} onFocus={() => setVista(id)} onClick={() => { reagir(id); setAberto(false); }}><Icone size={20} {...traco} /></button>
            ))}
          </div>
          {mostrada ? <div className={styles.nome} aria-hidden="true">{minha(mostrada.id) ? <Check size={12} {...traco} /> : null}{mostrada.label}</div> : null}
        </PopoverContent>
      </Popover>
      {lista.map(r => {
        const opcao = options.find(o => o.id === r.id);
        if (!opcao) return null;
        return <button key={r.id} type="button" className={`${toque.toque} ${styles.ficha}`} aria-label={`${opcao.label}, ${r.count}`} aria-pressed={r.reacted} title={opcao.label} onClick={() => reagir(r.id)}><opcao.icon size={16} {...traco} /><Numero texto={r.count.toLocaleString("pt-BR")} valor={r.count} /></button>;
      })}
    </div>
  );
}

export default Reactions;
