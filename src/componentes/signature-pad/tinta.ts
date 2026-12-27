export interface InkPoint {
  x: number;
  y: number;
  /** Pressão, de 0 a 1. */
  p: number;
  /** Milissegundos desde o começo do traço. */
  t: number;
}
export type InkColor = "black" | "blue" | "violet";
export type InkWidth = "fine" | "medium" | "bold";
export interface InkStroke {
  id: string;
  points: InkPoint[];
  color: InkColor;
  width: InkWidth;
  /** Quando o traço começou, em milissegundos desde o primeiro. */
  at: number;
}
export interface OutlineOptions {
  /** A largura do traço. */
  size: number;
  /** Quanto a pressão afina o traço, de 0 a 1. */
  thinning?: number;
  /** Quanto o tremor da mão é alisado, de 0 a 1. */
  streamline?: number;
  /** Sem caneta, a velocidade faz o papel da pressão: rápido é fino. */
  simulatePressure?: boolean;
  /** Comprimento em que as pontas afinam. */
  taperStart?: number;
  taperEnd?: number;
  /** O traço já acabou: o último ponto conta sem alisar. */
  last?: boolean;
}
type Vec = [number, number];

export const PAD_WIDTH = 600, PAD_HEIGHT = 260;
export const larguras: Record<InkWidth, number> = { fine: 3, medium: 5, bold: 7.5 };
/** No arquivo, a tinta é sempre escura: ele vai para um papel branco. */
const tintas: Record<InkColor, string> = { black: "#17181b", blue: "#1554b8", violet: "#6733c2" };

const redondo = ([x, y]: Vec, r: number, de: number, volta: number, passos: number): Vec[] => Array.from({ length: passos + 1 }, (_, i) => { const a = de + volta * i / passos; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; });

/** O contorno do traço, como um polígono: vai por um lado, dá a volta na ponta e vem pelo outro. */
export function getStrokeOutline(input: InkPoint[], { size, thinning = 0.5, streamline = 0.5, simulatePressure = true, taperStart = 0, taperEnd = 0, last = false }: OutlineOptions): Vec[] {
  const primeiro = input[0];
  if (!primeiro) return [];
  // Cada ponto anda só uma parte do caminho até onde a mão está.
  const segue = 1 - Math.min(0.9, Math.max(0, streamline)) * 0.8, meio: { v: Vec; p: number; ate: number }[] = [{ v: [primeiro.x, primeiro.y], p: primeiro.p, ate: 0 }];
  input.forEach(({ x, y, p }, i) => {
    if (!i) return;
    const antes = meio.at(-1)!, k = last && i === input.length - 1 ? 1 : segue, v: Vec = [antes.v[0] + (x - antes.v[0]) * k, antes.v[1] + (y - antes.v[1]) * k], anda = Math.hypot(v[0] - antes.v[0], v[1] - antes.v[1]);
    if (anda < 0.4) return;
    const alvo = simulatePressure ? 1 - Math.min(1, anda / (size * 4)) : p;
    meio.push({ v, p: antes.p + (alvo - antes.p) * 0.3, ate: antes.ate + anda });
  });
  const raio = (p: number) => size / 2 * (1 - thinning * (1 - 2 * Math.min(1, Math.max(0, p))) * 0.8);
  if (meio.length < 2) return redondo(meio[0]!.v, raio(0.5), 0, Math.PI * 2, 20).slice(0, -1);

  const total = meio.at(-1)!.ate, ida: Vec[] = [], volta: Vec[] = [];
  let comeco = 0, fim = 0, rDe = 0, rAte = 0;
  meio.forEach(({ v, p, ate }, i) => {
    const a = meio[Math.max(0, i - 1)]!.v, b = meio[Math.min(meio.length - 1, i + 1)]!.v, angulo = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const ponta = Math.min(1, taperStart ? ate / taperStart : 1, taperEnd ? (total - ate) / taperEnd : 1), r = Math.max(0.15 * size / 2, raio(p) * ponta * (2 - ponta));
    const dx = Math.cos(angulo + Math.PI / 2) * r, dy = Math.sin(angulo + Math.PI / 2) * r;
    ida.push([v[0] + dx, v[1] + dy]);
    volta.push([v[0] - dx, v[1] - dy]);
    if (!i) { comeco = angulo; rDe = r; }
    fim = angulo;
    rAte = r;
  });
  return [...ida, ...redondo(meio.at(-1)!.v, rAte, fim + Math.PI / 2, -Math.PI, 8).slice(1, -1), ...volta.reverse(), ...redondo(meio[0]!.v, rDe, comeco - Math.PI / 2, -Math.PI, 8).slice(1, -1)];
}

