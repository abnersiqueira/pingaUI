/** Os valores que um controle deslizante aceita. */
export interface Degraus { min: number; max: number; step: number }

export const casasDe = (n: number) => { const [base = "", expoente = "0"] = String(n).split("e"); return Math.max(0, (base.split(".")[1]?.length ?? 0) - Number(expoente)); };
export const limitar = (v: number, de: number, ate: number) => Math.min(Math.max(v, de), ate);

/** O degrau mais perto, sem a sobra das contas com casas decimais. O máximo vale mesmo fora dos degraus. */
export function encaixar(v: number, { min, max, step }: Degraus) {
  if (v >= max || !(step > 0)) return limitar(v, min, max);
  return limitar(Number((min + Math.round((v - min) / step) * step).toFixed(Math.min(100, Math.max(casasDe(step), casasDe(min))))), min, max);
}

/** Para onde a tecla leva o valor, ou nada se ela não é daqui. */
export function porTecla(key: string, v: number, { min, max, step }: Degraus, grande = step * 10) {
  const novo = { ArrowRight: v + step, ArrowUp: v + step, ArrowLeft: v - step, ArrowDown: v - step, PageUp: v + grande, PageDown: v - grande, Home: min, End: max }[key];
  return novo === undefined ? undefined : encaixar(novo, { min, max, step });
}

export function escritor(step: number) {
  const casas = Math.min(20, casasDe(step));
  return (v: number) => v.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas });
}
