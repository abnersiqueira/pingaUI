const divisor = typeof Intl !== "undefined" && "Segmenter" in Intl ? new Intl.Segmenter("pt-BR") : undefined;
/** Letras como a pessoa as vê: emoji composto e acento solto não se partem. */
export const letrasDe = (texto: string) => (divisor ? [...divisor.segment(texto)].map(p => p.segment) : [...texto]);
/** O espaço numa peça `inline-block` some; este fica. */
export const visivel = (letra: string) => (letra === " " ? "\u00a0" : letra);
export const calmo = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
