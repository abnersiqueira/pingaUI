import { marked, type Token, type Tokens } from "marked";
import { ancora } from "./catalogo";

export interface Secao { id: string; titulo: string; tokens: Token[] }

const docs = import.meta.glob<string>("../../docs/componentes/*.md", { query: "?raw", import: "default" });
const readme = import.meta.glob<string>("../../README.md", { query: "?raw", import: "default" });

/** Divide o documento pelos títulos `##`; o que vem antes do primeiro fica de fora. */
function dividir(md: string) {
  const secoes: Secao[] = [];
  for (const token of marked.lexer(md)) {
    if (token.type === "heading" && token.depth === 2) secoes.push({ id: ancora((token as Tokens.Heading).text), titulo: (token as Tokens.Heading).text, tokens: [] });
    else secoes.at(-1)?.tokens.push(token);
  }
  return secoes;
}

export async function lerDocumento(slug: string) {
  const md = await docs[`../../docs/componentes/${slug}.md`]!();
  return { md, secoes: dividir(md), importacao: md.match(/^import .*"pingaui";$/m)?.[0] ?? "" };
}
export const lerInstalacao = async () => dividir(await Object.values(readme)[0]!()).filter(s => ["instalacao", "uso"].includes(s.id));
