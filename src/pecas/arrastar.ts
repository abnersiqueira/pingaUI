import type { PointerEvent } from "react";

interface Gesto {
  mover: (px: number) => void;
  /** `valeu` é falso quando o gesto foi cancelado. Velocidade em px por ms. */
  soltar: (px: number, velocidade: number, valeu: boolean) => void;
}

/** Um arraste para os lados (ou na altura, com `y`), a partir de 3 px. Devolve como cancelar; Esc também cancela. */
export function arrastar(e: PointerEvent<HTMLElement>, { mover, soltar }: Gesto, eixo: "x" | "y" = "x"): (() => void) | undefined {
  if (e.button || !e.isPrimary) return;
  const alvo = e.currentTarget, onde = (p: { clientX: number; clientY: number }) => (eixo === "x" ? p.clientX : p.clientY), x0 = onde(e), { pointerId } = e, ouvir = new AbortController(), opcoes = { signal: ouvir.signal, capture: true };
  let x = x0, andou = false, marcas = [{ t: e.timeStamp, x }];
  const terminar = (valeu: boolean, agora = 0) => {
    if (ouvir.signal.aborted) return;
    ouvir.abort();
    if (!andou) return;
    // Quem para antes de soltar não está lançando.
    const antiga = marcas.find(m => agora - m.t < 90);
    soltar(x - x0, antiga && agora > antiga.t ? (x - antiga.x) / (agora - antiga.t) : 0, valeu);
  };
  // Senão o gesto selecionaria texto da lista, e no Safari o seguinte viraria "arrastar a seleção", sem mais nenhum pointermove.
  addEventListener("mousedown", m => m.preventDefault(), opcoes);
  addEventListener("dragstart", d => d.preventDefault(), opcoes);
  addEventListener("pointermove", m => {
    if (m.pointerId !== pointerId) return;
    x = onde(m);
    if (!andou && Math.abs(x - x0) < 3) return;
    if (!andou) { andou = true; alvo.setPointerCapture(pointerId); }
    marcas = [...marcas.slice(-8), { t: m.timeStamp, x }];
    mover(x - x0);
  }, opcoes);
  addEventListener("pointerup", u => { if (u.pointerId === pointerId) terminar(true, u.timeStamp); }, opcoes);
  addEventListener("pointercancel", c => { if (c.pointerId === pointerId) terminar(false); }, opcoes);
  addEventListener("keydown", k => { if (andou && k.key === "Escape") { k.preventDefault(); k.stopPropagation(); terminar(false); } }, opcoes);
  return () => terminar(false);
}
