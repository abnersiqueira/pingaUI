"use client";

import { createContext, useContext, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { themeAttributes, type Theme, type ThemeOptions } from "./opcoes";

interface Escopo { theme?: Theme; camada: HTMLElement | null }
const Contexto = createContext<Escopo | null>(null);
const nunca = () => () => {};

export interface PingaThemeProps extends ThemeOptions { children: ReactNode }

/** Muda cor, forma e densidade só do que está dentro. Não cria caixa: o leiaute de fora continua igual. */
export function PingaTheme({ children, ...options }: PingaThemeProps) {
  const pai = useContext(Contexto), theme = options.theme ?? pai?.theme;
  const [camada, setCamada] = useState<HTMLElement | null>(null);
  const noNavegador = useSyncExternalStore(nunca, () => true, () => false);
  const atributos = themeAttributes({ ...options, theme });
  const caixa = { ...atributos, "data-g-scope": "", style: { ...atributos.style, display: "contents" } };
  const valor = useMemo(() => ({ theme, camada }), [theme, camada]);
  return (
    <Contexto.Provider value={valor}>
      <div {...caixa}>{children}</div>
      {/* Janelas e menus saem do lugar no HTML: aqui eles reencontram as cores do escopo. */}
      {noNavegador ? createPortal(<div {...caixa} ref={setCamada} />, pai?.camada ?? document.body) : null}
    </Contexto.Provider>
  );
}

/** Onde janelas e menus devem aparecer. Fora de um PingaTheme, `undefined`: o <body>. */
export const useCamada = () => useContext(Contexto)?.camada ?? undefined;
