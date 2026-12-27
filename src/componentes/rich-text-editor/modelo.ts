/** O documento é uma lista de linhas. Um item de lista é uma linha com nível, e não uma árvore: assim toda edição é igual em qualquer bloco. */
export type BlockType = "p" | "h1" | "h2" | "h3" | "ul" | "ol" | "blockquote" | "pre" | "hr";
export type Marca = "b" | "i" | "s" | "c";
export interface Trecho { t: string; b?: true; i?: true; s?: true; c?: true; href?: string }
export interface Linha { tipo: BlockType; nivel: number; trechos: Trecho[] }
export interface Lugar { l: number; em: number }
export interface Selecao { de: Lugar; ate: Lugar }

export const texto = (l: Linha) => l.trechos.map(t => t.t).join("");
export const tamanho = (l: Linha) => l.trechos.reduce((n, t) => n + t.t.length, 0);
export const ehLista = (t: BlockType) => t === "ul" || t === "ol";
export const linha = (tipo: BlockType = "p", trechos: Trecho[] = [], nivel = 0): Linha => ({ tipo, nivel, trechos });

const iguais = (a: Trecho, b: Trecho) => a.b === b.b && a.i === b.i && a.s === b.s && a.c === b.c && a.href === b.href;
/** Une os vizinhos com a mesma formatação e larga os vazios. */
export function unir(trechos: Trecho[]): Trecho[] {
  const saida: Trecho[] = [];
  for (const t of trechos) { const ultimo = saida.at(-1); if (!t.t) continue; if (ultimo && iguais(ultimo, t)) saida[saida.length - 1] = { ...ultimo, t: ultimo.t + t.t }; else saida.push(t); }
  return saida;
}

