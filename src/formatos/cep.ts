import { mascarar } from "./mascara";

export const mascaraCep = "#####-###";
const limpar = (value: string | null | undefined) => (value ?? "").replace(/[.\-\s]/g, "");

/** `"01310100"` vira `"01310-100"`. Texto que não é um CEP inteiro volta como veio. */
export function formatCep(value: string | null | undefined): string {
  const limpo = limpar(value);
  return /^\d{8}$/.test(limpo) ? mascarar(limpo, mascaraCep) : (value ?? "");
}
/** Só o tamanho é conferido: não diz se o CEP existe. */
export function isValidCep(value: string | null | undefined): boolean {
  const limpo = limpar(value);
  return /^\d{8}$/.test(limpo) && /[^0]/.test(limpo);
}
