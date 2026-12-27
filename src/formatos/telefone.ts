import { semInvisiveis } from "./mascara";

/** No Brasil, `numero` vai sem o 55; fora dele, com o código do país. */
export interface Telefone { brasil: boolean; numero: string }

export const dddExiste = (ddd: string) => /^([14689][1-9]|2[12478]|3[1-578]|5[1345]|7[134579])$/.test(ddd);

const PAIS = /^(?:1|7|2[07]|3[0-469]|4[013-9]|5[1-8]|6[0-6]|8[1246]|9[0-58]|(?:2[1-69]|3[578]|42|5[09]|6[7-9]|8[0578]|9[679])\d)/;
/** O número de fora com o código do país separado. */
export const separar = (numero: string) => numero.replace(PAIS, "$& ").trim();

/** `011` é o 11 discado à moda antiga; `0800` continua inteiro. */
export const semZero = (numero: string) => (numero.startsWith("0") && dddExiste(numero.slice(1, 3)) ? numero.slice(1) : numero);

/** Lê um texto digitado ou colado, sem dizer se o número é válido. `null` quando não há número ou há letras no meio dele, como em "ramal 12". */
export function lerColagem(texto: string): Telefone | null {
  const [, antes = "", trecho] = /^(\D*)(\d(?:.*\d)?)/s.exec(semInvisiveis(texto)) ?? [];
  if (!trecho || /\p{L}/u.test(trecho)) return null;
  let numero = trecho.replace(/\D/g, "");
  if (antes.includes("+") || numero.startsWith("00")) {
    // "+44 (0)20…": o zero só serve para quem liga de dentro do país.
    numero = trecho.replace("(0)", "").replace(/\D/g, "").replace(/^(00)+/, "");
    return numero.startsWith("55") ? { brasil: true, numero: semZero(numero.slice(2)) } : { brasil: false, numero };
  }
  numero = semZero(numero);
  if (numero.startsWith("55")) {
    const resto = semZero(numero.slice(2));
    // "(55) 3223…" é o DDD; "(55) 11 9…" é o país.
    const grupo = /\(\s*$/.test(antes) ? /^0?55\s*\)\D*(\d+)/.exec(trecho)?.[1] : undefined;
    if ((resto.length === 10 || resto.length === 11) && (!grupo || dddExiste(grupo.replace(/^0/, "")))) numero = resto;
  }
  return { brasil: true, numero };
}

/** Lê um valor do sistema: só algarismos já traz o código do país. `null` se tem outra coisa além de um telefone. */
export function lerValor(value: string): Telefone | null {
  const texto = semInvisiveis(value);
  if (!/^[\d\s()+\-./]*$/.test(texto)) return null;
  return lerColagem(/^\d/.test(texto) && !/\D/.test(texto) && !texto.startsWith("00") ? `+${texto}` : texto);
}

export const limpo = ({ brasil, numero }: Telefone) => (brasil && numero ? `55${numero}` : numero);

export function mostrar({ brasil, numero }: Telefone): string {
  if (!brasil) return numero && `+${separar(numero)}`;
  // Sem o +55, dois zeros na frente seriam lidos como ligação para fora.
  if (numero.startsWith("00")) return `+55 ${numero}`;
  const ddd = numero.slice(0, 2), resto = numero.slice(2);
  if (!resto || !dddExiste(ddd)) return numero;
  const corte = resto.length > 8 ? 5 : resto.length - 4;
  return `(${ddd}) ${corte > 0 ? `${resto.slice(0, corte)}-${resto.slice(corte)}` : resto}`;
}

export function valido({ brasil, numero }: Telefone): boolean {
  if (brasil) return dddExiste(numero.slice(0, 2)) && /^..(9\d{8}|[2-9]\d{7})$/.test(numero);
  return numero.startsWith("1") ? /^1[2-9][0-8]\d{8}$/.test(numero) : PAIS.test(numero) && /^\d{8,15}$/.test(numero);
}

/** `"5511987654321"` vira `"(11) 98765-4321"`; de fora do Brasil, `"+351 912345678"`. Texto que não é um telefone volta como veio. */
export function formatPhone(value: string | null | undefined): string {
  const lido = lerValor(value ?? "");
  return lido && valido(lido) ? mostrar(lido) : (value ?? "");
}
export function isValidPhone(value: string | null | undefined): boolean {
  const lido = lerValor(value ?? "");
  return lido !== null && valido(lido);
}
/** Para base brasileira antiga, sem o código do país: lê como quem cola no campo e devolve o valor limpo, ou `null`. */
export function parsePhone(texto: string | null | undefined): string | null {
  const lido = lerColagem(texto ?? "");
  return lido && valido(lido) ? limpo(lido) : null;
}
