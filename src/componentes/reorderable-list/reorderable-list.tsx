"use client";

import { GripVertical } from "lucide-react";
import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { useEsc } from "../../ganchos/useEsc";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";
import { deslizar } from "../../pecas/deslizar";
import { traco } from "../../pecas/icone";
import leitor from "../../pecas/so-leitor.module.css";
import styles from "./reorderable-list.module.css";

export type ReorderableItem = { id: string; title: string; detail?: string };

function mover<T>(lista: T[], de: number, para: number) { const nova = [...lista]; nova.splice(para, 0, ...nova.splice(de, 1)); return nova; }

export function ReorderableList({ items, onReorder, label = "Reordenar itens" }: { items: ReorderableItem[]; onReorder: (items: ReorderableItem[]) => void; label?: string }) {
  const lista = useRef<HTMLUListElement>(null), [aviso, setAviso] = useState("");
  // Enquanto se arrasta, a ordem é só daqui: quem usa a peça sabe dela ao soltar.
  const [arraste, setArraste] = useState<{ id: string; ordem: ReorderableItem[]; anda: number } | null>(null), inicio = useRef({ y: 0, topo: 0 }), lugares = useRef(new Map<string, number>());
  const naMao = useRef<HTMLLIElement | null>(null);
  const ordem = arraste?.ordem ?? items, linhas = () => [...lista.current!.children] as HTMLLIElement[];

  useIsoLayoutEffect(() => {
    const antes = lugares.current, agora = new Map(linhas().map(li => [li.dataset.id!, li.offsetTop]));
    // O que está na mão segue o ponteiro; os outros vão até o lugar novo.
    deslizar(linhas().filter(li => li.dataset.id !== arraste?.id).map(li => [li, (antes.get(li.dataset.id!) ?? li.offsetTop) - li.offsetTop]));
    lugares.current = agora;
  }, [ordem.map(i => i.id).join("\n")]);

  const pegar = (event: PointerEvent<HTMLButtonElement>, id: string) => {
    if (event.button) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    inicio.current = { y: event.clientY, topo: event.currentTarget.closest("li")!.offsetTop };
    setArraste({ id, ordem: items, anda: 0 });
  };
  const arrastar = (event: PointerEvent) => {
    if (!arraste) return;
    const todas = linhas(), i = arraste.ordem.findIndex(o => o.id === arraste.id), li = todas[i]!, topo = inicio.current.topo + event.clientY - inicio.current.y, meio = topo + li.offsetHeight / 2;
    // Troca quando o meio do que está na mão passa do meio do vizinho.
    let para = i;
    while (para > 0 && meio < todas[para - 1]!.offsetTop + todas[para - 1]!.offsetHeight / 2) para--;
    while (para === i || para > i) { const outra = todas[para + 1]; if (!outra || meio < outra.offsetTop + outra.offsetHeight / 2) break; para++; }
    setArraste({ ...arraste, ordem: para === i ? arraste.ordem : mover(arraste.ordem, i, para), anda: topo });
  };
  const contar = (nova: ReorderableItem[], id: string) => { const i = nova.findIndex(o => o.id === id); setAviso(`${nova[i]!.title}: posição ${i + 1} de ${nova.length}`); };
  const soltar = () => {
    if (!arraste) return;
    // Da mão até o lugar, o caminho também se vê.
    const li = naMao.current;
    if (li && arraste.anda) deslizar([[li, arraste.anda - li.offsetTop]]);
    if (arraste.ordem.some((o, i) => o.id !== items[i]?.id)) { onReorder(arraste.ordem); contar(arraste.ordem, arraste.id); }
    setArraste(null);
  };
  useEsc(arraste !== null, () => { setArraste(null); setAviso("Ordem mantida"); });
  const teclar = (event: KeyboardEvent, i: number) => {
    const para = { ArrowUp: i - 1, ArrowDown: i + 1, Home: 0, End: items.length - 1 }[event.key];
    if (para === undefined) return;
    event.preventDefault();
    if (para === i || para < 0 || para >= items.length) return;
    const nova = mover(items, i, para);
    onReorder(nova);
    contar(nova, items[i]!.id);
  };

  // Medido depois de a lista mudar: a troca de lugar muda de onde o deslocamento parte.
  useIsoLayoutEffect(() => { if (arraste?.anda && naMao.current) naMao.current.style.transform = `translateY(${arraste.anda - naMao.current.offsetTop}px)`; return () => { if (naMao.current) naMao.current.style.transform = ""; }; });
  return (
    <>
      <ul ref={lista} className={styles.lista} aria-label={label}>
        {ordem.map((item, i) => (
          <li key={item.id} ref={arraste?.id === item.id ? naMao : undefined} data-id={item.id} className={styles.item} data-pego={arraste?.id === item.id || undefined}>
            <button type="button" className={styles.alca} aria-label={`Reordenar ${item.title}. Posição ${i + 1} de ${ordem.length}. Use as setas.`} onPointerDown={event => pegar(event, item.id)} onPointerMove={arrastar} onPointerUp={soltar} onPointerCancel={() => setArraste(null)} onKeyDown={event => teclar(event, i)}><GripVertical {...traco} size={16} /></button>
            <span className={styles.texto}><strong>{item.title}</strong>{item.detail ? <small>{item.detail}</small> : null}</span>
          </li>
        ))}
      </ul>
      <span className={leitor.srOnly} role="status" aria-live="polite">{aviso}</span>
    </>
  );
}
