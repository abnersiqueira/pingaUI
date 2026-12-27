import { digitosConferem, mascarar } from "./mascara";

export const mascaraCpf = "###.###.###-##";
const limpar = (value: string | null | undefined) => (value ?? "").replace(/[.\-\s]/g, "");

/** `"12345678909"` vira `"123.456.789-09"`. Texto que não é um CPF inteiro volta como veio. */
export function formatCpf(value: string | null | undefined): string {
  const limpo = limpar(value);
  return /^\d{11}$/.test(limpo) ? mascarar(limpo, mascaraCpf) : (value ?? "");
}
export function isValidCpf(value: string | null | undefined): boolean {
  const limpo = limpar(value);
  return /^\d{11}$/.test(limpo) && !/^(\d)\1+$/.test(limpo) && digitosConferem(limpo, 11);
}
