import type { HTMLAttributes, MouseEvent, ReactNode } from "react";
import type { Appearance } from "../../pecas/aparencia";

/** `loading`: ainda buscando. `forbidden`: a pessoa não pode ver. `unavailable`: fora do ar. `outdated`: mudou depois da resposta. */
export type SourceStatus = "ready" | "loading" | "forbidden" | "unavailable" | "outdated";

export interface Source {
  /** O mesmo do texto: `[1](#fonte-manual)` aponta para `manual`. */
  id: string;
  title: string;
  /** Nome curto, para a citação com `citationFormat="name"`. */
  shortTitle?: string;
  /** De onde veio, em palavras: "Base de ajuda", "Planilha de preços". */
  origin?: string;
  /** Só `http` e `https` viram link. */
  url?: string;
  /** O trecho que sustenta a afirmação. Não aparece com `forbidden`. */
  excerpt?: string;
  /** Sem ela, nada é dito: o componente não confere a fonte. */
  status?: SourceStatus;
  /** Mais sobre a situação: "Mudou em 12/12". */
  note?: string;
}

export interface SourcesLabels extends Record<SourceStatus, string> {
  sources: string;
  close: string;
  newTab: string;
  more: (count: number) => string;
  less: string;
  /** O que o leitor de tela ouve na citação: o texto visível e os títulos. Comece pelo visível. */
  citation: (text: string, sources: string[]) => string;
}

export type SourcesPart = "content" | "citation" | "panel" | "list" | "source" | "number" | "title" | "origin" | "status" | "excerpt" | "more";

export interface SourcesProps extends HTMLAttributes<HTMLDivElement> {
  /** Na ordem dos números. Um `id` repetido conta uma vez só. */
  sources: readonly Source[];
  /** A resposta. As citações podem estar em qualquer profundidade. */
  children?: ReactNode;
  /** `number`, `name` ou o seu texto. */
  citationFormat?: "number" | "name" | ((source: Source, number: number) => string);
  /** Citações coladas viram uma só, que abre todas as fontes. */
  groupCitations?: boolean;
  /** Mostra a lista de fontes depois da resposta. */
  list?: boolean;
  /** Quantas aparecem na lista antes de "Ver mais". */
  max?: number;
  /** Desenha a fonte no painel e na lista. `children` é o desenho padrão; `undefined` fica com ele. */
  renderSource?: (source: Source, place: { place: "panel" | "list"; number: number; children: ReactNode }) => ReactNode;
  /** Ao abrir uma fonte. Com `url`, `event.preventDefault()` impede a navegação; sem `url`, o título vira um botão. */
  onOpen?: (source: Source, event: MouseEvent<HTMLElement>) => void;
  /** Superfície da lista. */
  appearance?: Appearance;
  labels?: Partial<SourcesLabels>;
  classNames?: Partial<Record<SourcesPart, string>>;
}
