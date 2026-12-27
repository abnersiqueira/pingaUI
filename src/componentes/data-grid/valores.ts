import { semInvisiveis } from "../../formatos/mascara";
import { emCentavos, formatMoney } from "../../formatos/reais";
import { semAcento } from "../../pecas/busca";
import { exibir } from "../data-table/exibir";
import { semFormula } from "./tsv";

export type DataGridColumnType = "text" | "number" | "money" | "date" | "select" | "checkbox";
/** O que ler e mostrar precisam saber da coluna. */
export interface Leitor<T> {
  type?: DataGridColumnType;
  options?: readonly { value: string; label: string }[];
  format?: (value: unknown, row: T) => string;
  parse?: (text: string, row: T) => unknown;
}

// Criados uma vez: um formatador novo por célula pesaria na rolagem.
const comMilhar = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 20 });
const semMilhar = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 20, useGrouping: false });
const comCentavos = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 20, useGrouping: false });

export const vazio = (v: unknown) => v == null || v === "" || Number.isNaN(v);
export const mesmo = (a: unknown, b: unknown) => Object.is(a, b) || (vazio(a) && vazio(b));

/** Aceita o que se digita e o que as planilhas copiam: milhar, R$, negativo entre parênteses. Um número grande demais para caber exato é recusado, e não arredondado. */
export function lerNumero(texto: string): number | undefined {
  const [, abre, sinal, corpo = "", expoente = "", fecha] = /^(\()?([+-]?)((?=[.,]?\d)[\d.,]+)(e[+-]?\d+)?(\))?$/i.exec(semInvisiveis(texto).replace(/\s|R\$/gi, "").replace(/[−–]/, "-")) ?? [];
  if (!corpo || Boolean(abre) !== Boolean(fecha) || (abre && sinal)) return;
  let n = corpo;
  if (/^[1-9]\d{0,2}(\.\d{3})+(,\d*)?$/.test(n)) n = n.replace(/\./g, "").replace(",", ".");
  // O formato dos Estados Unidos. Uma vírgula só é decimal: "1,234" fica para a leitura simples.
  else if (/^[1-9]\d{0,2}(,\d{3}){2,}$|^[1-9]\d{0,2}(,\d{3})+\.\d*$/.test(n)) n = n.replace(/,/g, "");
  else if (/^\d*[.,]?\d*$/.test(n)) n = n.replace(",", ".");
  else return;
  const valor = Number(n + expoente);
  if (!(Math.abs(valor) <= Number.MAX_SAFE_INTEGER)) return;
  return valor && (abre || sinal === "-") ? -valor : valor;
}

/** Lê como se escreve no Brasil, com ou sem ano, e devolve `aaaa-mm-dd`. A hora, se vier, é deixada de fora. */
export function lerData(texto: string): string | undefined {
  const t = semInvisiveis(texto).replace(/[T ]+\d{1,2}:.*$/, "");
  const iso = /^(\d{4})-(\d\d)-(\d\d)$/.exec(t), br = /^(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{4}|\d\d))?$/.exec(t) ?? /^(\d\d)(\d\d)(\d{4}|\d\d)$/.exec(t);
  if (!iso && !br) return;
  const [dia, mes] = iso ? [iso[3], iso[2]] : [br![1], br![2]];
  let ano = Number(iso ? iso[1] : (br![3] ?? new Date().getFullYear()));
  if (!iso && br![3]?.length === 2) ano += ano < 50 ? 2000 : 1900;
  const data = new Date(Date.UTC(ano, Number(mes) - 1, Number(dia)));
  // 31/02 viraria 03/03.
  return ano >= 1000 && data.getUTCDate() === Number(dia) && data.getUTCMonth() === Number(mes) - 1 ? data.toISOString().slice(0, 10) : undefined;
}

const SIM = /^(sim|s|verdadeiro|true|1|x)$/, NAO = /^(nao|n|falso|false|0|)$/;
const nomeDe = (coluna: Leitor<never>, value: unknown) => coluna.options?.find(o => o.value === value)?.label;

/** Como a célula aparece. */
export function mostrar<T>(coluna: Leitor<T>, value: unknown, row: T): string {
  if (coluna.format) return coluna.format(value, row);
  if (vazio(value)) return "";
  if (coluna.type === "number" && typeof value === "number") return comMilhar.format(value);
  if (coluna.type === "money" && typeof value === "number") return formatMoney(value);
  if (coluna.type === "date" && typeof value === "string") return value.replace(/^(\d{4})-(\d\d)-(\d\d).*$/, "$3/$2/$1");
  return nomeDe(coluna as Leitor<never>, value) ?? exibir(value) ?? "";
}

/** Como a célula sai no Ctrl+C e entra no editor: sem R$ nem milhar, para a planilha ler como número. */
export function copiar<T>(coluna: Leitor<T>, value: unknown, row: T): string {
  if (!coluna.format && typeof value === "number") return coluna.type === "money" ? comCentavos.format(value) : semMilhar.format(value);
  return mostrar(coluna, value, row);
}
/** Número e data não viram fórmula; o resto passa pela proteção. */
export const paraPlanilha = <T,>(coluna: Leitor<T>, value: unknown, row: T) =>
  !coluna.format && typeof value === "number" ? copiar(coluna, value, row) : semFormula(copiar(coluna, value, row));

export const valorVazio = (type?: DataGridColumnType) => (type === "checkbox" ? false : type && type !== "text" ? null : "");

/** `undefined` quando o texto não serve para a coluna. */
export function ler<T>(coluna: Leitor<T>, texto: string, row: T): unknown {
  if (coluna.parse) return coluna.parse(texto, row);
  const { type } = coluna, limpo = semAcento(semInvisiveis(texto));
  if (!type || type === "text") return texto;
  if (type === "checkbox") return SIM.test(limpo) ? true : NAO.test(limpo) ? false : undefined;
  if (!limpo) return null;
  if (type === "date") return lerData(texto);
  if (type === "select") return coluna.options?.find(o => semAcento(o.label) === limpo || semAcento(o.value) === limpo)?.value;
  const n = lerNumero(texto);
  return n !== undefined && type === "money" ? emCentavos(n)! / 100 : n;
}
