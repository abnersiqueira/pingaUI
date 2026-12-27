import { decifrar } from "./limpar";

/** Um endereço já conferido. `host` é o domínio de verdade: letra parecida aparece como `xn--…`. */
export interface Endereco { href: string; host: string }

const ESQUEMAS = ["http:", "https:", "mailto:", "tel:"];

/** Endereço que pode virar link, ou `null`. Caminho interno não vira: um "/sair" escrito pela IA levaria a pessoa a uma ação do sistema. */
export function lerEndereco(bruto: string): Endereco | null {
  try {
    const url = new URL(decifrar(bruto).trim());
    if (!ESQUEMAS.includes(url.protocol) || url.username || url.password) return null;
    return { href: url.href, host: url.host || url.pathname };
  } catch {
    return null;
  }
}

/** Imagem só carrega sozinha por https e de uma origem que o sistema liberou, letra por letra. */
export const imagemLiberada = (href: string, origens: readonly string[] = []) => {
  const url = new URL(href);
  return url.protocol === "https:" && origens.includes(url.origin);
};
