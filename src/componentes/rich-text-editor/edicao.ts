import { ehLista, linha, tamanho, texto, unir, type BlockType, type Linha, type Lugar, type Marca, type Selecao, type Trecho } from "./modelo";

/** O documento depois de uma edição, e onde o cursor fica. */
export interface Feito { linhas: Linha[]; sel: Selecao }

export function cortar(trechos: Trecho[], de: number, ate = Infinity): Trecho[] {
  let n = 0;
  return trechos.flatMap(t => { const a = Math.max(0, de - n), b = Math.min(t.t.length, ate - n); n += t.t.length; return b > a ? [{ ...t, t: t.t.slice(a, b) }] : []; });
}
const em = (l: number, onde: number): Selecao => ({ de: { l, em: onde }, ate: { l, em: onde } });
export const vazia = ({ de, ate }: Selecao) => de.l === ate.l && de.em === ate.em;
const trocar = (linhas: Linha[], de: number, quantas: number, ...novas: Linha[]) => [...linhas.slice(0, de), ...novas, ...linhas.slice(de + quantas)];

/** Troca o trecho escolhido pelas linhas dadas. Uma linha só entra no meio do texto; várias trazem o tipo delas. */
export function substituir(linhas: Linha[], { de, ate }: Selecao, novas: Linha[]): Feito {
  const a = linhas[de.l] ?? linha(), b = linhas[ate.l] ?? a, antes = cortar(a.trechos, 0, de.em), depois = cortar(b.trechos, ate.em), base = a.tipo === "hr" ? linha() : a;
  // Apagar tudo começa de novo, sem o título ou o item que estava em cima.
  if (!novas.length && !vazia({ de, ate }) && !de.l && !de.em && ate.l === linhas.length - 1 && !depois.length) return { linhas: [linha()], sel: em(0, 0) };
  const puro = (t: Trecho[], tipo: BlockType) => tipo === "pre" ? t.map(({ t }) => ({ t })) : t;
  if (novas.length <= 1 && novas[0]?.tipo !== "hr") {
    const unica = novas[0], recebe = unica && !antes.length && !depois.length && base.tipo === "p" ? { ...base, tipo: unica.tipo, nivel: unica.nivel } : base, meio = puro(unica?.trechos ?? [], recebe.tipo);
    return { linhas: trocar(linhas, de.l, ate.l - de.l + 1, { ...recebe, trechos: unir([...antes, ...meio, ...puro(depois, recebe.tipo)]) }), sel: em(de.l, de.em + tamanho(linha("p", meio))) };
  }
  if (base.tipo === "pre") return substituir(linhas, { de, ate }, [linha("p", [{ t: novas.map(texto).join("\n") }])]);
  const primeira = novas[0]!, ultima = novas.at(-1)!, saida: Linha[] = novas.slice(1, -1);
  if (!antes.length) saida.unshift(primeira);
  else if (primeira.tipo === "hr") saida.unshift({ ...base, trechos: antes }, primeira);
  else saida.unshift({ ...base, trechos: unir([...antes, ...primeira.trechos]) });
  if (novas.length > 1 && ultima.tipo !== "hr") saida.push({ ...ultima, trechos: unir([...ultima.trechos, ...depois]) });
  else { if (novas.length > 1) saida.push(ultima); saida.push(linha("p", depois)); }
  return { linhas: trocar(linhas, de.l, ate.l - de.l + 1, ...saida), sel: em(de.l + saida.length - 1, ultima.tipo === "hr" ? 0 : tamanho(ultima)) };
}

export const escrever = (linhas: Linha[], sel: Selecao, t: string, marca: Omit<Trecho, "t"> = {}): Feito => substituir(linhas, sel, [linha("p", [{ ...marca, t }])]);

