import { digitosConferem, mascarar } from "./mascara";

export const mascaraCnpj = "##.###.###/####-##";
/** O CNPJ limpo e em maiúsculas, ou vazio se não tem a forma de um. */
function ler(value: string | null | undefined) {
  const limpo = (value ?? "").replace(/[.\-/\s]/g, "");
  return /^[A-Za-z\d]{12}\d{2}$/.test(limpo) ? limpo.toUpperCase() : "";
}

/** `"12ABC34501DE35"` vira `"12.ABC.345/01DE-35"`. Texto que não é um CNPJ inteiro volta como veio. */
export function formatCnpj(value: string | null | undefined): string {
  return mascarar(ler(value), mascaraCnpj) || (value ?? "");
}
export function isValidCnpj(value: string | null | undefined): boolean {
  const limpo = ler(value);
  return /[^0]/.test(limpo) && digitosConferem(limpo, 9);
}
