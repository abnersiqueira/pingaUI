import { createContext } from "react";
import type { Source, SourcesLabels, SourcesPart } from "./tipos";

/** Uma fonte com o número dela e o texto da citação. */
export interface Item { source: Source; number: number; text: string }

/** Uma citação na página. */
export interface No {
  chave: string;
  el: HTMLElement;
  id: string;
  /** As fontes que ela mostra. Vazio: a vizinha da esquerda já a mostra. */
  ids: string[];
  redesenhar: () => void;
}

/** Texto em branco e comentário do servidor não separam duas citações. */
function vizinho(el: Element, lado: "previousSibling" | "nextSibling") {
  let n = el[lado];
  while (n && n.nodeType !== 1 && (n.nodeType !== 3 || !n.nodeValue!.trim())) n = n[lado];
  return n;
}

/** Quais citações existem e qual está aberta. Fora do estado do React: abrir uma não redesenha as outras nem a resposta. */
export function criarMesa() {
  const nos = new Map<Node | null, No>();
  let pronta = false, juntar = true;
  const mesa = {
    aberta: null as No | null,
    /** O painel se inscreve aqui. */
    avisar: () => {},
    abrir(no: No | null) {
      const antes = mesa.aberta;
      if (antes === no) return;
      mesa.aberta = no;
      antes?.redesenhar();
      no?.redesenhar();
      mesa.avisar();
    },
    entrar(no: No) {
      nos.set(no.el, no);
      if (pronta) mesa.agrupar(juntar);
      return () => { nos.delete(no.el); if (mesa.aberta === no) mesa.abrir(null); };
    },
    tem: (alvo: EventTarget | null) => nos.has((alvo as Element).closest?.("button") ?? null),
    /** Quem está junto só se sabe pela página: a resposta entrega uma citação por vez. */
    agrupar(junta: boolean) {
      pronta = true;
      juntar = junta;
      for (const no of nos.values()) {
        const ids: string[] = [];
        if (!junta || !nos.has(vizinho(no.el, "previousSibling")))
          for (let n: No | undefined = no; n; n = junta ? nos.get(vizinho(n.el, "nextSibling")) : undefined) if (!ids.includes(n.id)) ids.push(n.id);
        if (ids.join("\n") === no.ids.join("\n")) continue;
        no.ids = ids;
        no.redesenhar();
        if (mesa.aberta === no) { if (ids.length) mesa.avisar(); else mesa.abrir(null); }
      }
    },
  };
  return mesa;
}
export type Mesa = ReturnType<typeof criarMesa>;

export interface Fontes {
  mesa: Mesa;
  itens: ReadonlyMap<string, Item>;
  textos: SourcesLabels;
  classes: Partial<Record<SourcesPart, string>>;
  /** Números cabem lado a lado; nomes, não. */
  numeros: boolean;
}
export const FontesContexto = createContext<Fontes | null>(null);

/** O texto de uma ou mais fontes na mesma citação, igual no botão e no nome do painel. */
export function lerCitacao({ itens, textos, numeros }: Fontes, ids: string[]) {
  const juntas = ids.flatMap(id => itens.get(id) ?? []), n = juntas.length;
  const texto = numeros && n <= 3 ? juntas.map(i => i.text).join(", ") : `${juntas[0]?.text ?? ""}${n > 1 ? ` +${n - 1}` : ""}`;
  const nomes = juntas.map(({ source: { title, status } }) => status && status !== "ready" ? `${title} (${textos[status]})` : title);
  return { juntas, texto, nome: textos.citation(texto, nomes) };
}
