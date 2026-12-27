import { chaveDeRef, type Fim, type Refs } from "./linha";
import { limpar } from "./limpar";
import { medida } from "./medida";

export type Alinhamento = "left" | "center" | "right" | undefined;
export interface Trecho { texto: string; fim: Fim }
export interface Item { chave: number; feito: boolean | undefined; blocos: Bloco[] }
/** `cheia`: a linha terminou, e nenhuma célula cresce mais. */
export interface Fila { celulas: string[]; fim: Fim; cheia: boolean }
/** `chave` é a linha em que o bloco começa: não muda enquanto o texto cresce. */
export type Bloco = { chave: number } & (
  | ({ tipo: "paragrafo" } & Trecho)
  | ({ tipo: "titulo"; nivel: number } & Trecho)
  | { tipo: "codigo"; lingua: string; codigo: string; aberto: boolean }
  | { tipo: "lista"; ordenada: boolean; inicio: number; itens: Item[] }
  | { tipo: "citacao"; blocos: Bloco[] }
  | { tipo: "tabela"; alinhar: Alinhamento[]; cabecalho: string[]; filas: Fila[] }
  | { tipo: "regua" }
);
export interface Documento {
  blocos: Bloco[];
  refs: Refs;
  texto: string;
  /** Até aqui nada muda mais: a próxima leitura começa neste ponto. */
  corte: { posicao: number; linha: number; blocos: number; refs: Refs };
}

const FUNDO = 12;
const CERCA = /^ {0,3}(`{3,}|~{3,})(.*)$/, TITULO = /^ {0,3}(#{1,6})(?:[ \t]+(.*))?$/, REGUA = /^ {0,3}([-*_])(?:[ \t]*\1){2,}[ \t]*$/, CITACAO = /^ {0,3}>/;
const ITEM = /^( {0,3})([-+*•]|\d{1,9}[.)])( +|\t|$)(.*)$/, TRACOS = /^[ \t]*\|?[ \t]*:?-+:?[ \t]*(?:\|[ \t]*:?-+:?[ \t]*)*\|?[ \t]*$/;
const REF = /^ {0,3}\[([^\]]{1,999})\]:[ \t]*<?([^\s>]+)>?(?:[ \t]+["'(].*["')])?[ \t]*$/, REF_ABERTA = /^ {0,3}\[[^\]]{1,999}\]:/;
/** Só marca, sem texto nenhum: ainda não dá para saber se é lista, título, régua ou negrito. */
const SO_MARCA = /^[ \t>]*(?:#{1,6}|[-+*•]|\d{1,9}[.)]|(?:[-+*•]|\d{1,9}[.)]) \[[ xX]?\]?|[-_*]{2,}|`{1,9}|~{1,9}|[|: \t-]+)?[ \t]*$/;

const semTab = (linha: string) => linha.startsWith("\t") ? linha.replace(/^\t+/, t => "    ".repeat(t.length)) : linha;
const recuo = (linha: string) => linha.length - linha.trimStart().length;
const vazia = (linha: string | undefined) => !linha?.trim();
const cerca = (linha: string) => { const m = CERCA.exec(linha); return m?.[1]?.startsWith("`") && m[2]!.includes("`") ? null : m; };
const emTabela = (linha: string) => linha.trimStart().startsWith("|");

function celulas(linha: string) {
  const saida: string[] = [];
  let texto = linha.trim(), celula = "";
  if (texto.startsWith("|")) texto = texto.slice(1);
  if (texto.endsWith("|") && !texto.endsWith("\\|")) texto = texto.slice(0, -1);
  for (let i = 0; i < texto.length; i++) {
    medida.passos++;
    if (texto[i] === "\\" && texto[i + 1] === "|") { celula += "|"; i++; }
    else if (texto[i] === "|") { saida.push(celula.trim()); celula = ""; }
    else celula += texto[i];
  }
  return [...saida, celula.trim()];
}
const alinhamento = (c: string): Alinhamento => c.endsWith(":") ? (c.startsWith(":") ? "center" : "right") : c.startsWith(":") ? "left" : undefined;

/** Uma linha que encerra o parágrafo de cima, mesmo sem linha em branco. */
function comeca(linha: string) {
  const item = ITEM.exec(linha);
  return Boolean(cerca(linha) || TITULO.test(linha) || CITACAO.test(linha) || REGUA.test(linha) || (item?.[4] && (!/\d/.test(item[2]!) || Number.parseInt(item[2]!) === 1)));
}

