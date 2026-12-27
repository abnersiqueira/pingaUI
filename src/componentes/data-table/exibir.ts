// Criados uma vez: um formatador novo por célula pesaria na rolagem.
const data = new Intl.DateTimeFormat("pt-BR");
const decimal = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 20 });

/** Texto de um valor sem `cell`; null quando está vazio ou é inválido. Inteiros ficam sem separador, porque podem ser anos ou códigos. */
export function exibir(value: unknown): string | null {
  if (value == null || Number.isNaN(value)) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : data.format(value);
  if (typeof value === "boolean") return value ? "Sim" : "Não";
  if (typeof value === "number" && !Number.isInteger(value)) return decimal.format(value);
  return String(value);
}