export function enter(linhas: Linha[], sel: Selecao): Feito {
  if (!vazia(sel)) { const sem = substituir(linhas, sel, []); return enter(sem.linhas, sem.sel); }
  const { l, em: onde } = sel.de, atual = linhas[l] ?? linha(), t = texto(atual);
  if (atual.tipo === "hr") return { linhas: trocar(linhas, l + 1, 0, linha()), sel: em(l + 1, 0) };
  if (atual.tipo === "pre" || atual.tipo === "blockquote") {
    // Uma linha vazia no fim diz que o bloco acabou.
    if (onde === t.length && (t.endsWith("\n") || (!t && atual.tipo === "blockquote"))) {
      if (!t) return { linhas: trocar(linhas, l, 1, linha()), sel: em(l, 0) };
      return { linhas: trocar(linhas, l, 1, { ...atual, trechos: cortar(atual.trechos, 0, t.length - 1) }, linha()), sel: em(l + 1, 0) };
    }
    return escrever(linhas, sel, "\n");
  }
  if (ehLista(atual.tipo) && !t) return { linhas: trocar(linhas, l, 1, atual.nivel ? { ...atual, nivel: atual.nivel - 1 } : linha()), sel };
  const lista = ehLista(atual.tipo), antes = { ...atual, trechos: cortar(atual.trechos, 0, onde) }, depois = cortar(atual.trechos, onde);
  // Depois de um título vem texto. No começo dele, o que desce é o título.
  const nova = lista || (onde === 0 && t) ? { ...atual, trechos: depois } : linha("p", depois);
  return { linhas: trocar(linhas, l, 1, onde === 0 && t && !lista ? linha() : antes, nova), sel: em(l + 1, 0) };
}

/** Apagar para trás no começo de uma linha: primeiro ela perde o tipo, depois se junta à de cima. */
export function apagarAntes(linhas: Linha[], l: number): Feito | null {
  const atual = linhas[l], antes = linhas[l - 1];
  if (!atual) return null;
  if (ehLista(atual.tipo) && atual.nivel) return { linhas: trocar(linhas, l, 1, { ...atual, nivel: atual.nivel - 1 }), sel: em(l, 0) };
  if (atual.tipo !== "p") return { linhas: trocar(linhas, l, 1, linha("p", atual.trechos)), sel: em(l, 0) };
  if (!antes) return null;
  if (antes.tipo === "hr") return { linhas: trocar(linhas, l - 1, 1), sel: em(l - 1, 0) };
  return substituir(linhas, { de: { l: l - 1, em: tamanho(antes) }, ate: { l, em: 0 } }, []);
}
export function apagarDepois(linhas: Linha[], l: number): Feito | null {
  const atual = linhas[l], depois = linhas[l + 1];
  if (!atual || !depois) return null;
  if (depois.tipo === "hr") return { linhas: trocar(linhas, l + 1, 1), sel: em(l, tamanho(atual)) };
  return substituir(linhas, { de: { l, em: tamanho(atual) }, ate: { l: l + 1, em: 0 } }, []);
}

const recorte = (i: number, l: Linha, { de, ate }: Selecao): [number, number] => [i === de.l ? de.em : 0, i === ate.l ? ate.em : tamanho(l)];
const mapear = (linhas: Linha[], sel: Selecao, f: (t: Trecho) => Trecho) => linhas.map((l, i) => {
  if (i < sel.de.l || i > sel.ate.l || l.tipo === "pre" || l.tipo === "hr") return l;
  const [a, b] = recorte(i, l, sel);
  return { ...l, trechos: unir([...cortar(l.trechos, 0, a), ...cortar(l.trechos, a, b).map(f), ...cortar(l.trechos, b)]) };
});
const escolhidos = (linhas: Linha[], sel: Selecao) => linhas.slice(sel.de.l, sel.ate.l + 1).flatMap((l, i) => l.tipo === "pre" ? [] : cortar(l.trechos, ...recorte(i + sel.de.l, l, sel)));

/** A formatação que todo o trecho tem. Com o cursor parado, a do caractere de trás. */
export function formatacao(linhas: Linha[], sel: Selecao): Omit<Trecho, "t"> {
  const { l, em: onde } = sel.de, trechos = vazia(sel) ? cortar(linhas[l]?.trechos ?? [], onde ? onde - 1 : 0, onde || 1) : escolhidos(linhas, sel).filter(t => t.t.trim());
  const [primeiro] = trechos;
  if (!primeiro) return {};
  const todos = (m: Marca) => trechos.every(t => t[m]) || undefined;
  return { b: todos("b"), i: todos("i"), s: todos("s"), c: todos("c"), href: trechos.every(t => t.href === primeiro.href) ? primeiro.href : undefined };
}
export function marcar(linhas: Linha[], sel: Selecao, marca: Marca): Linha[] {
  const ligar = !formatacao(linhas, sel)[marca];
  return mapear(linhas, sel, t => { const { [marca]: _, ...resto } = t; return ligar ? { ...resto, [marca]: true } : resto; });
}
export const ligar = (linhas: Linha[], sel: Selecao, href: string | null): Linha[] => mapear(linhas, sel, ({ href: _, ...t }) => href ? { ...t, href } : t);
/** O link em que o cursor está, inteiro. */
export function linkEm(linhas: Linha[], { l, em: onde }: Lugar): Selecao | null {
  let n = 0;
  const trechos = linhas[l]?.trechos ?? [], i = trechos.findIndex(t => { n += t.t.length; return onde <= n && t.href; });
  if (i < 0 || onde < n - trechos[i]!.t.length) return null;
  let a = i, b = i;
  while (a > 0 && trechos[a - 1]!.href === trechos[i]!.href) a--;
  while (b < trechos.length - 1 && trechos[b + 1]!.href === trechos[i]!.href) b++;
  const soma = (ate: number) => trechos.slice(0, ate).reduce((s, t) => s + t.t.length, 0);
  return { de: { l, em: soma(a) }, ate: { l, em: soma(b + 1) } };
}

