import { useLayoutEffect, useRef, type RefObject } from "react";
import { livre as medida, quemCorta, recortar, telaLivre } from "../../pecas/aVista";
import css from "./dialog.module.css";

/** Da peça acesa até a janela. */
const ESPACO = 16;
/** Em volta da peça acesa, sem passar da área que a contém: a linha de uma tabela não acende o que está fora dela. */
const FOLGA = 4;

/**
 * Um furo no véu em volta da peça de onde a janela nasceu. O véu vira a sombra do furo: sem `mask` nem `clip-path`, o vidro da janela continua vendo o fundo.
 * Só acende com a peça inteira à vista. Segue quadro a quadro, porque a página pode mudar sem rolar nem mudar de tamanho.
 */
export function Recorte({ aberta, alvo, abertura }: { aberta: boolean; alvo: true | string | RefObject<Element | null>; abertura: RefObject<{ caminho: Element[] }> }) {
  const furo = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    // Na saída, o furo fica onde está e se apaga: a linha excluída já deu o lugar a outra.
    if (!aberta) return;
    const no = furo.current!, veu = no.parentElement!, janela = veu.nextElementSibling as HTMLElement;
    let quadro = 0, desenho: string | undefined;
    const olhar = () => {
      quadro = requestAnimationFrame(olhar);
      const { caminho } = abertura.current;
      // Se o botão foi recriado, a linha em volta ainda serve.
      const peca = alvo === true ? caminho[0] : typeof alvo === "string" ? caminho.find(n => n.isConnected)?.closest(alvo) : alvo.current;
      // O cabeçalho preso da tabela cobre as linhas sem avisar. Solto, ele fica acima de todas.
      const cabeca = peca?.closest("table, [role=grid]")?.querySelector("thead th, [role=columnheader]");
      const { left, top, right, bottom, width } = peca?.getBoundingClientRect() ?? new DOMRect(), vista = quemCorta(peca).reduce(recortar, telaLivre(no));
      const inteira = width > 0 && [left - vista.left, top - Math.max(vista.top, cabeca?.getBoundingClientRect().bottom ?? 0), vista.right - right, vista.bottom - bottom].every(sobra => sobra > -1);
      // A janela sai de cima da peça: para baixo ou, sem espaço, para cima. Se não cabe em nenhum lado, a peça não acende.
      const alta = janela.offsetHeight, tela = veu.clientHeight, meio = (tela - alta) / 2, abaixo = bottom + ESPACO, acima = top - ESPACO - alta;
      const livre = meio >= abaixo || meio <= acima || janela.offsetLeft >= right || janela.offsetLeft + janela.offsetWidth <= left;
      const y = livre ? meio : abaixo + alta <= tela - ESPACO ? abaixo : acima;
      const acesa = inteira && y >= ESPACO;
      const x1 = Math.max(left - FOLGA, vista.left), y1 = Math.max(top - FOLGA, vista.top), x2 = Math.min(right + FOLGA, vista.right), y2 = Math.min(bottom + FOLGA, vista.bottom), canto = acesa && getComputedStyle(peca!).borderRadius;
      const novo = acesa ? `left:${x1}px;top:${y1}px;width:${x2 - x1}px;height:${y2 - y1}px;border-radius:${canto === "0px" ? "calc(8px * var(--g-round))" : canto}` : "";
      const margem = acesa && !livre ? `${y}px auto auto` : "";
      if (desenho === (desenho = novo + margem)) return;
      veu.toggleAttribute("data-lit", acesa);
      no.style.cssText = novo;
      janela.style.margin = margem;
    };
    olhar();
    return () => cancelAnimationFrame(quadro);
  }, [aberta, alvo, abertura]);
  return <i ref={furo} className={`${css.furo} ${medida}`} />;
}
