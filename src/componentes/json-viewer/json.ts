import { semAcento } from "../../pecas/busca";

export type JsonValueType = "object" | "array" | "string" | "number" | "boolean" | "null" | "other";

export const tipoDe = (v: unknown): JsonValueType => (v === null ? "null" : Array.isArray(v) ? "array" : ["object", "string", "number", "boolean"].includes(typeof v) ? typeof v as JsonValueType : "other");
/** `root["a b"][1].c`: dá para colar no código. */
const caminho = (pai: string, chave: string | number) => (typeof chave === "number" ? `${pai}[${chave}]` : /^[\p{L}_$][\p{L}\p{N}_$]*$/u.test(chave) ? `${pai}.${chave}` : `${pai}[${JSON.stringify(chave)}]`);

export const quantos = (v: unknown) => (Array.isArray(v) ? v.length : v && typeof v === "object" ? Object.keys(v).length : 0);
export const contar = (v: unknown) => { const n = quantos(v), nome = Array.isArray(v) ? (n === 1 ? "item" : "itens") : n === 1 ? "chave" : "chaves"; return `${n.toLocaleString("pt-BR")} ${nome}`; };
export const texto = (v: unknown) => (typeof v === "string" ? JSON.stringify(v) : typeof v === "bigint" ? `${v}n` : String(v));

/** O que vai para a área de transferência. Uma volta para si mesmo não derruba a cópia. */
export function copiavel(v: unknown) {
  if (v === null || typeof v !== "object") return typeof v === "string" ? v : String(v);
  try { return JSON.stringify(v, (_, x: unknown) => (typeof x === "bigint" ? String(x) : x), 2); } catch { return String(v); }
}

export interface No {
  path: string;
  chave: string | number;
  valor: unknown;
  tipo: JsonValueType;
  nivel: number;
  lugar: number;
  total: number;
  pai?: string;
  abre: boolean;
  /** No lugar de um valor: quantos ainda não aparecem dentro de `pai`. */
  faltam?: number;
}

function* filhos(no: No, acima: ReadonlySet<unknown>): Generator<No> {
  const v = no.valor as Record<string, unknown> | unknown[], total = quantos(v), dentro = new Set([...acima, v]);
  let lugar = 0;
  for (const chave of Array.isArray(v) ? v.keys() : Object.keys(v)) {
    const valor = (v as Record<string | number, unknown>)[chave], tipo = tipoDe(valor), volta = dentro.has(valor) && typeof valor === "object" && valor !== null;
    yield { path: caminho(no.path, chave), chave, valor: volta ? "↻" : valor, tipo: volta ? "other" : tipo, nivel: no.nivel + 1, lugar: ++lugar, total, pai: no.path, abre: !volta && quantos(valor) > 0 };
  }
}
export const raizDe = (data: unknown, rootName: string): No => ({ path: rootName, chave: rootName, valor: data, tipo: tipoDe(data), nivel: 0, lugar: 1, total: 1, abre: quantos(data) > 0 });

/** As linhas à vista, na ordem. */
export function linhas(raiz: No, abertos: ReadonlySet<string>, limiteDe: (path: string) => number): No[] {
  const saida: No[] = [];
  const andar = (no: No, acima: ReadonlySet<unknown>) => {
    saida.push(no);
    if (!no.abre || !abertos.has(no.path)) return;
    const limite = limiteDe(no.path), total = quantos(no.valor), dentro = new Set([...acima, no.valor]);
    for (const f of filhos(no, acima)) {
      if (f.lugar > limite) { saida.push({ ...f, path: `${no.path} …`, abre: false, faltam: total - limite }); return; }
      andar(f, dentro);
    }
  };
  andar(raiz, new Set());
  return saida;
}

/** Tudo o que há no JSON, aberto ou não. */
export function* todos(raiz: No, acima: ReadonlySet<unknown> = new Set()): Generator<No> {
  yield raiz;
  if (!raiz.abre) return;
  const dentro = new Set([...acima, raiz.valor]);
  for (const f of filhos(raiz, acima)) yield* todos(f, dentro);
}
export const ateONivel = (raiz: No, nivel: number) => { const achados: string[] = []; for (const no of todos(raiz)) if (no.abre && no.nivel < nivel) achados.push(no.path); return achados; };

export interface Achado { path: string; /** Do mais de fora ao pai, com a posição do filho em cada um. */ acima: { path: string; lugar: number }[] }
export function buscar(raiz: No, busca: string): Achado[] {
  const quer = semAcento(busca.trim()), achados: Achado[] = [], trilha: No[] = [], tem = (t: string) => semAcento(t).includes(quer);
  if (!quer) return achados;
  for (const no of todos(raiz)) {
    trilha.length = no.nivel;
    trilha.push(no);
    const folha = no.tipo !== "object" && no.tipo !== "array";
    if ((no.nivel && tem(String(no.chave))) || (folha && tem(texto(no.valor)))) achados.push({ path: no.path, acima: trilha.slice(0, -1).map((p, i) => ({ path: p.path, lugar: trilha[i + 1]!.lugar })) });
  }
  return achados;
}
