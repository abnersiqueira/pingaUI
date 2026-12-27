import { createContext, type ReactNode } from "react";
import type { Refs } from "../../ia/markdown/linha";

export interface StreamingResponseLabels {
  pending: string; responding: string; ready: string;
  interrupted: string; cancelled: string; truncated: string; error: string;
  retry: string; resume: string;
  code: string; copy: string; copied: string; table: string; image: string; showImage: string; done: string; todo: string;
}
export type StreamingResponsePart = "content" | "heading" | "paragraph" | "list" | "quote" | "code" | "table" | "link" | "image" | "notice";

/** Cada função recebe os dados já conferidos. Devolver `undefined` mantém o desenho padrão. */
export interface StreamingResponseRenderers {
  /** `open`: ainda está chegando. */
  renderCode?: (block: { code: string; language: string; open: boolean }) => ReactNode;
  renderLink?: (link: { href: string; host: string; children: ReactNode }) => ReactNode;
  /** `children` é a tabela padrão, para pôr algo em volta. */
  renderTable?: (table: { header: string[]; rows: string[][]; open: boolean; children: ReactNode }) => ReactNode;
  /** Nada foi buscado ainda: mostrar `src` é decisão de quem usa. */
  renderImage?: (image: { src: string; alt: string; host: string }) => ReactNode;
}
export interface Opcoes extends StreamingResponseRenderers {
  refs?: Refs;
  textos: StreamingResponseLabels;
  classes: Partial<Record<StreamingResponsePart, string>>;
  nivel: number;
  origens?: readonly string[];
  perguntar: boolean;
}

export const textosPadrao: StreamingResponseLabels = {
  pending: "Preparando a resposta…", responding: "Respondendo", ready: "Resposta pronta",
  interrupted: "A conexão caiu e a resposta ficou incompleta.", cancelled: "Você interrompeu a resposta.",
  truncated: "A resposta atingiu o limite de tamanho.", error: "Não foi possível concluir a resposta.",
  retry: "Tentar de novo", resume: "Continuar",
  code: "Código", copy: "Copiar código", copied: "Copiado", table: "Tabela", image: "Imagem", showImage: "Mostrar imagem", done: "Feito", todo: "A fazer",
};
export const OpcoesContexto = createContext<Opcoes>({ textos: textosPadrao, classes: {}, nivel: 3, perguntar: false });
