import { useRef, type RefObject } from "react";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";

/** Tempo de ver que a tela mudou e segurar o dedo. */
const ESPERA = 350;
/**
 * Diz se o elemento já estava parado naquele lugar quando a pessoa clicou. Texto chegando acima empurra os botões, e o clique
 * mirado em um cairia no outro. `fase` nova conta como lugar novo. Sem laço: o navegador avisa quando o elemento sai de onde estava.
 */
export function useParado(ref: RefObject<HTMLElement | null>, fase: string) {
  const lugar = useRef({ x: 0, y: 0, desde: 0 });
  const mexeu = () => {
    const el = ref.current;
    if (!el) return false;
    const { left: x, top: y } = el.getBoundingClientRect(), antes = lugar.current;
    if (Math.abs(x - antes.x) + Math.abs(y - antes.y) < 4) return false;
    lugar.current = { x, y, desde: performance.now() };
    return true;
  };
  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    mexeu();
    lugar.current.desde = performance.now();
    if (!window.IntersectionObserver) return;
    let olho: IntersectionObserver | undefined, quadro = 0;
    // A área observada é a do próprio elemento, com o limite rente ao quanto aparece agora, inteiro ou cortado: qualquer passo avisa.
    const vigiar = (visto = 1) => {
      olho?.disconnect();
      mexeu();
      const { left, top, right, bottom } = el.getBoundingClientRect(), { clientWidth, clientHeight } = document.documentElement;
      let primeira = true;
      olho = new IntersectionObserver(avisos => {
        const inicial = primeira, agora = avisos[avisos.length - 1]!.intersectionRatio;
        primeira = false;
        if (!inicial || mexeu() || Math.abs(agora - visto) > .001) vigiar(agora);
      }, { rootMargin: [top, clientWidth - right, clientHeight - bottom, left].map(v => `${-Math.floor(v)}px`).join(" "), threshold: [Math.max(0, visto - .002), Math.min(1, visto + .002)] });
      olho.observe(el);
    };
    // Escondido dentro de uma área que rola, sair do lugar não muda o que se vê: aí quem avisa é a rolagem.
    const rolar = () => { cancelAnimationFrame(quadro); quadro = requestAnimationFrame(() => vigiar()); };
    vigiar();
    addEventListener("scroll", rolar, { capture: true, passive: true });
    return () => { olho?.disconnect(); cancelAnimationFrame(quadro); removeEventListener("scroll", rolar, true); };
  }, [fase]);
  // A hora do clique, e não a de agora: com a página travada, ele pode ter sido dado antes da mudança.
  return (instante: number) => { mexeu(); return Math.min(instante, performance.now()) - lugar.current.desde > ESPERA; };
}
