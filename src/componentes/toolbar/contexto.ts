import { createContext, useContext } from "react";

export type ToolbarSide = "top" | "bottom" | "left" | "right";
export type ToolbarPart = "bar" | "panel" | "back" | "more" | "menu";
export interface ToolbarLabels { back: string; more: string }
interface Barra {
  ir: (caminho: string, evento?: Event) => void;
  palco: HTMLElement | null;
  /** Lado em que a dica não cobre a barra. */
  dica: ToolbarSide;
  labels: ToolbarLabels;
  classNames: Partial<Record<ToolbarPart, string>>;
}
export const BarraContexto = createContext<Barra | null>(null);
/** Caminho da ferramenta aberta: "", "texto" ou "texto/cor". À parte: quem muda com ele são as ferramentas, e não cada botão da barra. */
export const Ativo = createContext("");
/** Caminho do painel em volta. */
export const Caminho = createContext("");

export function useBarra() {
  const barra = useContext(BarraContexto);
  if (!barra) throw new Error("As peças da Toolbar precisam estar dentro de uma Toolbar.");
  return barra;
}
