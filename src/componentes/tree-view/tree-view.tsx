"use client";

import { ChevronRight, FileText, Folder, FolderOpen } from "lucide-react";
import { useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { useValor } from "../../ganchos/useValor";
import { traco } from "../../pecas/icone";
import { usePorLetra } from "../../pecas/opcoes";
import styles from "./tree-view.module.css";

export interface TreeNode {
  id: string;
  label: string;
  children?: TreeNode[];
  /** No lugar do ícone de pasta ou de arquivo. */
  icon?: ReactNode;
}
export interface TreeViewProps {
  nodes: TreeNode[];
  defaultExpandedIds?: string[];
  expandedIds?: string[];
  onExpandedChange?: (expandedIds: string[]) => void;
  /** Clique, Enter ou Espaço. Uma pasta também abre ou fecha. */
  onSelect?: (node: TreeNode) => void;
  "aria-label"?: string;
}

interface Linha { no: TreeNode; nivel: number; pai: number; lugar: number; total: number; abre: boolean }
function planificar(nodes: TreeNode[], abertas: Set<string>, nivel = 0, pai = -1, saida: Linha[] = []): Linha[] {
  nodes.forEach((no, i) => {
    const abre = Boolean(no.children?.length), eu = saida.length;
    saida.push({ no, nivel, pai, lugar: i + 1, total: nodes.length, abre });
    if (abre && abertas.has(no.id)) planificar(no.children!, abertas, nivel + 1, eu, saida);
  });
  return saida;
}

export function TreeView({ nodes, defaultExpandedIds = [], expandedIds, onExpandedChange, onSelect, "aria-label": rotulo = "Árvore de arquivos" }: TreeViewProps) {
  const raiz = useRef<HTMLDivElement>(null), [abertas, mudar] = useValor(expandedIds, defaultExpandedIds, onExpandedChange), [escolhido, setEscolhido] = useState<string>(), [foco, setFoco] = useState<string>(), porLetra = usePorLetra();
  const conjunto = new Set(abertas), linhas = planificar(nodes, conjunto), atual = Math.max(0, linhas.findIndex(l => l.no.id === foco));
  const abrir = (ids: string[]) => mudar([...abertas, ...ids.filter(id => !conjunto.has(id))]), fechar = (id: string) => mudar(abertas.filter(a => a !== id));
  const focar = (i: number) => { const l = linhas[i]; if (!l) return; setFoco(l.no.id); (raiz.current!.children[i] as HTMLElement).focus(); };
  const usar = ({ no, abre }: Linha) => { setEscolhido(no.id); setFoco(no.id); onSelect?.(no); if (abre) { if (conjunto.has(no.id)) fechar(no.id); else abrir([no.id]); } };

  const teclar = (event: KeyboardEvent, i: number) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const l = linhas[i]!, aberta = conjunto.has(l.no.id), { key } = event;
    const fazer: (() => void) | undefined = {
      ArrowDown: () => focar(i + 1), ArrowUp: () => focar(i - 1), Home: () => focar(0), End: () => focar(linhas.length - 1),
      ArrowRight: () => { if (l.abre && !aberta) abrir([l.no.id]); else if (l.abre) focar(i + 1); },
      ArrowLeft: () => { if (l.abre && aberta) fechar(l.no.id); else focar(l.pai); },
      "*": () => { const irmas = linhas.filter(o => o.pai === l.pai && o.abre).map(o => o.no.id); if (irmas.some(id => !conjunto.has(id))) abrir(irmas); },
    }[key];
    if (fazer) { event.preventDefault(); fazer(); return; }
    const achada = porLetra(key, i, linhas.map(o => ({ label: o.no.label })));
    if (achada !== undefined) { event.preventDefault(); focar(achada); }
  };
  return (
    <div ref={raiz} className={styles.arvore} role="tree" aria-label={rotulo}>
      {linhas.map((l, i) => {
        const aberta = l.abre && conjunto.has(l.no.id), Icone = l.no.children ? aberta ? FolderOpen : Folder : FileText;
        return (
          <button
            key={l.no.id} type="button" role="treeitem" className={styles.item} style={{ "--_nivel": l.nivel } as CSSProperties} title={l.no.label} tabIndex={i === atual ? 0 : -1} data-filho={l.nivel ? "" : undefined}
            aria-level={l.nivel + 1} aria-posinset={l.lugar} aria-setsize={l.total} aria-expanded={l.abre ? aberta : undefined} aria-selected={l.no.id === escolhido} onClick={() => usar(l)} onFocus={() => setFoco(l.no.id)} onKeyDown={event => teclar(event, i)}
          >
            <span className={styles.seta} aria-hidden="true">{l.abre ? <ChevronRight {...traco} size={16} /> : null}</span>
            <span className={styles.icone} aria-hidden="true">{l.no.icon ?? <Icone {...traco} size={16} />}</span>
            <span className={styles.nome}>{l.no.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export default TreeView;
