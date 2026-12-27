import { lazy, type ComponentType } from "react";
import indice from "virtual:indice";
import { base } from "./base";

export interface Exemplo { titulo: string; arquivo: string; Demo: ComponentType }
export interface Componente {
  slug: string; href: string; grupo: string; titulo: string; resumo: string; termos: string; exemplos: Exemplo[];
  /** O documento traz quando usar, estados, teclado e acessibilidade; sem isso, só uso e propriedades. */
  completo: boolean;
}

// São mais de cem: cada demonstração e cada código só carregam quando aparecem.
const modulos = import.meta.glob<{ default: ComponentType }>("./exemplos/*/*.tsx");
const demos = Object.fromEntries(Object.entries(modulos).map(([c, carregar]) => [c, lazy(carregar)]));
/** Pede de uma vez as demonstrações de uma página que mostra todas: em fila, cada uma empurraria as de baixo ao chegar. */
export const adiantarDemos = (lista: { arquivo: string }[]) => { for (const { arquivo } of lista) modulos[arquivo]!().catch(() => {}); };
const fontes = import.meta.glob<string>("./exemplos/*/*.tsx", { query: "?raw", import: "default" });
/** O código do exemplo, sem a primeira linha, que é o título. */
export const lerCodigo = async (arquivo: string) => (await fontes[arquivo]!()).trim().split("\n").slice(1).join("\n");

export const semAcento = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
/** Procura sem acento e sem espaço: "data table" acha DataTable. */
export const contem = (textos: string[], termo: string) => semAcento(textos.join("|")).replace(/\s/g, "").includes(semAcento(termo).replace(/\s/g, ""));
export const ancora = (s: string) => semAcento(s).replace(/[^a-z0-9]+/g, "-");

/** As categorias, na ordem do menu. */
const resumos: Record<string, string> = {
  Ações: "Botões e menus que fazem alguma coisa acontecer.",
  Campos: "Onde a pessoa digita, envia ou desenha.",
  Escolhas: "Uma ou várias opções entre as que já existem.",
  Datas: "Dia, período e horário.",
  Estrutura: "O que divide, abre e organiza a página.",
  Camadas: "O que aparece por cima da página.",
  Retorno: "Avisos, progresso e telas sem dados.",
  Dados: "Listas, tabelas, pessoas e conteúdo.",
  Gráficos: "Números que se leem de relance.",
  IA: "Conversa, etapas, aprovação e fontes de um robô.",
  Texto: "Letras em movimento.",
  Blocos: "Partes prontas de uma página.",
};
const grupos = Object.keys(resumos);
export const hrefGrupo = (grupo: string) => `${base}/categorias/${ancora(grupo)}`;

export const componentes: Componente[] = indice
  .map(c => ({ ...c, href: `${base}/componentes/${c.slug}`, exemplos: c.exemplos.map(e => ({ ...e, Demo: demos[e.arquivo]! })) }))
  .sort((a, b) => grupos.indexOf(a.grupo) - grupos.indexOf(b.grupo) || a.titulo.localeCompare(b.titulo, "pt-BR"));

/** A lista por categoria, sem as que ficaram vazias. */
export const porGrupo = (lista: Componente[]) => grupos.map(grupo => ({ grupo, resumo: resumos[grupo]!, href: hrefGrupo(grupo), itens: lista.filter(c => c.grupo === grupo) })).filter(g => g.itens.length);
export type Categoria = ReturnType<typeof porGrupo>[number];
