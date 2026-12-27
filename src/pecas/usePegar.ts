import { useEffect, useRef, type PointerEvent, type RefObject } from "react";

export interface Pegada { id: string; x: number; y: number; dx: number; dy: number; width: number; height: number }
interface Acoes {
  pegar: (pegada: Pegada) => void;
  /** A cada movimento e a cada quadro de rolagem automática. */
  arrastar: (x: number, y: number) => void;
  soltar: (salvar: boolean) => void;
}

const controles = "button, input, select, textarea, [contenteditable]:not([contenteditable='false'])";

/**
 * O gesto de pegar um cartão ou um evento. Com mouse, depois de 5 px. Em toque, depois de segurar 250 ms parado: antes disso, o dedo rola a página.
 */
export function usePegar(acoes: RefObject<Acoes>) {
  const parar = useRef<(() => void) | null>(null);
  useEffect(() => () => parar.current?.(), []);
  return (e: PointerEvent<HTMLElement>, id: string) => {
    // O que se pega pode ser ele mesmo um botão; um controle dentro dele, não pega.
    const controle = (e.target as Element).closest(controles);
    if (e.button || !e.isPrimary || (controle && controle !== e.currentTarget)) return;
    parar.current?.();
    const cartao = e.currentTarget, toque = e.pointerType === "touch", x0 = e.clientX, y0 = e.clientY, { pointerId } = e;
    const ouvir = new AbortController(), opcoes = { signal: ouvir.signal };
    let pego = false, x = x0, y = y0, espera = 0, quadro = 0;
    const fim = () => { ouvir.abort(); clearTimeout(espera); cancelAnimationFrame(quadro); parar.current = null; };
    const terminar = (salvar: boolean) => {
      fim();
      if (!pego) return;
      // O clique que vem depois de soltar abriria o link do cartão.
      const engolir = (c: MouseEvent) => { c.preventDefault(); c.stopPropagation(); };
      addEventListener("click", engolir, { capture: true, once: true });
      setTimeout(() => removeEventListener("click", engolir, true));
      acoes.current!.soltar(salvar);
    };
    parar.current = () => terminar(false);
    const seguir = () => { acoes.current!.arrastar(x, y); quadro = requestAnimationFrame(seguir); };
    const pegar = () => {
      pego = true;
      const r = cartao.getBoundingClientRect();
      acoes.current!.pegar({ id, x, y, dx: x0 - r.left, dy: y0 - r.top, width: r.width, height: r.height });
      quadro = requestAnimationFrame(seguir);
    };
    if (toque) espera = window.setTimeout(pegar, 250);

    addEventListener("pointermove", m => {
      if (m.pointerId !== pointerId) return;
      x = m.clientX; y = m.clientY;
      if (pego) return;
      const andou = Math.hypot(x - x0, y - y0);
      if (toque ? andou > 8 : andou > 5) { if (toque) fim(); else pegar(); }
    }, opcoes);
    addEventListener("pointerup", u => { if (u.pointerId === pointerId) terminar(true); }, opcoes);
    addEventListener("pointercancel", c => { if (c.pointerId === pointerId) terminar(false); }, opcoes);
    addEventListener("keydown", k => { if (pego && k.key === "Escape") { k.preventDefault(); k.stopPropagation(); terminar(false); } }, { ...opcoes, capture: true });
    // Com o cartão na mão, o dedo não rola a página nem abre o menu do sistema. No próprio cartão: mesmo fora do DOM, é ele que recebe o toque.
    cartao.addEventListener("touchmove", t => { if (pego) t.preventDefault(); }, { ...opcoes, passive: false });
    cartao.addEventListener("contextmenu", c => { if (toque) c.preventDefault(); }, opcoes);
    // O navegador arrastaria o link ou a imagem do cartão.
    cartao.addEventListener("dragstart", d => d.preventDefault(), opcoes);
  };
}
