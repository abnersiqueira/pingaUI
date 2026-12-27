import { useEffect, useState, type RefObject } from "react";
import { flushSync } from "react-dom";
import { useEvento } from "../../ganchos/useEvento";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";

/** Larguras, em px. `fixo` é a barra só com a contagem; `mais` e `acoes` são os dois nomes do menu. */
export interface Medidas { fixo: number; todos?: number; comuns: number[]; perigos: number[]; mais: number; acoes: number; risco: number; vao: number }
export interface Cabem { comuns: number; perigos: number; todos: boolean }
const MAXIMO = 4;

/** Da barra mais cheia à mais vazia, a primeira que cabe. "Selecionar os 340" cede o lugar antes das duas primeiras ações; a de perigo só fica à vista com companhia. */
export function distribuir({ fixo, todos, comuns, perigos, mais, acoes, risco, vao }: Medidas, livre: number): Cabem {
  const total = comuns.length + perigos.length, maximo = Math.min(MAXIMO, total), minimo = Math.min(2, total);
  const opcoes: [number, boolean][] = [];
  if (todos !== undefined) for (let k = maximo; k >= minimo; k--) opcoes.push([k, true]);
  for (let k = todos !== undefined ? minimo : maximo; k >= 0; k--) opcoes.push([k, false]);
  const soma = (larguras: number[]) => larguras.reduce((s, l) => s + l + vao, 0);
  let ultima!: Cabem;
  for (const [k, comTodos] of opcoes) {
    const tudo = k === total, c = tudo ? comuns.length : Math.min(comuns.length, k - (k > 2 && perigos.length ? 1 : 0)), p = k - c;
    ultima = { comuns: c, perigos: p, todos: comTodos };
    const largura = fixo + (comTodos ? todos! + vao : 0) + (total ? risco + vao : 0) + soma(comuns.slice(0, c)) + (tudo ? 0 : (k ? mais : acoes) + vao) + (p && (c || !tudo) ? risco + vao : 0) + soma(perigos.slice(0, p));
    if (largura <= livre) break;
  }
  return ultima;
}

/** Mede numa cópia escondida e decide antes de pintar: nada aparece para sumir em seguida. */
export function useCaber(trilho: RefObject<HTMLElement | null>, copia: RefObject<HTMLElement | null>, ligado: boolean, chave: string) {
  const [cabem, setCabem] = useState<Cabem | null>(null);
  const medir = useEvento(() => {
    const no = copia.current;
    if (!no || !trilho.current) return;
    const lado = (nome: string) => [...no.querySelectorAll<HTMLElement>(`[data-m="${nome}"]`)].map(el => el.offsetWidth);
    const [fixo = 0] = lado("fixo"), [todos] = lado("todos"), [mais = 0] = lado("mais"), [acoes = 0] = lado("acoes"), [risco = 0] = lado("risco");
    const s = getComputedStyle(trilho.current), livre = trilho.current.clientWidth - (parseFloat(s.paddingLeft) || 0) - (parseFloat(s.paddingRight) || 0);
    // 2 px de sobra para os arredondamentos.
    const novo = distribuir({ fixo, todos, comuns: lado("comum"), perigos: lado("perigo"), mais, acoes, risco, vao: parseFloat(getComputedStyle(no).columnGap) || 0 }, livre - 2);
    if (novo.comuns !== cabem?.comuns || novo.perigos !== cabem.perigos || novo.todos !== cabem.todos) setCabem(novo);
  });
  useIsoLayoutEffect(() => { if (ligado) medir(); }, [ligado, chave, medir]);
  useEffect(() => {
    if (!ligado) return;
    // O observador avisa depois do layout e antes da pintura.
    const olho = new ResizeObserver(() => flushSync(medir));
    for (const no of [trilho.current, copia.current]) if (no) olho.observe(no);
    return () => olho.disconnect();
  }, [ligado, medir, trilho, copia]);
  return cabem;
}
