/** Matiz de 0 a 360; saturação, valor e opacidade de 0 a 1. */
export type Hsva = { h: number; s: number; v: number; a: number };
export type ColorFormat = "hex" | "rgb" | "hsl" | "oklch";
type Trio = [number, number, number];

const entre = (n: number, de = 0, ate = 1) => Math.min(ate, Math.max(de, n));

function paraRgb({ h, s, v }: Hsva): Trio {
  const canal = (n: number) => { const k = (n + h / 60) % 6; return v - v * s * entre(Math.min(k, 4 - k)); };
  return [canal(5), canal(3), canal(1)];
}
/** Um cinza não tem matiz, e o preto não tem saturação: `matiz` é a que o seletor deve guardar. */
function deRgb([r, g, b]: Trio, a: number, matiz = 0): Hsva {
  const v = Math.max(r, g, b), d = v - Math.min(r, g, b);
  const h = !d ? matiz : v === r ? ((g - b) / d + 6) % 6 * 60 : v === g ? ((b - r) / d + 2) * 60 : ((r - g) / d + 4) * 60;
  return { h, s: v ? d / v : 0, v, a };
}

const linear = (c: number) => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
const comGama = (c: number) => c <= 0.0031308 ? c * 12.92 : 1.055 * Math.max(c, 0) ** (1 / 2.4) - 0.055;
const grau = Math.PI / 180;

// As matrizes são as da definição do OKLab.
function paraOklch(rgb: Trio): Trio {
  const [r, g, b] = rgb.map(linear) as Trio;
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const x = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, y = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, Math.hypot(x, y), (Math.atan2(y, x) / grau + 360) % 360];
}
function deOklch(L: number, C: number, H: number): Trio {
  const tentar = (croma: number): Trio => {
    const x = croma * Math.cos(H * grau), y = croma * Math.sin(H * grau);
    const l = (L + 0.3963377774 * x + 0.2158037573 * y) ** 3, m = (L - 0.1055613458 * x - 0.0638541728 * y) ** 3, s = (L - 0.0894841775 * x - 1.291485548 * y) ** 3;
    return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
  };
  const cabe = (c: Trio) => c.every(n => n >= -0.0005 && n <= 1.0005);
  // Fora do que a tela mostra, a cor perde croma, e não a luz nem o matiz.
  let de = 0, ate = C;
  if (!cabe(tentar(C))) for (let i = 0; i < 18; i++) { const meio = (de + ate) / 2; if (cabe(tentar(meio))) de = meio; else ate = meio; } else de = C;
  return tentar(de).map(n => entre(comGama(n))) as Trio;
}
const deHsl = (h: number, s: number, l: number): Trio => { const v = l + s * Math.min(l, 1 - l); return paraRgb({ h, s: v ? 2 * (1 - l / v) : 0, v, a: 1 }); };

const byte = (n: number) => Math.round(entre(n) * 255), par = (n: number) => byte(n).toString(16).padStart(2, "0").toUpperCase();
export function toHex(hsva: Hsva): string {
  return `#${paraRgb(hsva).map(par).join("")}${byte(hsva.a) < 255 ? par(hsva.a) : ""}`;
}

/** Lê hex, `rgb()`, `hsl()` e `oklch()`. `hue`: o matiz a guardar quando a cor não tem um. */
export function parseColor(input: string, hue?: number): Hsva | null {
  const texto = input.trim().toLowerCase(), hex = /^#?([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.exec(texto)?.[1];
  if (hex) {
    const pares = hex.length < 6 ? [...hex].map(c => c + c) : hex.match(/../g)!, [r = 0, g = 0, b = 0, a = 1] = pares.map(p => parseInt(p, 16) / 255);
    return deRgb([r, g, b], a, hue);
  }
  const [, funcao, dentro = ""] = /^(rgb|hsl|oklch)a?\(([^()]+)\)$/.exec(texto) ?? [];
  if (!funcao) return null;
  const partes = dentro.split(/[\s,/]+/).filter(Boolean);
  if (partes.length < 3 || partes.length > 4) return null;
  const lidas = partes.map(p => /^([+-]?(?:\d+\.?\d*|\.\d+))(%|deg)?$/.exec(p));
  if (lidas.some(l => !l)) return null;
  /** `cheio`: quanto vale 100%. */
  const ler = (i: number, cheio: number) => { const l = lidas[i]!; return l[2] === "%" ? Number(l[1]) / 100 * cheio : Number(l[1]); };
  const a = lidas[3] ? entre(ler(3, 1)) : 1;
  if (funcao === "rgb") return deRgb([0, 1, 2].map(i => entre(ler(i, 255) / 255)) as Trio, a, hue);
  if (funcao === "hsl") { const h = ((ler(0, 360) % 360) + 360) % 360, fracao = (i: number) => entre(lidas[i]![2] === "%" ? ler(i, 1) : ler(i, 1) / 100); return { ...deRgb(deHsl(h, fracao(1), fracao(2)), a, h) }; }
  return deRgb(deOklch(entre(ler(0, 1)), Math.max(0, ler(1, 0.4)), ler(2, 360)), a, hue);
}

const casas = (n: number, c = 0) => Number(n.toFixed(c));
export function escrever(cor: Hsva, formato: ColorFormat): string {
  if (formato === "hex") return toHex(cor);
  const rgb = paraRgb(cor), alfa = cor.a < 1 ? ` / ${Math.round(cor.a * 100)}%` : "";
  if (formato === "rgb") return `rgb(${rgb.map(byte).join(" ")}${alfa})`;
  if (formato === "oklch") { const [l, c, h] = paraOklch(rgb); return `oklch(${casas(l, 3)} ${casas(c, 3)} ${c < 0.0005 ? 0 : casas(h, 1)}${alfa})`; }
  const l = cor.v * (1 - cor.s / 2), s = l > 0 && l < 1 ? (cor.v - l) / Math.min(l, 1 - l) : 0;
  return `hsl(${casas(cor.h)} ${casas(s * 100)}% ${casas(l * 100)}%${alfa})`;
}

/** O contraste da WCAG. Uma cor transparente conta misturada ao fundo. */
export function contraste(cor: Hsva, fundo: Hsva): number {
  const base = paraRgb(fundo), luz = (c: Trio) => { const [r, g, b] = c.map(linear) as Trio; return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const a = luz(paraRgb(cor).map((c, i) => c * cor.a + base[i]! * (1 - cor.a)) as Trio), b = luz(base);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}