/** Muda o tipo das linhas escolhidas. Se todas já são dele, voltam a ser texto. */
export function tornar(linhas: Linha[], { de, ate }: Selecao, tipo: BlockType, alternar = true): Linha[] {
  const quais = linhas.slice(de.l, ate.l + 1), novo = alternar && quais.every(l => l.tipo === tipo) ? "p" : tipo;
  return linhas.map((l, i) => i < de.l || i > ate.l || l.tipo === "hr" ? l : { tipo: novo, nivel: ehLista(novo) && ehLista(l.tipo) ? l.nivel : 0, trechos: novo === "pre" ? unir(l.trechos.map(({ t }) => ({ t }))) : l.trechos });
}
/** Um item só entra um nível abaixo do que está em cima dele. */
export function recuar(linhas: Linha[], { de, ate }: Selecao, passo: 1 | -1): Linha[] {
  const novas = [...linhas];
  for (let i = de.l; i <= ate.l; i++) { const l = novas[i]!, antes = novas[i - 1]; if (ehLista(l.tipo)) novas[i] = { ...l, nivel: Math.max(0, Math.min(l.nivel + passo, antes && ehLista(antes.tipo) ? antes.nivel + 1 : 0)) }; }
  return novas;
}

const atalhos: [RegExp, BlockType][] = [[/^# $/, "h1"], [/^## $/, "h2"], [/^### $/, "h3"], [/^[-*+] $/, "ul"], [/^1[.)] $/, "ol"], [/^> $/, "blockquote"], [/^```$/, "pre"]];
const emVolta: [RegExp, Marca][] = [[/\*\*(?=\S)([^*]+?)(?<=\S)\*\*$/, "b"], [/(?<![\p{L}\p{N}_])__(?=\S)([^_]+?)(?<=\S)__$/u, "b"], [/~~(?=\S)([^~]+?)(?<=\S)~~$/, "s"], [/`([^`]+)`$/, "c"], [/(?<!\*)\*(?=[^\s*])([^*]+?)(?<=[^\s*])\*$/, "i"], [/(?<![\p{L}\p{N}_])_(?=[^\s_])([^_]+?)(?<=[^\s_])_$/u, "i"]];

/** O Markdown digitado vira formatação assim que se fecha. */
export function atalho(linhas: Linha[], { l, em: onde }: Lugar): Feito | null {
  const atual = linhas[l];
  if (!atual || atual.tipo === "pre" || atual.tipo === "hr") return null;
  const antes = texto(atual).slice(0, onde), bloco = atalhos.find(([r]) => r.test(antes))?.[1];
  if (bloco && (atual.tipo === "p" || (bloco[0] === "h" && atual.tipo[0] === "h"))) return { linhas: tornar(trocar(linhas, l, 1, { ...atual, trechos: cortar(atual.trechos, onde) }), em(l, 0), bloco, false), sel: em(l, 0) };
  if (antes === "---" && atual.tipo === "p") return { linhas: trocar(linhas, l, 1, linha("hr"), linha("p", cortar(atual.trechos, onde))), sel: em(l + 1, 0) };
  for (const [r, marca] of emVolta) {
    const m = r.exec(antes);
    // Dentro de um código, os sinais são o próprio texto.
    if (!m || cortar(atual.trechos, m.index, onde).some(t => t.c)) continue;
    const sinal = (m[0].length - m[1]!.length) / 2, a = m.index + sinal;
    const trechos = unir([...cortar(atual.trechos, 0, m.index), ...cortar(atual.trechos, a, onde - sinal).map(t => ({ ...t, [marca]: true })), ...cortar(atual.trechos, onde)]);
    return { linhas: trocar(linhas, l, 1, { ...atual, trechos }), sel: em(l, onde - sinal * 2) };
  }
  return null;
}