function lerBlocos(linhas: string[], fim: Fim, refs: Map<string, string>, base = 0, fundo = 0): Bloco[] {
  const blocos: Bloco[] = [], ultima = linhas.length - 1, partido = fim !== "pronto", chegando = fim === "chegando";
  /** A última linha ainda não diz o que é: espera a próxima letra. */
  const espera = (k: number) => partido && k === ultima && (SO_MARCA.test(linhas[k]!) || (chegando && (/^\s*\d{1,9}$/.test(linhas[k]!) || REF_ABERTA.test(linhas[k]!))));
  /** O bloco que acaba logo antes de `depois` ainda pode crescer? */
  const fimEm = (depois: number): Fim => depois > ultima || (depois === ultima && (vazia(linhas[ultima]) || espera(ultima))) ? fim : "pronto";
  let i = 0;

  while (i <= ultima) {
    const linha = semTab(linhas[i]!), chave = base + i;
    let m: RegExpExecArray | null;
    medida.passos++;
    if (vazia(linha)) { i++; continue; }
    if (espera(i)) break;

    if ((m = cerca(linha))) {
      if (partido && i === ultima) break;
      const [, marca, lingua] = m as unknown as [string, string, string], margem = recuo(linha), corpo: string[] = [];
      const fecha = (x: string) => { const f = CERCA.exec(x); return Boolean(f && !f[2]!.trim() && f[1]![0] === marca[0] && f[1]!.length >= marca.length); };
      for (i++; i <= ultima && !fecha(linhas[i]!); i++) { medida.passos++; corpo.push(margem ? linhas[i]!.slice(Math.min(margem, recuo(linhas[i]!))) : linhas[i]!); }
      const aberto = i > ultima;
      // As crases que fecham chegam uma a uma.
      if (aberto && partido && /^ {0,3}[`~]+$/.test(corpo.at(-1) ?? "")) corpo.pop();
      blocos.push({ chave, tipo: "codigo", lingua: limpar(lingua.trim().split(/[\s{,]/)[0]!).slice(0, 24), codigo: limpar(corpo.join("\n")), aberto: aberto && partido });
      i++; continue;
    }

    if ((m = TITULO.exec(linha))) {
      let texto = (m[2] ?? "").trim(), k = texto.length;
      while (texto[k - 1] === "#") k--;
      if (!k || /[ \t]/.test(texto[k - 1]!)) texto = texto.slice(0, k).trimEnd();
      blocos.push({ chave, tipo: "titulo", nivel: m[1]!.length, texto, fim: fimEm(i + 1) });
      i++; continue;
    }

    if (REGUA.test(linha)) { blocos.push({ chave, tipo: "regua" }); i++; continue; }

    if (fundo < FUNDO && CITACAO.test(linha)) {
      const dentro: string[] = [];
      for (; i <= ultima && (CITACAO.test(linhas[i]!) || (!vazia(linhas[i]) && !vazia(dentro.at(-1)) && !comeca(linhas[i]!) && !emTabela(linhas[i]!))); i++) dentro.push(linhas[i]!.replace(/^ {0,3}> ?/, ""));
      blocos.push({ chave, tipo: "citacao", blocos: lerBlocos(dentro, fimEm(i), refs, 0, fundo + 1) });
      continue;
    }

    if (fundo < FUNDO && (m = ITEM.exec(linha))) {
      const ordenada = /\d/.test(m[2]!), tipo = m[2]!.at(-1), inicio = Number.parseInt(m[2]!) || 0, itens: Item[] = [];
      while (i <= ultima && !espera(i) && !REGUA.test(linhas[i]!) && (m = ITEM.exec(linhas[i]!)) && m[2]!.at(-1) === tipo) {
        const comecou = i, margem = m[1]!.length, largura = margem + m[2]!.length + (m[3]!.length > 4 || !m[4] ? 1 : m[3]!.length), dentro = [m[4]!];
        let acabou = 0;
        for (i++; i <= ultima; i++) {
          const x = semTab(linhas[i]!), r = recuo(x);
          medida.passos++;
          if (vazia(x)) {
            acabou = i;
            let k = i + 1;
            while (k <= ultima && vazia(linhas[k])) k++;
            // Depois da linha em branco, só continua o item o que vem recuado. Outro item continua a lista.
            if (k <= ultima && recuo(semTab(linhas[k]!)) >= largura) { while (i < k) { dentro.push(""); i++; } i--; acabou = 0; continue; }
            if (k <= ultima && ITEM.test(linhas[k]!)) i = k;
            break;
          }
          // Lista de dentro com recuo de menos, como a IA costuma escrever sob "1.", ainda é de dentro.
          if (r >= largura || (r >= margem + 2 && ITEM.test(x.trimStart()))) dentro.push(x.slice(Math.min(r, largura)));
          else if (vazia(dentro.at(-1)) || comeca(x) || ITEM.test(x) || emTabela(x) || espera(i)) break;
          else dentro.push(x.trimStart());
        }
        const tarefa = /^\[([ xX])\][ \t]+/.exec(dentro[0]!);
        if (tarefa) dentro[0] = dentro[0]!.slice(tarefa[0].length);
        itens.push({ chave: base + comecou, feito: tarefa ? tarefa[1] !== " " : undefined, blocos: lerBlocos(dentro, fimEm(acabou || i), refs, 0, fundo + 1) });
      }
      blocos.push({ chave, tipo: "lista", ordenada, inicio, itens });
      continue;
    }

    if (linha.includes("|")) {
      const comBarra = emTabela(linha), seguinte = linhas[i + 1], cabecalho = celulas(linha);
      const tracos = TRACOS.test(seguinte ?? "") ? celulas(seguinte!) : [], certa = tracos.length === cabecalho.length;
      // Falta a linha de traços ou a primeira linha inteira, que decide a largura das colunas.
      const incompleta = certa ? i + 2 >= ultima : comBarra && i + 1 >= ultima && SO_MARCA.test(seguinte ?? "");
      if (chegando && incompleta) { if (!comBarra) blocos.push({ chave, tipo: "paragrafo", texto: linha.trim(), fim: "pronto" }); break; }
      if (certa || (fim === "parado" && incompleta)) {
        const filas: Fila[] = [];
        for (i += 2; i <= ultima; i++) {
          const x = linhas[i]!;
          if (vazia(x) || (comBarra ? !emTabela(x) : !x.includes("|"))) break;
          if (partido && i === ultima && !/[^|\s]/.test(x)) { i++; break; }
          const c = celulas(x);
          filas.push({ celulas: cabecalho.map((_, k) => c[k] ?? ""), fim: fimEm(i + 1), cheia: i < ultima || (c.length >= cabecalho.length && /[^\\]\|\s*$/.test(x)) });
        }
        blocos.push({ chave, tipo: "tabela", alinhar: cabecalho.map((_, k) => alinhamento(tracos[k] ?? "")), cabecalho, filas });
        continue;
      }
    }

    if ((m = REF.exec(linha))) { const nome = chaveDeRef(m[1]!); if (!refs.has(nome)) refs.set(nome, m[2]!); i++; continue; }

    const texto = [linha.trimStart()];
    for (i++; i <= ultima; i++) {
      const x = linhas[i]!;
      medida.passos++;
      if (vazia(x) || comeca(x) || espera(i)) break;
      if (emTabela(x) && (TRACOS.test(linhas[i + 1] ?? "") || (chegando && i + 1 >= ultima && SO_MARCA.test(linhas[i + 1] ?? "")))) break;
      texto.push(x.trimStart());
    }
    blocos.push({ chave, tipo: "paragrafo", texto: texto.join("\n").trimEnd(), fim: fimEm(i) });
  }
  return blocos;
}

/** O que não mudou volta a ser o mesmo objeto: é assim que só o bloco ativo redesenha. */
function aproveitar<T>(velho: T | undefined, novo: T): T {
  if (Object.is(velho, novo)) return novo;
  if (typeof velho !== "object" || typeof novo !== "object" || !velho || !novo) return novo;
  const a = velho as Record<string, unknown>, b = novo as Record<string, unknown>, chaves = Object.keys(b);
  let igual = chaves.length === Object.keys(a).length;
  for (const k of chaves) { b[k] = aproveitar(a[k], b[k]); igual &&= b[k] === a[k]; }
  return igual ? velho : novo;
}

const INICIO: Documento = { blocos: [], refs: new Map(), texto: "", corte: { posicao: 0, linha: 0, blocos: 0, refs: new Map() } };

/**
 * Divide o texto em blocos. Com o documento `anterior`, só o fim é lido de novo, e o resultado é igual ao da leitura inteira.
 * Função pura: nem o texto nem o `anterior` mudam.
 */
export function analisar(texto: string, fim: Fim = "pronto", anterior: Documento = INICIO): Documento {
  if (texto.includes("\r")) texto = texto.replace(/\r\n?/g, "\n");
  if (!texto.startsWith(anterior.texto)) anterior = INICIO;
  const { corte } = anterior, linhas = texto.slice(corte.posicao).split("\n"), refs = new Map(corte.refs);
  const lidos = lerBlocos(linhas, fim, refs, corte.linha);
  const novos = aproveitar(anterior.blocos.slice(corte.blocos), lidos);
  const documento: Documento = {
    blocos: corte.blocos ? anterior.blocos.slice(0, corte.blocos).concat(novos) : novos,
    refs: refs.size === anterior.refs.size && [...refs].every(([k, v]) => anterior.refs.get(k) === v) ? anterior.refs : refs,
    texto, corte,
  };
  // Os dois últimos blocos ainda podem mudar; os de trás, não. Fora do streaming, a última linha pode ter sido lida pela metade.
  const fixos = novos.length - 2;
  if (fim === "chegando" && fixos > 0) {
    const linha = novos[fixos]!.chave;
    let posicao = corte.posicao;
    for (let k = 0; k < linha - corte.linha; k++) posicao += linhas[k]!.length + 1;
    documento.corte = { posicao, linha, blocos: corte.blocos + fixos, refs: documento.refs };
  }
  return documento;
}
