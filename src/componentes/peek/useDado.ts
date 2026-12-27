import { useEffect, useRef, useState } from "react";
import { useEvento } from "../../ganchos/useEvento";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";

type Resposta<T> = { id: string; item: T | null | undefined } | { id: string; erro: unknown };
/** Trocas mais próximas que isto são alguém passando pela lista: o pedido espera ela parar. */
const PASSANDO = 150;

/** O dado do item. A resposta guarda de quem é: a de outro item nunca chega à tela. */
export function useDado<T>(id: string | null, getItem: ((id: string, signal: AbortSignal) => T | null | undefined | Promise<T | null | undefined>) | undefined) {
  const [resposta, setResposta] = useState<Resposta<T>>(), [vez, setVez] = useState(0), troca = useRef(-Infinity);
  const pedir = useEvento((sinal: AbortSignal) => {
    const chegou = (r: { item: T | null | undefined } | { erro: unknown }) => { if (!sinal.aborted) setResposta({ id: id!, ...r }); };
    try {
      const item = getItem!(id!, sinal);
      if (item && typeof (item as Promise<T>).then === "function") (item as Promise<T>).then(i => chegou({ item: i }), (erro: unknown) => chegou({ erro }));
      else chegou({ item: item as T });
    } catch (erro) { chegou({ erro }); }
  });
  const tem = Boolean(getItem);
  // Antes da pintura: um dado que já está na mão não passa pelo esqueleto.
  useIsoLayoutEffect(() => {
    if (id === null || !tem) return;
    setResposta(r => (r && "erro" in r ? undefined : r));
    const agora = performance.now(), passando = agora - troca.current < PASSANDO, fim = new AbortController();
    troca.current = agora;
    const espera = passando ? window.setTimeout(pedir, PASSANDO, fim.signal) : 0;
    if (!passando) pedir(fim.signal);
    return () => { clearTimeout(espera); fim.abort(); };
  }, [id, vez, tem, pedir]);
  useEffect(() => { if (id === null) troca.current = -Infinity; }, [id]);
  return { resposta: resposta?.id === id ? resposta : undefined, repetir: () => { troca.current = -Infinity; setVez(v => v + 1); } };
}
