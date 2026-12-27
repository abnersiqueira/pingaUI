import type { TimelineEvent } from "./timeline";

export interface Dia { chave: string; nome: string; eventos: TimelineEvent[] }

/** Tudo no fuso pedido, e não no do aparelho: o servidor e o navegador escrevem o mesmo. */
export function relogio(now: number, locale: string, timeZone: string) {
  const partes = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" });
  const hora = new Intl.DateTimeFormat(locale, { timeZone, hour: "2-digit", minute: "2-digit" });
  const nome = new Intl.DateTimeFormat(locale, { timeZone, weekday: "long", day: "numeric", month: "long" }), comAno = new Intl.DateTimeFormat(locale, { timeZone, weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const perto = new Intl.RelativeTimeFormat(locale, { numeric: "auto" }), curto = (n: number, unit: string) => new Intl.NumberFormat(locale, { style: "unit", unit, unitDisplay: "narrow" }).format(n).replace(/\s?min$/, "m").replace(/\s/g, "");
  const chave = (ms: number) => partes.format(ms), hoje = chave(now), diaMs = (c: string) => Date.parse(`${c}T00:00:00Z`);
  const grande = (texto: string) => texto.charAt(0).toLocaleUpperCase(locale) + texto.slice(1);
  const nomeDoDia = (c: string, ms: number) => {
    const distancia = Math.round((diaMs(c) - diaMs(hoje)) / 864e5);
    if (Math.abs(distancia) <= 1) return grande(perto.format(distancia, "day"));
    return (c.slice(0, 4) === hoje.slice(0, 4) ? nome : comAno).format(ms);
  };
  return {
    /** Do mais novo ao mais antigo, um grupo por dia. */
    dias(events: TimelineEvent[]) {
      const grupos = new Map<string, Dia>();
      for (const evento of [...events].map(e => ({ e, ms: new Date(e.at).getTime() })).filter(({ ms }) => !Number.isNaN(ms)).sort((a, b) => b.ms - a.ms)) {
        const c = chave(evento.ms), dia = grupos.get(c);
        if (dia) dia.eventos.push(evento.e); else grupos.set(c, { chave: c, nome: nomeDoDia(c, evento.ms), eventos: [evento.e] });
      }
      return [...grupos.values()];
    },
    quando(at: string | number) {
      const ms = new Date(at).getTime(), min = Math.floor((now - ms) / 60_000), h = Math.floor(min / 60), completo = `${nome.format(ms)}, ${hora.format(ms)}`;
      const relativo = chave(ms) === hoje && min >= 0;
      return {
        iso: new Date(ms).toISOString(),
        curto: !relativo ? hora.format(ms) : min < 1 ? grande(perto.format(0, "second")) : min < 60 ? curto(min, "minute") : curto(h, "hour"),
        inteiro: relativo ? `${min < 1 ? perto.format(0, "second") : min < 60 ? perto.format(-min, "minute") : perto.format(-h, "hour")}, ${completo}` : completo,
      };
    },
  };
}
