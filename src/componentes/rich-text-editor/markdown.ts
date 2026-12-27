import { desenhar, ehLista, ler, lerHtml, linha, normalizeUrl, texto, unir, type Linha, type Trecho } from "./modelo";

const marcacao = /\\([\\`*_~[\]()#>.!+-])|(`+)([^`]|[^`].*?[^`])\2(?!`)|\[((?:\\.|[^\]\\])*)\]\(\s*([^\s)]*)(?:\s+"[^"]*")?\s*\)|<((?:https?:\/\/|mailto:)[^\s>]+)>|(\*\*|(?<![\p{L}\p{N}])__)(?=\S)(.+?)(?<=\S)\7(?!\*)|~~(?=\S)(.+?)(?<=\S)~~|(\*|(?<![\p{L}\p{N}])_)(?=[^\s*_])(.+?)(?<=[^\s\\])\10(?![\p{L}\p{N}*])/su;

function emLinha(t: string, marca: Omit<Trecho, "t"> = {}): Trecho[] {
  const saida: Trecho[] = [];
  for (let resto = t; resto;) {
    const m = marcacao.exec(resto);
    if (!m) { saida.push({ ...marca, t: resto }); break; }
    if (m.index) saida.push({ ...marca, t: resto.slice(0, m.index) });
    const [tudo, escapado, , codigo, rotulo, url, solto, , negrito, riscado, , italico] = m;
    if (escapado) saida.push({ ...marca, t: escapado });
    else if (codigo !== undefined) saida.push({ ...marca, c: true, t: codigo.replace(/^ (.*\S.*) $/s, "$1") });
    else if (rotulo !== undefined) { const href = normalizeUrl(url!); saida.push(...emLinha(rotulo, href ? { ...marca, href } : marca)); }
    else if (solto) saida.push({ ...marca, href: solto, t: solto.replace(/^mailto:/, "") });
    else if (negrito !== undefined) saida.push(...emLinha(negrito, { ...marca, b: true }));
    else if (riscado !== undefined) saida.push(...emLinha(riscado, { ...marca, s: true }));
    else saida.push(...emLinha(italico!, { ...marca, i: true }));
    resto = resto.slice(m.index + tudo.length);
  }
  return unir(saida);
}

export function deMarkdown(markdown: string): Linha[] {
  const linhas: Linha[] = [], cruas = markdown.replace(/\r\n?/g, "\n").split("\n");
  let juntando: { tipo: Linha["tipo"]; nivel: number; t: string } | null = null, recuos: number[] = [];
  const fechar = () => { if (juntando) linhas.push(linha(juntando.tipo, emLinha(juntando.t.replace(/[ \t]+$/, "")), juntando.nivel)); juntando = null; };
  const abrir = (tipo: Linha["tipo"], t: string, nivel = 0) => { fechar(); juntando = { tipo, nivel, t }; };
  for (let i = 0; i < cruas.length; i++) {
    const crua = cruas[i]!, cerca = /^ {0,3}(`{3,}|~{3,})/.exec(crua)?.[1];
    if (cerca) {
      fechar();
      const codigo: string[] = [];
      while (++i < cruas.length && !cruas[i]!.trimStart().startsWith(cerca)) codigo.push(cruas[i]!);
      linhas.push(linha("pre", unir([{ t: codigo.join("\n") }])));
      continue;
    }
    if (!crua.trim()) { fechar(); continue; }
    const titulo = /^ {0,3}(#{1,6})\s+(.*?)\s*#*$/.exec(crua), item = /^([ \t]*)([-*+]|\d{1,9}[.)])(?:\s+(.*))?$/.exec(crua), citacao = /^ {0,3}>\s?(.*)$/.exec(crua);
    if (/^ {0,3}([-*_])[ \t]*(\1[ \t]*){2,}$/.test(crua)) { fechar(); linhas.push(linha("hr")); }
    else if (titulo) { abrir(`h${Math.min(3, titulo[1]!.length)}` as "h1", titulo[2]!); fechar(); }
    else if (item) {
      const recuo = item[1]!.replace(/\t/g, "    ").length;
      const seguido = juntando ? ehLista((juntando as { tipo: Linha["tipo"] }).tipo) : ehLista(linhas.at(-1)?.tipo ?? "p");
      recuos = seguido ? recuos.filter(r => r < recuo) : [];
      abrir(/\d/.test(item[2]!) ? "ol" : "ul", item[3] ?? "", recuos.length);
      recuos.push(recuo);
    } else {
      const t = citacao ? citacao[1]! : crua.trimStart(), antes = juntando as { tipo: Linha["tipo"]; t: string } | null;
      // Duas citações seguidas são uma só, com as linhas dela.
      if (citacao) { if (antes?.tipo === "blockquote") antes.t += `\n${t}`; else abrir("blockquote", t); }
      else if (antes) antes.t = / {2,}$|\\$/.test(antes.t) ? `${antes.t.replace(/ +$|\\$/, "")}\n${t}` : `${antes.t} ${t}`;
      else abrir("p", t);
    }
  }
  fechar();
  return linhas;
}

const proteger = (t: string) => t.replace(/[\\`*]/g, "\\$&").replace(/(^|[^\p{L}\p{N}])_|_(?=[^\p{L}\p{N}]|$)/gu, m => m.replace("_", "\\_")).replace(/~~/g, "\\~\\~").replace(/\[(?=[^\]]*\]\()/g, "\\[");
/** A marca não pode encostar em um espaço: "**a **" não é negrito. */
const envolver = (t: string, sinal: string) => { const [, antes = "", dentro = "", depois = ""] = /^(\s*)(.*?)(\s*)$/s.exec(t)!; return dentro ? antes + sinal + dentro + sinal + depois : t; };

function escreverLinha(l: Linha): string {
  let saida = "";
  for (let i = 0; i < l.trechos.length;) {
    const { href } = l.trechos[i]!;
    let dentro = "";
    do {
      const t = l.trechos[i++]!;
      let s = t.c ? `\`${t.t}\`` : proteger(t.t);
      if (t.s) s = envolver(s, "~~");
      if (t.i) s = envolver(s, "_");
      if (t.b) s = envolver(s, "**");
      dentro += s;
    } while (href && i < l.trechos.length && l.trechos[i]!.href === href);
    saida += href ? `[${dentro}](${href.replace(/\)/g, "%29")})` : dentro;
  }
  return saida;
}

export function paraMarkdown(linhas: Linha[]): string {
  const conta: number[] = [];
  let saida = "";
  linhas.forEach((l, i) => {
    const antes = linhas[i - 1], lista = ehLista(l.tipo), seguida = lista && antes && ehLista(antes.tipo) && !(l.nivel === 0 && antes.nivel === 0 && antes.tipo !== l.tipo);
    if (antes) saida += seguida ? "\n" : "\n\n";
    if (!lista) conta.length = 0;
    const t = l.tipo === "pre" ? texto(l) : escreverLinha(l);
    if (l.tipo === "pre") { const cerca = /`{3}/.test(t) ? "~~~" : "```"; saida += `${cerca}\n${t}\n${cerca}`; }
    else if (l.tipo === "hr") saida += "---";
    else if (l.tipo === "blockquote") saida += t.split("\n").map(p => `> ${p}`.trimEnd()).join("\n");
    else if (l.tipo[0] === "h") saida += `${"#".repeat(Number(l.tipo[1]))} ${t.replace(/\n/g, " ")}`;
    else if (lista) {
      if (!seguida) conta.length = 0;
      conta.length = l.nivel + 1;
      conta[l.nivel] = l.tipo === "ol" ? (conta[l.nivel] ?? 0) + 1 : 0;
      // O recuo é o tamanho do marcador do item de cima: dois espaços não bastam embaixo de "1. ".
      saida += `${conta.slice(0, l.nivel).map(n => " ".repeat(n ? String(n).length + 2 : 2)).join("")}${l.tipo === "ol" ? `${conta[l.nivel]}.` : "-"} ${t.replace(/\n/g, "  \n  ")}`;
    } else saida += t.replace(/^(\s*)([#>+-]|\d+[.)])(?=\s|$)/, (_, espaco: string, sinal: string) => `${espaco}${sinal.length > 1 ? sinal.replace(/[.)]/, "\\$&") : `\\${sinal}`}`).replace(/\n/g, "  \n");
  });
  return saida;
}

export const markdownToHtml = (markdown: string): string => desenhar(deMarkdown(markdown));
export const htmlToMarkdown = (input: string | HTMLElement): string => paraMarkdown(typeof input === "string" ? lerHtml(input) : ler(input).linhas);
