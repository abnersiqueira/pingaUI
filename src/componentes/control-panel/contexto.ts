import { createContext, useContext } from "react";
import type { Pedidos } from "./pedidos";

export type ControlPanelPart = "section" | "back" | "title";
export type ControlPart = "icon" | "label" | "value" | "control";
export interface ControlPanelLabels {
  on: string;
  off: string;
  mixed: string;
  applying: string;
  /** Vem antes do motivo. */
  failed: string;
  /** No lugar do motivo, quando o erro não traz mensagem para pessoas. */
  retry: string;
  back: string;
}
export const textos: ControlPanelLabels = { on: "Ligado", off: "Desligado", mixed: "Misto", applying: "Aplicando…", failed: "Não mudou.", retry: "Tente de novo.", back: "Voltar" };

interface Painel {
  /** A seção aberta, e onde o conteúdo dela aparece. */
  secao: string | null;
  palco: HTMLElement | null;
  ir: (secao: string | null, evento?: Event) => void;
  /** Uma seção está na tela: a lista principal some. */
  cobrir: (coberta: boolean) => void;
  pedidos: Pedidos;
  avisar: (texto: string) => void;
  labels: ControlPanelLabels;
  classNames: Partial<Record<ControlPanelPart, string>>;
}
export const PainelContexto = createContext<Painel | null>(null);
/** A seção em que a linha está: duas linhas de mesmo nome em seções diferentes são duas linhas. */
export const DentroDe = createContext("");

export const usePainel = () => {
  const painel = useContext(PainelContexto);
  if (!painel) throw new Error("As linhas de ajuste só funcionam dentro de <ControlPanel>.");
  return painel;
};
