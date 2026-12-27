export const inicioDoDia = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const inicioDoMes = (d: Date, mais = 0) => new Date(d.getFullYear(), d.getMonth() + mais, 1);
export const somarDias = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
/** O mesmo dia, outro mês. 31 de janeiro mais um mês é o último dia de fevereiro. */
export const somarMeses = (d: Date, n: number) => { const m = inicioDoMes(d, n); return new Date(m.getFullYear(), m.getMonth(), Math.min(d.getDate(), new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate())); };
export const mesmoDia = (a?: Date | null, b?: Date | null) => !!a && !!b && +inicioDoDia(a) === +inicioDoDia(b);
export const mesmoMes = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();
/** `2026-05-14`, no fuso de quem lê. */
export const chaveDoDia = (d: Date) => `${String(d.getFullYear()).padStart(4, "0")}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Seis semanas, sempre: o painel não muda de altura de um mês para outro. */
export function semanasDoMes(mes: Date, inicioDaSemana = 0): Date[][] {
  const antes = (mes.getDay() - inicioDaSemana + 7) % 7;
  return Array.from({ length: 6 }, (_, s) => Array.from({ length: 7 }, (_, d) => somarDias(mes, s * 7 + d - antes)));
}

/** O dia para onde a tecla leva. Um dia desligado é pulado, no mesmo sentido; sem nenhum adiante, fica onde está. */
export function diaPelaTecla(event: { key: string; shiftKey: boolean; altKey: boolean; ctrlKey: boolean; metaKey: boolean }, dia: Date, inicioDaSemana: number, desligado: (d: Date) => boolean): Date | undefined {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  const naSemana = (dia.getDay() - inicioDaSemana + 7) % 7, passo = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 7, ArrowUp: -7 }[event.key];
  const meses = { PageDown: 1, PageUp: -1 }[event.key];
  let alvo = passo ? somarDias(dia, passo) : event.key === "Home" ? somarDias(dia, -naSemana) : event.key === "End" ? somarDias(dia, 6 - naSemana) : meses ? somarMeses(dia, meses * (event.shiftKey ? 12 : 1)) : undefined;
  if (!alvo) return;
  // Home e PageDown podem cair num dia desligado: vale o mais perto, de volta para onde se estava.
  const anda = passo ?? (alvo > dia ? -1 : 1);
  for (let i = 0; i < 400 && desligado(alvo); i++) { if (!passo && mesmoDia(alvo, dia)) break; alvo = somarDias(alvo, anda); }
  return desligado(alvo) ? dia : alvo;
}

const formatos = new Map<string, Intl.DateTimeFormat>();
/** Criar um formatador custa caro, e um mês pede 42 nomes por desenho. */
export function formatar(locale: string, opcoes: Intl.DateTimeFormatOptions) {
  const chave = locale + JSON.stringify(opcoes);
  let f = formatos.get(chave);
  if (!f) formatos.set(chave, (f = new Intl.DateTimeFormat(locale, opcoes)));
  return f;
}
export const diaPorExtenso = (d: Date, locale: string) => formatar(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(d);
export const nomeDoMes = (d: Date, locale: string) => formatar(locale, { month: "long", year: "numeric" }).format(d);