/** Completa o que a pessoa escreveu como endereço. Vazio quando ele não pode virar link, como em `javascript:`. */
export function normalizeUrl(input: string): string {
  // eslint-disable-next-line no-control-regex
  const url = input.trim(), liso = url.replace(/[\u0000-\u0020]/g, ""), esquema = /^([a-z][a-z\d+.-]*):/i.exec(liso)?.[1]?.toLowerCase();
  if (!liso) return "";
  if (esquema && /^(https?|mailto|tel)$/.test(esquema)) return url;
  // "localhost:3000" também tem dois-pontos.
  if (esquema && !/^[\w.-]+:\d+(\/|$)/.test(liso)) return "";
  if (/^[/#?]/.test(liso)) return url;
  return /^[^\s@/]+@[^\s@/]+$/.test(liso) ? `mailto:${url}` : `https://${url}`;
}

const blocos: Record<string, BlockType> = { P: "p", H1: "h1", H2: "h2", H3: "h3", H4: "h3", H5: "h3", H6: "h3", BLOCKQUOTE: "blockquote", PRE: "pre" };
const caixas = new Set("ADDRESS ARTICLE ASIDE BODY DD DIV DL DT FIELDSET FIGCAPTION FIGURE FOOTER FORM HEADER MAIN NAV SECTION TABLE TBODY TFOOT THEAD TR UL OL".split(" "));
const fora = new Set("SCRIPT STYLE TEMPLATE HEAD TITLE META LINK NOSCRIPT IFRAME OBJECT SVG MATH BUTTON SELECT TEXTAREA INPUT VIDEO AUDIO CANVAS IMG".split(" "));
const marcas: Record<string, Marca> = { B: "b", STRONG: "b", I: "i", EM: "i", S: "s", DEL: "s", STRIKE: "s", CODE: "c", KBD: "c", TT: "c", SAMP: "c" };

/**
 * Lê um pedaço da página como linhas. Só passa o que este modelo conhece, e é isso que limpa o que vem de fora.
 * `fiel`: é o próprio editor, em que todo espaço conta. `pontos`: lugares da página para traduzir.
 */
export function ler(raiz: Node, { fiel = false, pontos = [] }: { fiel?: boolean; pontos?: { node: Node; offset: number }[] } = {}): { linhas: Linha[]; lugares: Lugar[] } {
  const linhas: Linha[] = [], lugares: Lugar[] = [];
  let atual: Linha | null = null, quebrou = false;
  interface Onde { tipo: BlockType; nivel: number; marca: Omit<Trecho, "t"> }

  const fechar = () => {
    if (!atual) return;
    // O <br> do fim só dá altura à linha.
    const ultimo = atual.trechos.at(-1);
    if (quebrou && ultimo) ultimo.t = ultimo.t.slice(0, -1);
    if (!fiel && atual.tipo !== "pre") {
      const [primeiro] = atual.trechos, fim = atual.trechos.at(-1);
      if (primeiro) primeiro.t = primeiro.t.trimStart();
      if (fim) fim.t = fim.t.trimEnd();
    }
    atual.trechos = unir(atual.trechos);
    atual = null;
    quebrou = false;
  };
  const garantir = ({ tipo, nivel }: Onde) => { if (!atual) linhas.push(atual = linha(tipo, [], nivel)); return atual; };
  const anotar = (i: number, mais = 0) => { lugares[i] = atual ? { l: linhas.length - 1, em: tamanho(atual) + mais } : { l: linhas.length, em: mais }; };

  const visitar = (no: Node, onde: Onde) => {
    if (no.nodeType === 3) {
      const cru = (no as Text).data, t = fiel || onde.tipo === "pre" ? cru : cru.replace(/[ \t\r\n\f]+/g, " ");
      pontos.forEach((p, i) => { if (p.node === no) anotar(i, p.offset); });
      if (!t || (!atual && !fiel && onde.tipo !== "pre" && !t.trim())) return;
      const l = garantir(onde), antes = texto(l);
      l.trechos.push({ ...onde.marca, t: !fiel && onde.tipo !== "pre" && /(^|\s)$/.test(antes) ? t.trimStart() : t });
      quebrou = false;
      return;
    }
    if (no.nodeType !== 1 && no.nodeType !== 11) return;
    const el = no as HTMLElement, nome = el.nodeName.toUpperCase();
    if (fora.has(nome)) return;
    if (nome === "BR") { garantir(onde).trechos.push({ ...onde.marca, t: "\n" }); quebrou = true; return; }
    if (nome === "HR") { fechar(); pontos.forEach((p, i) => { if (p.node === no) anotar(i); }); linhas.push(linha("hr")); return; }
    const tipo = nome === "LI" ? (el.parentElement?.nodeName === "OL" ? "ol" : "ul") : blocos[nome], bloco = tipo !== undefined || caixas.has(nome), antes = linhas.length;
    if (bloco) fechar();
    const dentro: Onde = { ...onde, marca: { ...onde.marca } };
    // Um parágrafo dentro de um item ou de uma citação continua sendo parte dele.
    if (tipo && !(tipo === "p" && onde.tipo !== "p")) dentro.tipo = tipo;
    if (nome === "UL" || nome === "OL") dentro.nivel = onde.nivel + 1;
    if (nome === "LI") dentro.nivel = Math.max(0, onde.nivel);
    const marca = marcas[nome], estilo = el.style as CSSStyleDeclaration | undefined;
    if (onde.tipo === "pre" || tipo === "pre") dentro.marca = {};
    else {
      if (marca) dentro.marca[marca] = true;
      // O Google Docs envolve tudo em um <b> com peso normal, e escreve o negrito como estilo.
      const peso = estilo?.fontWeight;
      if (peso && !tipo) { if (peso === "bold" || peso === "bolder" || Number(peso) >= 600) dentro.marca.b = true; else delete dentro.marca.b; }
      if (estilo?.fontStyle === "italic") dentro.marca.i = true;
      if (estilo?.textDecoration?.includes("line-through") || estilo?.textDecorationLine?.includes("line-through")) dentro.marca.s = true;
      if (nome === "A") { const href = normalizeUrl(el.getAttribute("href") ?? ""); if (href) dentro.marca.href = href; }
    }
    // As células de uma linha de tabela ficam na mesma linha de texto.
    if ((nome === "TD" || nome === "TH") && atual) (atual as Linha).trechos.push({ t: " " });
    let i = 0;
    for (const filho of el.childNodes) { pontos.forEach((p, k) => { if (p.node === no && p.offset === i) anotar(k); }); visitar(filho, dentro); i++; }
    pontos.forEach((p, k) => { if (p.node === no && p.offset >= i) anotar(k); });
    if (!bloco) return;
    if (tipo && !atual && linhas.length === antes) garantir(dentro);
    fechar();
  };
  visitar(raiz, { tipo: "p", nivel: -1, marca: {} });
  fechar();
  for (const l of linhas) if (!ehLista(l.tipo)) l.nivel = 0;
  return { linhas, lugares: lugares.map(p => caber(linhas, p)) };
}

/** O lugar existente mais perto. */
export function caber(linhas: Linha[], { l, em }: Lugar): Lugar {
  if (!linhas.length) return { l: 0, em: 0 };
  if (l >= linhas.length) return { l: linhas.length - 1, em: tamanho(linhas.at(-1)!) };
  return { l, em: Math.min(em, tamanho(linhas[l]!)) };
}

const escapes: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
const escapar = (t: string) => t.replace(/[&<>"]/g, c => escapes[c]!);
const etiquetas: [Marca, string][] = [["c", "code"], ["s", "s"], ["i", "em"], ["b", "strong"]];

function miolo(l: Linha, tela: boolean): string {
  if (l.tipo === "pre") { const t = escapar(texto(l)); return t + (tela && (!t || t.endsWith("\n")) ? "<br>" : ""); }
  let saida = "", aberto: string | undefined;
  for (const t of l.trechos) {
    if (t.href !== aberto) { if (aberto) saida += "</a>"; if (t.href) saida += `<a href="${escapar(t.href)}">`; aberto = t.href; }
    saida += etiquetas.reduce((dentro, [m, nome]) => t[m] ? `<${nome}>${dentro}</${nome}>` : dentro, escapar(t.t).replace(/\n/g, "<br>"));
  }
  if (aberto) saida += "</a>";
  return !saida || texto(l).endsWith("\n") ? `${saida}<br>` : saida;
}

/** As linhas como HTML. `tela`: para o editor, em que uma última linha vazia precisa de altura. */
export function desenhar(linhas: Linha[], tela = false): string {
  let i = 0;
  const lista = (nivel: number): string => {
    const tipo = linhas[i]!.tipo;
    let saida = `<${tipo}>`;
    while (i < linhas.length && ehLista(linhas[i]!.tipo) && linhas[i]!.nivel >= nivel && linhas[i]!.tipo === tipo) {
      saida += `<li>${miolo(linhas[i++]!, tela)}`;
      while (i < linhas.length && ehLista(linhas[i]!.tipo) && linhas[i]!.nivel > nivel) saida += lista(nivel + 1);
      saida += "</li>";
    }
    return `${saida}</${tipo}>`;
  };
  let html = "";
  while (i < linhas.length) {
    const l = linhas[i]!;
    if (ehLista(l.tipo)) html += lista(0); else { html += l.tipo === "hr" ? "<hr>" : `<${l.tipo}>${miolo(l, tela)}</${l.tipo}>`; i++; }
  }
  return html;
}

export function lerHtml(html: string): Linha[] {
  // No servidor não há como ler HTML com segurança: vira texto.
  if (typeof DOMParser === "undefined") return [linha("p", unir([{ t: html.replace(/<[^>]*>/g, "") }]))];
  return ler(new DOMParser().parseFromString(html, "text/html").body).linhas;
}
/** Só o que o editor sabe escrever: parágrafos, títulos, listas, citação, código, negrito, itálico, riscado e links seguros. */
export const sanitizeHtml = (html: string): string => desenhar(lerHtml(html));
