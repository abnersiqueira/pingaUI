"use client";

import { useEffect, useState, useSyncExternalStore, type HTMLAttributes, type ReactNode } from "react";
import { useEvento } from "../../ganchos/useEvento";
import { juntar } from "../../pecas/aparencia";
import leitor from "../../pecas/so-leitor.module.css";
import styles from "./kbd.module.css";

export type KbdSize = "sm" | "md" | "lg";
export type KbdPlatform = "auto" | "mac" | "pc";
export interface KbdProps extends Omit<HTMLAttributes<HTMLElement>, "children"> {
  /** `"mod+k"` ou `["mod", "k"]`. `mod` é ⌘ no Mac e Ctrl nos outros. */
  keys?: string | readonly string[];
  /** Conteúdo livre, numa tecla só, quando não há `keys`. */
  children?: ReactNode;
  size?: KbdSize;
  platform?: KbdPlatform;
  /** Afunda junto com o teclado de verdade e chama `onTrigger` quando a combinação inteira é apertada. */
  listen?: boolean;
  pressed?: boolean;
  onTrigger?: (event: KeyboardEvent) => void;
}

/** Desenho e nome de cada tecla: [Mac, outros, nome em voz alta]. Sem o do meio, vale o do Mac. */
const teclas: Record<string, [string, string | undefined, string]> = {
  meta: ["⌘", "Win", "Command"], ctrl: ["⌃", "Ctrl", "Control"], alt: ["⌥", "Alt", "Alt"], shift: ["⇧", "Shift", "Shift"],
  enter: ["↵", undefined, "Enter"], escape: ["Esc", undefined, "Escape"], tab: ["⇥", "Tab", "Tab"], backspace: ["⌫", undefined, "Backspace"], delete: ["⌦", "Del", "Delete"], " ": ["Espaço", undefined, "Espaço"],
  arrowup: ["↑", undefined, "Seta para cima"], arrowdown: ["↓", undefined, "Seta para baixo"], arrowleft: ["←", undefined, "Seta para a esquerda"], arrowright: ["→", undefined, "Seta para a direita"],
};
const apelidos: Record<string, string> = { cmd: "meta", command: "meta", win: "meta", control: "ctrl", option: "alt", return: "enter", esc: "escape", del: "delete", space: " ", up: "arrowup", down: "arrowdown", left: "arrowleft", right: "arrowright" };
const auxiliares = { meta: "metaKey", ctrl: "ctrlKey", alt: "altKey", shift: "shiftKey" } as const;
type Auxiliar = keyof typeof auxiliares;

const semAviso = () => () => {};
const lerMac = () => /mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent);
/** No servidor, `pc`: o do Mac entra quando a página acorda. */
export function useKbdPlatform(platform: KbdPlatform = "auto"): "mac" | "pc" {
  const mac = useSyncExternalStore(semAviso, lerMac, () => false);
  return platform === "auto" ? (mac ? "mac" : "pc") : platform;
}

const partir = (keys: string | readonly string[]) => (typeof keys === "string" ? keys.split(/\s*\+\s*(?=.)/) : keys);
const digitando = (alvo: EventTarget | null) => alvo instanceof HTMLElement && (alvo.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(alvo.tagName));

export function Kbd({ keys, children, size = "md", platform = "auto", listen = false, pressed = false, onTrigger, className, ...props }: KbdProps) {
  const sistema = useKbdPlatform(platform), [presas, setPresas] = useState<readonly string[]>([]);
  const lista = keys === undefined ? [] : partir(keys).map(k => { const nome = k.toLowerCase(); return nome === "mod" ? (sistema === "mac" ? "meta" : "ctrl") : (apelidos[nome] ?? nome); });

  const apertar = useEvento((e: KeyboardEvent) => {
    const ligados = (Object.keys(auxiliares) as Auxiliar[]).filter(a => e[auxiliares[a]]), tecla = e.key.toLowerCase();
    setPresas(lista.filter(k => ligados.includes(k as Auxiliar) || k === tecla));
    if (e.repeat || e.isComposing || !lista.length) return;
    const pedidos = lista.filter(k => k in auxiliares), comum = lista.find(k => !(k in auxiliares));
    // Sem Ctrl, Alt ou ⌘, a letra digitada num campo é texto, e não atalho.
    if (digitando(e.target) && !pedidos.some(p => p !== "shift")) return;
    // Um símbolo como "?" já pede Shift no teclado: só cobra o Shift de quem o escreveu, ou de letra.
    const iguais = (Object.keys(auxiliares) as Auxiliar[]).every(a => pedidos.includes(a) === ligados.includes(a) || (a === "shift" && !!comum && comum.length === 1 && !/[a-z0-9]/.test(comum)));
    if (iguais && (comum === undefined || comum === tecla)) onTrigger?.(e);
  });
  useEffect(() => {
    if (!listen) return;
    const soltar = () => setPresas([]);
    addEventListener("keydown", apertar);
    // Com ⌘ preso, o Mac não avisa quando a outra tecla sobe: qualquer uma que suba solta todas.
    addEventListener("keyup", soltar);
    addEventListener("blur", soltar);
    return () => { removeEventListener("keydown", apertar); removeEventListener("keyup", soltar); removeEventListener("blur", soltar); };
  }, [listen, apertar]);

  if (keys === undefined) return <kbd {...props} className={juntar(styles.tecla, className)} data-size={size} data-pressed={pressed || undefined}>{children}</kbd>;
  return (
    <kbd {...props} className={juntar(styles.atalho, className)} data-size={size}>
      {lista.map((k, i) => {
        const [mac, pc, nome] = teclas[k] ?? [k.length === 1 ? k.toUpperCase() : k, undefined, k];
        return (
          <kbd key={i} className={styles.tecla} data-pressed={pressed || presas.includes(k) || undefined}>
            <span aria-hidden="true">{sistema === "mac" ? mac : (pc ?? mac)}</span>
            <span className={leitor.srOnly}>{`${i ? " + " : ""}${nome === "Command" && sistema === "pc" ? "Windows" : nome}`}</span>
          </kbd>
        );
      })}
    </kbd>
  );
}

export default Kbd;
