/**
 * O segundo clique de um duplo clique em "Fechar" cairia no que está atrás da camada que sai, e acionaria outra coisa.
 * Ignora o clique que começa no mesmo lugar em até meio segundo, menos dentro de `livre`.
 */
export function guardarDuploClique(event: Event | undefined, livre?: Element | null) {
  // detail 0 é clique de teclado.
  if (!(event instanceof MouseEvent) || event.type !== "click" || !event.detail) return;
  const fim = new AbortController(), { clientX, clientY } = event, ate = event.timeStamp + 500;
  // O dedo não repete o ponto como o mouse.
  const folga = (event as PointerEvent).pointerType === "touch" || window.matchMedia?.("(pointer: coarse)").matches ? 24 : 3;
  let ignorar = false;
  for (const tipo of ["pointerdown", "mousedown", "click"] as const) window.addEventListener(tipo, outro => {
    if (outro === event || (tipo === "click" && !outro.detail)) return;
    // Vale o momento de apertar, e não o de ser atendido: nem soltar devagar nem uma tela pesada deixam o clique passar.
    if (tipo === "pointerdown") ignorar = outro.timeStamp < ate && Math.hypot(outro.clientX - clientX, outro.clientY - clientY) < folga && !livre?.contains(outro.target as Node);
    if (!ignorar) return;
    outro.preventDefault();
    outro.stopImmediatePropagation();
  }, { capture: true, signal: fim.signal });
  setTimeout(() => fim.abort(), 1500);
}
