export type CalendarView = "month" | "week" | "day" | "list";
export interface CalendarEvent {
  id: string;
  title: string;
  start: Date;
  /** Com `allDay`, o último dia, incluído. */
  end: Date;
  /** Ocupa dias inteiros; a hora de `start` e `end` não conta. */
  allDay?: boolean;
  tone?: "accent" | "success" | "warning" | "danger" | "neutral";
  /** Não se move nem muda de duração. */
  readOnly?: boolean;
}
type Semana = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export const MINUTOS = 1440;
/** Um evento mais curto que isto ocupa, no desenho, o lugar de um deste tamanho. */
export const MINIMO = 30;

export const dia = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
/** Dias e minutos de relógio: em ms, a troca do horário de verão mudaria a hora. */
export const somar = (d: Date, dias: number, minutos = 0) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + dias, d.getHours(), d.getMinutes() + minutos);
export const minutoDe = (d: Date) => d.getHours() * 60 + d.getMinutes();
export const chave = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
/** Dias de calendário de `a` até `b`. */
export const distancia = (a: Date, b: Date) => Math.round((dia(b).getTime() - dia(a).getTime()) / 864e5);

/** Fica na faixa de cima, e não na grade de horas. */
export const inteiro = (e: CalendarEvent) => Boolean(e.allDay) || e.end.getTime() - e.start.getTime() >= 864e5;
/** Terminar à meia-noite não ocupa o dia que começa. */
export const ultimoDia = (e: CalendarEvent) => e.allDay ? dia(e.end) : dia(new Date(Math.max(e.start.getTime(), e.end.getTime() - 1)));

const semana = (d: Date, comeco: Semana) => somar(dia(d), -((d.getDay() - comeco + 7) % 7));
const seguidos = (de: Date, n: number) => Array.from({ length: n }, (_, i) => somar(de, i));

export function diasDaVista(vista: CalendarView, data: Date, comeco: Semana): Date[] {
  if (vista === "day") return [dia(data)];
  if (vista === "week") return seguidos(semana(data, comeco), 7);
  const primeiro = new Date(data.getFullYear(), data.getMonth(), 1), tamanho = new Date(data.getFullYear(), data.getMonth() + 1, 0).getDate();
  if (vista === "list") return seguidos(primeiro, tamanho);
  const de = semana(primeiro, comeco);
  return seguidos(de, Math.ceil((distancia(de, primeiro) + tamanho) / 7) * 7);
}

/** A data da vista anterior (-1) ou da próxima (1). */
export const passo = (vista: CalendarView, data: Date, n: 1 | -1) =>
  vista === "day" ? somar(dia(data), n) : vista === "week" ? somar(dia(data), 7 * n) : new Date(data.getFullYear(), data.getMonth() + n, 1);

/** Um pedaço de evento em um dia da grade de horas, em minutos. */
export interface Pedaco { evento: CalendarEvent; inicio: number; fim: number; coluna: number; colunas: number; antes: boolean; depois: boolean }

/** Os que se tocam, direta ou indiretamente, dividem a largura em colunas iguais. */
export function colunas(eventos: CalendarEvent[], d: Date): Pedaco[] {
  const amanha = somar(dia(d), 1), hoje = dia(d);
  const pedacos = eventos.filter(e => !inteiro(e) && e.start < amanha && (e.end > hoje || +e.start >= +hoje)).map((evento): Pedaco => {
    const antes = evento.start < hoje, depois = evento.end > amanha;
    const inicio = Math.min(antes ? 0 : minutoDe(evento.start), MINUTOS - MINIMO);
    return { evento, inicio, fim: Math.max(evento.end >= amanha ? MINUTOS : minutoDe(evento.end), inicio + MINIMO), coluna: 0, colunas: 1, antes, depois };
  }).sort((a, b) => a.inicio - b.inicio || b.fim - a.fim);
  let grupo: Pedaco[] = [], livres: number[] = [];
  const fechar = () => { grupo.forEach(p => { p.colunas = livres.length; }); grupo = []; livres = []; };
  for (const p of pedacos) {
    if (livres.every(fim => fim <= p.inicio)) fechar();
    const vaga = livres.findIndex(fim => fim <= p.inicio);
    p.coluna = vaga < 0 ? livres.length : vaga;
    livres[p.coluna] = p.fim;
    grupo.push(p);
  }
  fechar();
  return pedacos;
}

/** Uma barra que vai do dia `de` ao dia `ate` (índices em `dias`), na linha `linha`. */
export interface Faixa { evento: CalendarEvent; de: number; ate: number; linha: number; antes: boolean; depois: boolean }

/** `primeiro` é o id do evento na mão: na primeira linha, ele nunca some atrás do "+2". */
export function faixas(eventos: CalendarEvent[], dias: Date[], primeiro?: string): Faixa[] {
  const ultimo = dias.length - 1, ocupadas: boolean[][] = [];
  return eventos
    .map(evento => ({ evento, a: distancia(dias[0]!, evento.start), b: distancia(dias[0]!, ultimoDia(evento)) }))
    .filter(({ a, b }) => a <= ultimo && b >= 0)
    .sort((x, y) => Number(y.evento.id === primeiro) - Number(x.evento.id === primeiro) || Math.max(x.a, 0) - Math.max(y.a, 0) || Number(inteiro(y.evento)) - Number(inteiro(x.evento)) || (y.b - y.a) - (x.b - x.a) || +x.evento.start - +y.evento.start)
    .map(({ evento, a, b }) => {
      const de = Math.max(a, 0), ate = Math.min(b, ultimo);
      let linha = 0;
      while (ocupadas[linha]?.slice(de, ate + 1).some(Boolean)) linha++;
      const usada = ocupadas[linha] ??= [];
      for (let i = de; i <= ate; i++) usada[i] = true;
      return { evento, de, ate, linha, antes: a < 0, depois: b > ultimo };
    });
}
