import { useSyncExternalStore } from "react";

export type Platform = "mac" | "other";
export interface ShortcutToken {
  /** O que vai na tecla. */
  label: string;
  id: string;
  /** O nome dela em voz alta. */
  spoken: string;
}
type Tecla = Pick<KeyboardEvent, "key" | "code">;
type Combinacao = Pick<KeyboardEvent, "key" | "code" | "metaKey" | "ctrlKey" | "altKey" | "shiftKey">;
type Auxiliar = "mod" | "meta" | "ctrl" | "alt" | "shift";

const ordem: Auxiliar[] = ["mod", "meta", "ctrl", "alt", "shift"];
/** Outros jeitos de escrever a mesma tecla, e os nomes do navegador. */
const apelidos: Record<string, string> = {
  cmd: "meta", command: "meta", win: "meta", os: "meta", control: "ctrl", option: "alt", altgraph: "alt", esc: "escape", return: "enter", del: "delete", spacebar: "space", " ": "space",
  arrowup: "up", arrowdown: "down", arrowleft: "left", arrowright: "right", plus: "+",
};
/** [no Mac, nos outros, em voz alta no Mac, em voz alta nos outros]. O que falta é igual ao anterior. */
const nomes: Record<string, [string, string?, string?, string?]> = {
  meta: ["⌘", "Win", "Command", "Windows"], ctrl: ["⌃", "Ctrl", "Control"], alt: ["⌥", "Alt", "Option", "Alt"], shift: ["⇧", "Shift", "Shift"],
  escape: ["esc", "Esc", "Escape"], enter: ["↩", "Enter", "Return", "Enter"], tab: ["⇥", "Tab", "Tab"], backspace: ["⌫", "Backspace", "Delete", "Backspace"], delete: ["⌦", "Del", "Delete"], space: ["Espaço"],
  up: ["↑", "↑", "Seta para cima"], down: ["↓", "↓", "Seta para baixo"], left: ["←", "←", "Seta para a esquerda"], right: ["→", "→", "Seta para a direita"],
  home: ["Home"], end: ["End"], pageup: ["PgUp", "PgUp", "Page Up"], pagedown: ["PgDn", "PgDn", "Page Down"],
  ",": [",", ",", "Vírgula"], ".": [".", ".", "Ponto"], "-": ["-", "-", "Menos"], "=": ["=", "=", "Igual"], "+": ["+", "+", "Mais"], "/": ["/", "/", "Barra"], "\\": ["\\", "\\", "Barra invertida"],
  ";": [";", ";", "Ponto e vírgula"], "'": ["'", "'", "Apóstrofo"], "`": ["`", "`", "Crase"], "[": ["[", "[", "Colchete esquerdo"], "]": ["]", "]", "Colchete direito"],
};
/** A tecla embaixo do símbolo: com Shift ou Option, `key` já é outro caractere. */
const pontuacao: Record<string, string> = { Comma: ",", Period: ".", Minus: "-", Equal: "=", Slash: "/", Backslash: "\\", Semicolon: ";", Quote: "'", Backquote: "`", BracketLeft: "[", BracketRight: "]" };

/** O nome da tecla neste modelo, ou `null` se ela não serve para atalho. */
export function keyId(event: Tecla): string | null {
  const nome = event.key.toLowerCase(), id = apelidos[nome] ?? nome;
  if (/^[a-z]$/.test(id)) return id;
  const doCodigo = /^(?:Key|Digit|Numpad)([A-Z0-9])$/.exec(event.code)?.[1]?.toLowerCase() ?? pontuacao[event.code];
  if (doCodigo) return doCodigo;
  return /^f([1-9]|1\d|2[0-4])$/.test(id) || (id in nomes) || (id.length === 1 && id.trim()) ? id : null;
}

export function splitShortcut(shortcut: string): { mods: Set<Auxiliar>; key: string } {
  const mods = new Set<Auxiliar>();
  let key = "";
  // O "+" também é uma tecla: "mod++".
  for (const parte of shortcut.trim().toLowerCase().split(/\s*\+\s*(?=.)/)) {
    const id = parte === "+" ? "+" : apelidos[parte] ?? parte;
    if ((ordem as string[]).includes(id)) mods.add(id as Auxiliar); else if (id) key = id;
  }
  return { mods, key };
}

const montar = (mods: Set<Auxiliar>, key: string) => [...ordem.filter(m => mods.has(m)), key].filter(Boolean).join("+");

/** Uma escrita só para cada atalho: `"Shift+Mod+P"` e `"⇧⌘P"` do Mac viram `"mod+shift+p"`. */
export function normalizeShortcut(shortcut: string, platform: Platform): string {
  const { mods, key } = splitShortcut(shortcut), principal = platform === "mac" ? "meta" : "ctrl";
  if (mods.delete(principal)) mods.add("mod");
  return montar(mods, key);
}

/** O atalho que a pessoa apertou. `null` enquanto só há teclas como ⌘ e Shift. */
export function shortcutFromEvent(event: Combinacao, platform: Platform): string | null {
  const key = keyId(event);
  if (!key || (ordem as string[]).includes(key)) return null;
  const mods = new Set<Auxiliar>();
  if (event.metaKey) mods.add("meta");
  if (event.ctrlKey) mods.add("ctrl");
  if (event.altKey) mods.add("alt");
  if (event.shiftKey) mods.add("shift");
  return normalizeShortcut(montar(mods, key), platform);
}

export const matchesShortcut = (event: Combinacao, shortcut: string, platform: Platform): boolean => shortcutFromEvent(event, platform) === normalizeShortcut(shortcut, platform);

const daTecla = (id: string, platform: Platform): ShortcutToken => {
  const mac = platform === "mac", [noMac, fora = noMac, vozMac = noMac, vozFora = vozMac] = nomes[id] ?? [id.toUpperCase()];
  return { id, label: mac ? noMac : fora, spoken: mac ? vozMac : vozFora };
};

/** As teclas do atalho na ordem em que a plataforma as escreve. */
export function shortcutTokens(shortcut: string, platform: Platform): ShortcutToken[] {
  const { mods, key } = splitShortcut(normalizeShortcut(shortcut, platform)), mac = platform === "mac";
  // A Apple põe o ⌘ por último; os outros, o Ctrl primeiro.
  const fila: Auxiliar[] = mac ? ["ctrl", "alt", "shift", "mod"] : ["mod", "meta", "alt", "shift"];
  return [...fila.filter(m => mods.has(m)).map(m => m === "mod" ? mac ? "meta" : "ctrl" : m), key].filter(Boolean).map(id => daTecla(id, platform));
}

export function formatShortcut(shortcut: string, platform: Platform): { text: string; spoken: string } {
  const teclas = shortcutTokens(shortcut, platform);
  return { text: teclas.map(t => t.label).join(platform === "mac" ? "" : "+"), spoken: teclas.map(t => t.spoken).join(" ") };
}

const parado = () => () => {};
const lerPlataforma = (): Platform => /mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent) ? "mac" : "other";
/** No servidor não há como saber: vale "other" até a página acordar. */
export function usePlatform(override?: Platform): Platform {
  const daqui = useSyncExternalStore(parado, lerPlataforma, () => "other" as const);
  return override ?? daqui;
}
