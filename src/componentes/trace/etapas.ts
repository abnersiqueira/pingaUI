import type { Escolha, TraceStatus, TraceStep } from "./tipos";

export const problema = (s: TraceStatus) => s === "error" || s === "timeout";
export const terminou = (s: TraceStatus) => s !== "pending" && s !== "running" && s !== "waiting";
const pedeOlhar = (p: TraceStep): boolean => problema(p.status) || p.status === "waiting" || Boolean(p.steps?.some(pedeOlhar));
/** Falha abre a própria etapa; falha ou espera lá dentro abre as de fora. */
export const abreSozinho = (p: TraceStep) => problema(p.status) || Boolean(p.steps?.some(pedeOlhar));

export function achar(steps: TraceStep[], id: string): TraceStep | undefined {
  for (const p of steps) {
    const achado = p.id === id ? p : p.steps && achar(p.steps, id);
    if (achado) return achado;
  }
}

/** A mesma etapa, mesmo que o objeto seja outro. Função nova não conta: a ação sempre usa a mais nova. */
export function mesma(a: TraceStep, b: TraceStep): boolean {
  if (a === b) return true;
  return (Object.keys({ ...a, ...b }) as (keyof TraceStep)[]).every(k => {
    const x = a[k], y = b[k];
    if (k === "steps" && a.steps && b.steps) return a.steps.length === b.steps.length && a.steps.every((p, i) => mesma(p, b.steps![i]!));
    return Object.is(x, y) || (typeof x === "function" && typeof y === "function");
  });
}

/** Junta em grupos as concluídas seguidas, menos as últimas `manter`. O resto fica à vista, na ordem. */
export function agrupar(steps: TraceStep[], manter: number | undefined, escolha: Escolha): (TraceStep | TraceStep[])[] {
  if (manter === undefined) return steps;
  const feitas = steps.filter(p => p.status === "success"), aVista = new Set(feitas.slice(Math.max(0, feitas.length - manter)));
  const itens: (TraceStep | TraceStep[])[] = [];
  for (const p of steps) {
    const ultimo = itens.at(-1);
    if (p.status !== "success" || aVista.has(p) || abreSozinho(p) || escolha[`solta:${p.id}`]) itens.push(p);
    else if (Array.isArray(ultimo)) ultimo.push(p);
    else itens.push([p]);
  }
  // Um grupo de uma só ocuparia o mesmo lugar que ela.
  return itens.map(i => Array.isArray(i) && i.length === 1 ? i[0]! : i);
}

/** Etapas ao mesmo tempo não somam: com a hora de todas, conta do começo da primeira ao fim da última. */
export function tempoTotal(steps: TraceStep[]): number | undefined {
  const medidas = steps.filter(p => p.duration !== undefined);
  if (!medidas.length) return undefined;
  if (medidas.some(p => p.startedAt === undefined)) return medidas.reduce((soma, p) => soma + p.duration!, 0);
  return Math.max(...medidas.map(p => p.startedAt! + p.duration!)) - Math.min(...medidas.map(p => p.startedAt!));
}
