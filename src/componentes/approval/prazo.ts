import { useEffect, useReducer } from "react";

export type DateLike = Date | string | number;

/** Data que não se lê vira `undefined`, em vez de derrubar a tela. */
export function lerData(valor: DateLike | undefined | null) {
  const data = valor == null ? undefined : new Date(valor);
  return data && !isNaN(+data) ? data : undefined;
}

/** "às 14:32", e com o dia quando não é hoje. */
export function escreverData(data: Date, agora: number) {
  const hoje = new Date(agora), hora = `às ${data.toLocaleTimeString("pt-BR", { timeStyle: "short" })}`;
  if (data.toDateString() === hoje.toDateString()) return hora;
  return `em ${data.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: data.getFullYear() === hoje.getFullYear() ? undefined : "numeric" })} ${hora}`;
}

/** Quanto falta, só quando ajuda: até um dia. */
export function escreverFalta(ms: number) {
  const min = Math.ceil(ms / 60_000);
  return min > 1440 ? "" : `, em ${min < 60 ? `${min} min` : `${Math.floor(min / 60)} h`}`;
}

/** A hora de agora, refeita quando o texto do prazo muda. `null` no servidor: lá a hora e o fuso são outros. */
export function useAgora(prazo: number | undefined, segundos: boolean) {
  const [volta, girar] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    if (!volta) return girar();
    const falta = (prazo ?? 0) - Date.now();
    if (falta <= 0) return;
    const passo = segundos && falta <= 60_000 ? 1000 : 60_000;
    // A folga evita acordar um instante antes da virada.
    const id = setTimeout(girar, (falta % passo || passo) + 15);
    return () => clearTimeout(id);
  }, [volta, prazo, segundos]);
  return volta ? Date.now() : null;
}
