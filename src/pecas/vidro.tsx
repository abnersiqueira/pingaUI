"use client";

import { createContext, useContext, type ReactNode } from "react";
import css from "./vidro.module.css";

/** `thin`: dica e barra pequena. `regular`: menu. `thick`: janela e gaveta. */
export type PesoDoVidro = "thin" | "regular" | "thick";
/** Direto, só para quem ora é de vidro, ora não: tirar o DentroDoVidro remontaria o conteúdo. */
export const SobreVidro = createContext(false);

/** Classe e atributos de uma peça que flutua. Quem guarda botões que abrem menus usa `barra` no lugar de `classe`, sem `DentroDoVidro`. O contexto do React atravessa portais: um menu aberto de dentro de uma janela de vidro sai sólido. */
export function useVidro(peso: PesoDoVidro = "regular") {
  const dentro = useContext(SobreVidro);
  return { classe: css.vidro!, barra: css.barra!, atributos: { "data-weight": peso, "data-depth": dentro ? "" : undefined } };
}
/** Envolve o conteúdo de uma peça de vidro. */
export const DentroDoVidro = ({ children }: { children: ReactNode }) => <SobreVidro.Provider value>{children}</SobreVidro.Provider>;