const n = (v: number) => String(Math.round(v * 100) / 100);
/** Curvas que passam pelo meio de cada lado do polígono, com os cantos dele de guia. */
export function outlineToPath(points: Vec[]): string {
  if (!points.length) return "";
  const meio = (i: number): string => { const a = points[i]!, b = points[(i + 1) % points.length]!; return `${n((a[0] + b[0]) / 2)} ${n((a[1] + b[1]) / 2)}`; };
  return `M${meio(points.length - 1)}${points.map((p, i) => `Q${n(p[0])} ${n(p[1])} ${meio(i)}`).join("")}Z`;
}

/** `upTo`: só o que foi desenhado até este milissegundo do traço, para reproduzir. */
export function strokePath({ width, points }: Pick<InkStroke, "width" | "points">, upTo?: number): string {
  const vistos = upTo === undefined ? points : points.filter((p, i) => !i || p.t <= upTo), size = larguras[width], inteiro = vistos.length === points.length;
  // Uma caneta de verdade varia a pressão; o mouse e o dedo mandam sempre a mesma.
  const semPressao = points.every(p => p.p === points[0]!.p);
  return outlineToPath(getStrokeOutline(vistos, { size, simulatePressure: semPressao, taperStart: size * 2, taperEnd: inteiro ? size * 3 : 0, last: inteiro }));
}

/** A assinatura recortada, sem fundo. */
export function signatureToSvg(strokes: InkStroke[]): string {
  const pontos = strokes.flatMap(s => s.points), folga = 6, xs = pontos.map(p => p.x), ys = pontos.map(p => p.y);
  // Com reduce, e não com ...: milhares de pontos não cabem nos argumentos de uma função.
  const menor = (v: number[]) => v.reduce((a, b) => Math.min(a, b), Infinity), maior = (v: number[]) => v.reduce((a, b) => Math.max(a, b), -Infinity);
  const [x, y, w, h] = pontos.length ? [menor(xs) - folga, menor(ys) - folga, maior(xs) - menor(xs) + folga * 2, maior(ys) - menor(ys) + folga * 2].map(v => Math.ceil(v)) as [number, number, number, number] : [0, 0, PAD_WIDTH, PAD_HEIGHT];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" width="${w}" height="${h}">${strokes.map(s => `<path d="${strokePath(s)}" fill="${tintas[s.color]}"/>`).join("")}</svg>`;
}

export function signatureToPng(strokes: InkStroke[], scale = 3): Promise<Blob> {
  const svg = signatureToSvg(strokes), url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  return new Promise<Blob>((pronto, falhou) => {
    const foto = new Image();
    foto.onerror = () => falhou(new Error("Não foi possível gerar a imagem"));
    foto.onload = () => {
      const tela = document.createElement("canvas");
      tela.width = foto.width * scale;
      tela.height = foto.height * scale;
      tela.getContext("2d")?.drawImage(foto, 0, 0, tela.width, tela.height);
      tela.toBlob(blob => blob ? pronto(blob) : falhou(new Error("Não foi possível gerar a imagem")), "image/png");
    };
    foto.src = url;
  }).finally(() => URL.revokeObjectURL(url));
}
