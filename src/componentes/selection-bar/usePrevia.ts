import { useEffect, type RefObject } from "react";

/** Enquanto uma ação que não alcança todos está sob o ponteiro ou o foco, marca as linhas à vista: quem entra e quem fica de fora. Vale para qualquer lista com `data-row-id`. */
export function usePrevia(caixa: () => HTMLElement | null | undefined, alcanca: readonly string[] | undefined, itens: RefObject<readonly string[] | undefined>) {
  useEffect(() => {
    const area = alcanca && caixa();
    if (!area) return;
    const dentro = new Set(alcanca), linhas = () => area.querySelectorAll<HTMLElement>("[data-row-id]");
    const marcar = () => linhas().forEach(linha => {
      const id = linha.dataset.rowId!, escolhida = itens.current ? itens.current.includes(id) : linha.getAttribute("aria-selected") === "true";
      if (dentro.has(id)) linha.dataset.preview = "in"; else if (escolhida) linha.dataset.preview = "out";
    });
    marcar();
    // Uma lista longa monta linhas novas ao rolar.
    const olho = new MutationObserver(marcar);
    olho.observe(area, { childList: true, subtree: true });
    return () => { olho.disconnect(); linhas().forEach(linha => { delete linha.dataset.preview; }); };
  }, [alcanca, caixa, itens]);
}
