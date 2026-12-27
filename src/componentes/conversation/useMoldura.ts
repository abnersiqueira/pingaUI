import { useRef, useState, type RefObject } from "react";
import { flushSync } from "react-dom";
import { useEvento } from "../../ganchos/useEvento";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";
import { useTeclado } from "../../ganchos/useTeclado";

const iguais = <T extends object>(a: T, b: T) => (Object.keys(a) as (keyof T)[]).every(k => a[k] === b[k]);

/**
 * As medidas do que flutua: a altura do cabeçalho e da entrada, com o que ela subiu por causa do teclado do celular, a largura da barra de rolagem e a altura livre entre os dois, que só o trilho usa: sem ele, abrir não redesenha.
 * No mesmo quadro em que algo muda de tamanho: um quadro depois, a última mensagem piscaria embaixo da entrada.
 */
export function useMoldura(flutua: boolean, temEntrada: boolean, rolo: RefObject<HTMLDivElement | null>, temTrilho: boolean) {
  const cima = useRef<HTMLDivElement>(null), baixo = useRef<HTMLDivElement>(null), subiu = useRef(0);
  // Antes da primeira medida, as alturas mais comuns.
  const [medidas, setMedidas] = useState({ alto: flutua ? 52 : 0, baixo: flutua && temEntrada ? 64 : 0, rolagem: 0, livre: 0 });
  const medir = useEvento(() => {
    const r = rolo.current, alto = flutua ? cima.current?.offsetHeight ?? 0 : 0, pe = flutua && baixo.current ? baixo.current.offsetHeight + subiu.current : 0;
    const novas = { alto, baixo: pe, rolagem: r ? r.offsetWidth - r.clientWidth : 0, livre: temTrilho && r ? Math.max(0, r.clientHeight - alto - pe) : 0 };
    setMedidas(m => (iguais(m, novas) ? m : novas));
  });
  const vigia = useRef<ResizeObserver | null>(null), vistos = useRef<readonly unknown[]>([]);
  useIsoLayoutEffect(() => {
    const nos = [cima.current, baixo.current, rolo.current], agora = [...nos, flutua, temTrilho];
    if (iguais(agora, vistos.current as typeof agora)) return;
    vistos.current = agora;
    vigia.current ??= new ResizeObserver(() => flushSync(medir));
    vigia.current.disconnect();
    for (const no of nos) if (no) vigia.current.observe(no);
    medir();
  });
  useIsoLayoutEffect(() => () => { vigia.current?.disconnect(); vigia.current = null; vistos.current = []; }, []);
  useTeclado(baixo, flutua && temEntrada ? 0 : null, px => { subiu.current = px; medir(); });
  return { cima, baixo, medidas };
}
