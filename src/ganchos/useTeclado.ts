import { useEffect, type RefObject } from "react";
import { useEvento } from "./useEvento";

/** O que se vê da página: com o teclado do celular aberto, menos que a janela. */
export function areaVisivel() {
  const v = window.visualViewport;
  return v ? { topo: v.offsetTop, fundo: v.offsetTop + v.height } : { topo: 0, fundo: innerHeight };
}

/**
 * O teclado do celular cobre o fim da página sem avisar o CSS. Com o foco aqui, a peça sobe só o que ele cobriria,
 * para o botão de enviar continuar à vista, e o texto cresce menos. `folga` é o espaço até o teclado; com `null`, outra peça cuida disso.
 */
export function useTeclado(raiz: RefObject<HTMLElement | null>, folga: number | null = 8, aoSubir?: (px: number) => void) {
  const avisar = useEvento((px: number) => aoSubir?.(px));
  useEffect(() => {
    const v = window.visualViewport, el = raiz.current;
    if (!v || !el || folga === null) return;
    let subiu = 0;
    const ajustar = () => {
      // Zoom com os dedos também encolhe a área visível.
      const aberto = innerHeight - v.height > 120 && v.scale < 1.05 && el.contains(document.activeElement);
      if (!aberto && !subiu && !el.style.getPropertyValue("--_visivel")) return;
      if (aberto) el.style.setProperty("--_visivel", `${Math.round(v.height)}px`); else el.style.removeProperty("--_visivel");
      const { top, bottom } = el.getBoundingClientRect(), { topo, fundo } = areaVisivel();
      const novo = aberto ? Math.max(0, Math.min(Math.ceil(bottom + subiu - fundo + folga), Math.floor(top + subiu - topo))) : 0;
      if (novo === subiu) return;
      subiu = novo;
      el.style.translate = novo ? `0 ${-novo}px` : "";
      avisar(novo);
    };
    const ouvir = (ligar: "addEventListener" | "removeEventListener") => {
      v[ligar]("resize", ajustar);
      v[ligar]("scroll", ajustar);
      window[ligar]("scroll", ajustar, { capture: true, passive: true });
      el[ligar]("focusin", ajustar);
    };
    // Só depois de saber para onde o foco foi: entre dois botões daqui, nada se mexe.
    const sair = () => { requestAnimationFrame(ajustar); };
    ouvir("addEventListener");
    el.addEventListener("focusout", sair);
    return () => { ouvir("removeEventListener"); el.removeEventListener("focusout", sair); el.style.translate = ""; if (subiu) avisar(0); };
  }, [raiz, folga, avisar]);
}
