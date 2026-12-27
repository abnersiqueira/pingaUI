import { lerEndereco, type Endereco } from "./enderecos";
import { decifrar, limpar } from "./limpar";
import { medida } from "./medida";

/** Como o texto acaba: ainda chegando, parado no meio (caiu, foi cancelado, cortado) ou completo. */
export type Fim = "chegando" | "parado" | "pronto";
export type Refs = ReadonlyMap<string, string>;
export type No =
  | string
  | { tipo: "forte" | "enfase" | "riscado"; nos: No[] }
  | { tipo: "codigo"; texto: string }
  | { tipo: "quebra" }
  | { tipo: "link"; endereco: Endereco; nos: No[] }
  | { tipo: "citacao"; id: string; texto: string }
  | { tipo: "imagem"; endereco: Endereco | null; texto: string };

interface Quadro { marca: string; nos: No[]; /** Abriu junto com o de baixo, em `***`. */ junto?: boolean }

// Tetos: um texto hostil não pode empilhar nem procurar sem fim.
const FUNDO = 24, ESPERA = 160;
const ESPACO = /\s/, LETRA = /[\p{L}\p{N}]/u, PONTO = /[\p{P}\p{S}]/u, ABERTURA = /["'“‘«([{`]/, DIGITO = /\d/, ESCAPAVEL = /[!-/:-@[-`{-~]/;
const COMUM = /[^\\\n`<[!hw*_~]+/iy;
const DESTINO = /\(\s*(?:<([^<>\n]{0,2000})>|((?:\\.|[^\s()\\]|\((?:\\.|[^\s()\\]){0,500}\)){0,2000}))(?:\s+(?:"[^"]{0,500}"|'[^']{0,500}'))?\s*\)/y;
const DESTINO_ABERTO = /\([^)\n]{0,2000}$/y, ROTULO = /\[([^\][]{0,999})\]/y;
const ENDERECO_MARCADO = /<([a-z][a-z\d+.-]{1,31}:[^\s<>]{0,2000})>/iy, QUEBRA = /<br\s{0,9}\/?>/iy, HTML = /<(?:!--[^]{0,2000}?-->|\/?[a-z][^<>]{0,2000}>)/iy;
const ENDERECO_SOLTO = /(?:https?:\/\/|www\.)[^\s<>*`|[\]]{1,2000}/iy, HTML_ABERTO = /<[a-z/!][^<>\s]{0,200}$/iy;

const em = (regra: RegExp, texto: string, i: number) => { regra.lastIndex = i; return regra.exec(texto); };
export const chaveDeRef = (rotulo: string) => rotulo.trim().toLowerCase().replace(/\s+/g, " ");
export const plano = (nos: No[]): string => nos.map(no => typeof no === "string" ? no : "nos" in no ? plano(no.nos) : "texto" in no ? no.texto : " ").join("");

/** Para cada sequência de crases, onde começa a próxima do mesmo tamanho. Uma passada só. */
function paresDeCrases(texto: string) {
  const pares = new Map<number, number>(), proxima = new Map<number, number>();
  if (texto.includes("`")) for (const m of [...texto.matchAll(/`+/g)].reverse()) {
    const fecha = proxima.get(m[0].length);
    if (fecha !== undefined) pares.set(m.index, fecha);
    proxima.set(m[0].length, m.index);
  }
  return pares;
}
/** Para cada `[`, o seu `]`, sem contar o que está em código ou depois de barra. */
function paresDeColchetes(texto: string, crases: Map<number, number>) {
  const pares = new Map<number, number>(), abertos: number[] = [];
  if (texto.includes("]")) for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    medida.passos++;
    if (c === "\\") i++;
    else if (c === "`") { i = crases.get(i) ?? i; while (texto[i + 1] === "`") i++; }
    else if (c === "[") abertos.push(i);
    else if (c === "]" && abertos.length) pares.set(abertos.pop()!, i);
  }
  return pares;
}

/**
 * Lê negrito, código, links e o resto de uma linha. Só sai daqui texto limpo e endereço conferido.
 * Enquanto o texto chega, a marca que abriu já vale e a que ainda não dá para entender espera: `**` não pisca na tela.
 */
export function lerLinha(texto: string, fim: Fim = "pronto", refs?: Refs, dentroDeLink = false): No[] {
  // Meio `&amp;`, meio emoji, uma barra ou um `!` no fim ainda podem virar outra coisa.
  if (fim === "chegando") texto = texto.replace(/(?:&#?[a-z\d]{0,8}|[\ud800-\udbff]|\\|!)$/i, "");
  const n = texto.length, partido = fim !== "pronto", crases = paresDeCrases(texto), colchetes = paresDeColchetes(texto, crases);
  const pilha: Quadro[] = [{ marca: "", nos: [] }];
  let solto = "", i = 0;
  const topo = () => pilha[pilha.length - 1]!;
  const soltar = () => { if (solto) { const limpo = limpar(decifrar(solto)); if (limpo) topo().nos.push(limpo); solto = ""; } };
  const por = (...nos: No[]) => { soltar(); topo().nos.push(...nos); };
  const fechar = () => { soltar(); const { marca, nos } = pilha.pop()!; if (nos.length) topo().nos.push({ tipo: marca[0] === "~" ? "riscado" : marca[1] ? "forte" : "enfase", nos }); };
  /** O quadro de cima não fechou: a marca volta a ser texto. */
  const desfazer = () => { soltar(); const { marca, nos } = pilha.pop()!; topo().nos.push(marca); for (const no of nos) topo().nos.push(no); };

  while (i < n) {
    let m = em(COMUM, texto, i);
    if (m) { solto += m[0]; i += m[0].length; medida.passos += m[0].length; continue; }
    const c = texto[i]!;
    medida.passos++;

    if (c === "\\" && i + 1 < n) {
      const seguinte = texto[i + 1]!;
      if (seguinte === "\n") { por({ tipo: "quebra" }); i += 2; continue; }
      if (ESCAPAVEL.test(seguinte)) { if (seguinte === "&") por("&"); else solto += seguinte; i += 2; continue; }
    } else if (c === "\n") {
      const quebra = solto.endsWith("  ");
      solto = solto.trimEnd();
      if (quebra) por({ tipo: "quebra" }); else solto += "\n";
      i++; continue;
    } else if (c === "`") {
      let e = i;
      while (texto[e] === "`") e++;
      const fecha = crases.get(i);
      if (fecha !== undefined || partido) {
        let codigo = (fecha === undefined ? texto.slice(e).replace(/`{1,9}$/, "") : texto.slice(e, fecha)).replace(/\n/g, " ");
        if (codigo.trim() && codigo.startsWith(" ") && codigo.endsWith(" ")) codigo = codigo.slice(1, -1);
        if (codigo) por({ tipo: "codigo", texto: limpar(codigo) });
        i = fecha === undefined ? n : fecha + e - i;
      } else { solto += texto.slice(i, e); i = e; }
      continue;
    } else if (c === "<") {
      if ((m = em(QUEBRA, texto, i))) por({ tipo: "quebra" });
      else if ((m = em(ENDERECO_MARCADO, texto, i))) { const endereco = lerEndereco(m[1]!), nome = limpar(m[1]!); por(endereco && !dentroDeLink ? { tipo: "link", endereco, nos: [nome] } : nome); }
      // Qualquer outro HTML é só texto, à vista de quem lê.
      else if ((m = em(HTML, texto, i))) por(limpar(m[0]));
      else if (fim === "chegando" && em(HTML_ABERTO, texto, i)) break;
      if (m) { i += m[0].length; continue; }
    } else if (c === "[" || (c === "!" && texto[i + 1] === "[")) {
      const imagem = c === "!", abre = imagem ? i + 1 : i, fecha = colchetes.get(abre);
      if (fecha === undefined) {
        if (partido && n - abre <= ESPERA && !texto.includes("\n", abre)) { if (fim === "chegando") break; i = abre + 1; continue; }
      } else if (imagem || !dentroDeLink) {
        const rotulo = texto.slice(abre + 1, fecha);
        let destino: string | undefined, depois = fecha + 1;
        if ((m = em(DESTINO, texto, depois))) { destino = (m[1] ?? m[2] ?? "").replace(/\\([!-/:-@[-`{-~])/g, "$1"); depois += m[0].length; }
        else if (partido && em(DESTINO_ABERTO, texto, depois)) { if (fim === "parado" && !imagem) por(...lerLinha(rotulo, "pronto", refs, true)); break; }
        else if (fim === "chegando" && depois === n) break;
        else {
          m = em(ROTULO, texto, depois);
          destino = refs?.get(chaveDeRef(m?.[1] || rotulo));
          if (destino !== undefined) depois += m?.[0].length ?? 0;
        }
        if (destino !== undefined) {
          if (imagem) por({ tipo: "imagem", endereco: lerEndereco(destino), texto: limpar(decifrar(rotulo)) });
          else if (destino.startsWith("#fonte-")) por({ tipo: "citacao", id: destino.slice(7), texto: limpar(decifrar(rotulo)) });
          else {
            const endereco = lerEndereco(destino), nos = lerLinha(rotulo, "pronto", refs, true);
            if (!endereco) por(...nos);
            else por({ tipo: "link", endereco, nos: plano(nos).trim() || nos.some(no => typeof no !== "string") ? nos : [endereco.host] });
          }
          i = depois; continue;
        }
      }
      solto += imagem ? "![" : "["; i = abre + 1; continue;
    } else if (!dentroDeLink && /[hw]/i.test(c) && !LETRA.test(texto[i - 1] ?? " ") && (m = em(ENDERECO_SOLTO, texto, i))) {
      // O ponto final e o parêntese que fecha a frase ficam fora do endereço.
      let e = i + m[0].length, sobra = m[0].split(")").length - m[0].split("(").length;
      for (; e > i; e--) { const u = texto[e - 1]!; if (u === ")" && sobra > 0) sobra--; else if (!/[?!.,:;_~'"]/.test(u)) break; }
      const nu = texto.slice(i, e), endereco = lerEndereco(/^w/i.test(nu) ? `https://${nu}` : nu);
      // Cortado no meio, o endereço levaria a outro lugar.
      por(endereco && !(partido && e === n) ? { tipo: "link", endereco, nos: [limpar(nu)] } : limpar(nu));
      i = e; continue;
    } else if (c === "*" || c === "_" || c === "~") {
      let e = i;
      while (texto[e] === c) e++;
      const antes = texto[i - 1] ?? " ", depois = texto[e] ?? " ", corrida = e - i;
      let k = corrida;
      // "~5%" é "cerca de 5%": só `~~` risca. "2*3" e "2**3" são contas.
      const mudo = (c === "~" && k !== 2) || (DIGITO.test(antes) && DIGITO.test(depois)) || (c === "_" && LETRA.test(antes) && LETRA.test(depois));
      if (mudo) { if (!(fim === "chegando" && e === n)) solto += texto.slice(i, e); i = e; continue; }
      const espacoAntes = ESPACO.test(antes), letraDepois = LETRA.test(depois);
      // `**texto **` e `**Nota:**texto` não fecham pela regra do CommonMark, mas são erros comuns da IA, e a intenção é clara.
      while (k && !(c === "_" && letraDepois)) {
        let q = k === 2 && !(espacoAntes && letraDepois) ? pilha.findLastIndex(x => x.marca === c + c) : -1;
        if (q < 0 && !espacoAntes) q = pilha.findLastIndex(x => x.marca[0] === c && x.marca.length <= k);
        if (q < 0) break;
        // `***a** b*` abriu os dois de uma vez: a ordem só se sabe agora.
        if (k === 2 && q === pilha.length - 2 && topo().junto) { pilha[q]!.marca = c; topo().marca = c + c; q++; }
        while (pilha.length - 1 > q) desfazer();
        k -= topo().marca.length;
        fechar();
      }
      if (k && e === n && partido) { i = e; continue; }
      const gruda = LETRA.test(antes) && (c === "_" || (PONTO.test(depois) && !(k > 1 && ABERTURA.test(depois))));
      if (k === corrida && !ESPACO.test(depois) && !gruda && pilha.length < FUNDO) {
        soltar();
        if (k !== 1) pilha.push({ marca: c + c, nos: [] });
        if (k === 1 || k === 3) pilha.push({ marca: c, nos: [], junto: k === 3 });
      } else solto += c.repeat(k);
      i = e; continue;
    }
    solto += c; i++;
  }
  // Negrito e riscado sem fim valem até o fim do bloco, sempre: é o que já estava na tela. Um `*` só volta a ser asterisco, como em nota de rodapé.
  while (pilha.length > 1) { if (partido || topo().marca[1]) fechar(); else desfazer(); }
  soltar();
  return topo().nos;
}
