export type HexColor = `#${string}`;
type Rgb = [number, number, number];

const HEX = /^#([\da-f]{3}|[\da-f]{6})$/i;
function ler(cor: string): Rgb {
  const h = HEX.exec(cor)?.[1];
  if (!h) throw new Error(`Cor inválida: "${cor}". Use o formato #rrggbb.`);
  const c = h.length === 3 ? [...h].map(x => x + x).join("") : h;
  return [0, 2, 4].map(i => Number.parseInt(c.slice(i, i + 2), 16)) as Rgb;
}
const escrever = (c: Rgb) => `#${c.map(v => Math.round(v).toString(16).padStart(2, "0")).join("")}`;
const luz = (cor: string) => {
  const [r, g, b] = ler(cor).map(v => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }) as Rgb;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** Contraste entre duas cores #rrggbb, de 1 a 21, como na WCAG. */
export function contrastRatio(a: string, b: string) {
  const [x, y] = [luz(a), luz(b)].sort((m, n) => n - m) as [number, number];
  return (x + 0.05) / (y + 0.05);
}

/** Aproxima a cor do branco ou do preto só o necessário para se ler sobre o fundo. */
function legivel(cor: string, fundo: string) {
  const alvo = luz(fundo) < 0.18 ? 255 : 0, base = ler(cor);
  for (let t = 0; t <= 1; t += 0.02) {
    const c = escrever(base.map(v => v + (alvo - v) * t) as Rgb);
    if (contrastRatio(c, fundo) >= 4.5) return c;
  }
  return alvo ? "#ffffff" : "#000000";
}

/** Perto da cor de perigo: um botão desta cor e um de perigo pareceriam o mesmo. */
function avermelhada(cor: string) {
  const [r, g, b] = ler(cor), maior = Math.max(r, g, b), faixa = maior - Math.min(r, g, b);
  return r === maior && faixa > 0.4 * maior && Math.abs(g - b) < 0.33 * faixa;
}

/** O fundo mais difícil do tema: o da casa ou, se for mais difícil ainda, o painel da pessoa. Só dá para medir o que está em #rrggbb. */
function maisDificil(padrao: string, paineis: (string | undefined)[]) {
  const escuro = (cor: string) => luz(cor) < 0.18;
  // O item selecionado leva um pouco da cor do texto (--g-selected), e o destaque também aparece sobre ele.
  const [ponta, dose] = escuro(padrao) ? [241, 0.13] : [23, 0.105];
  const selecionado = (cor: string) => escrever(ler(cor).map(v => v + (ponta - v) * dose) as Rgb);
  return paineis.reduce<string>((pior, p) => {
    if (!p || !HEX.test(p) || escuro(p) !== escuro(padrao)) return pior;
    const cor = selecionado(p);
    return luz(cor) > luz(pior) === escuro(padrao) ? cor : pior;
  }, padrao);
}

const ESCURO = "#17181b";
/** As variáveis que saem da cor da marca, para ler sobre os painéis dados. Sem eles, sobre o mais difícil de cada tema: o do item selecionado. */
export function marca(cor: string, paineis: (string | undefined)[] = []) {
  const texto = contrastRatio(cor, "#ffffff") >= 4.5 ? "#ffffff" : ESCURO;
  return {
    "--_g-marca": escrever(ler(cor)), "--_g-marca-texto": texto,
    "--_g-marca-passo": texto === "#ffffff" ? "#000000" : "#ffffff",
    "--_g-marca-escuro": legivel(cor, maisDificil("#2d2e30", paineis)), "--_g-marca-claro": legivel(cor, maisDificil("#e7e7e8", paineis)),
    ...(avermelhada(cor) && { "--g-danger-fill": "0%" }),
  };
}
