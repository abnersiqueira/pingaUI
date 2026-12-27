/** Lê a marca de quem está avaliando: uma cor, o CSS do sistema dela ou uma imagem da tela. Tudo aqui mesmo, sem rede. */
export type Hex = `#${string}`;
export interface Cores { background: Hex; surface: Hex; surfaceAlt: Hex; border: Hex; controlBorder: Hex; text: Hex; muted: Hex }
export interface Lido { marca?: Hex; fundo?: Hex; painel?: Hex; linha?: Hex; texto?: Hex; apagado?: Hex; raio?: number; letra?: string }
interface Opcoes { theme?: "dark" | "light"; accent?: string; shape?: string | number; density?: string; material?: string; colors?: Partial<Cores> | null; font?: string | null }

const canais = (c: Hex) => [1, 3, 5].map(i => Number.parseInt(c.slice(i, i + 2), 16));
const escrever = (c: number[]) => `#${c.map(v => Math.round(v).toString(16).padStart(2, "0")).join("")}` as Hex;
const mistura = (a: Hex, b: Hex, t: number) => { const y = canais(b); return escrever(canais(a).map((v, i) => v + (y[i]! - v) * t)); };
const luz = (c: Hex) => {
  const [r, g, b] = canais(c).map(v => v / 255).map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
const contraste = (a: Hex, b: Hex) => { const [x, y] = [luz(a), luz(b)]; return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
/** Leva a cor em direção a `alvo` só até valer a condição. */
function ate(cor: Hex, alvo: Hex, vale: (c: Hex) => boolean) {
  for (let t = 0; t < 1; t += 0.02) { const c = mistura(cor, alvo, t); if (vale(c)) return c; }
  return alvo;
}

/** O painel escuro mais claro que se aceita, perto de #1b1b1b: acima disto, os textos coloridos perdem contraste. */
const PAINEL_ESCURO = 0.0111;
/** As superfícies e os textos em volta de um fundo. O que veio do sistema fica, desde que se leia; o resto sai dele. */
export function familia(lido: Hex, { painel, linha, texto, apagado }: Lido = {}): Cores {
  const escuro = luz(lido) < 0.18, claro = "#ffffff", preto = "#000000";
  // Um fundo no meio do caminho não deixa contraste para os destaques nem para as cores de situação.
  const background = ate(lido, escuro ? preto : claro, c => (escuro ? luz(c) <= 0.0095 : luz(c) >= 0.84));
  const serve = (c?: Hex) => c && (escuro ? luz(c) <= PAINEL_ESCURO : luz(c) >= 0.84);
  const surface = serve(painel) ? painel! : escuro ? ate(mistura(background, claro, 0.045), background, c => luz(c) <= PAINEL_ESCURO) : claro;
  const ponta = escuro ? claro : preto;
  const seLe = (minimo: number, sobre: Hex[]) => (c: Hex) => sobre.every(f => contraste(c, f) >= minimo);
  const text = ate(texto ?? mistura(ponta, background, 0.07), ponta, seLe(9, [background, surface]));
  const surfaceAlt = mistura(escuro ? surface : background, text, escuro ? 0.06 : 0.045), fundos = [background, surface, surfaceAlt];
  const border = linha ?? mistura(surface, text, escuro ? 0.17 : 0.15);
  return { background, surface, surfaceAlt, border, controlBorder: ate(border, text, seLe(3.05, fundos)), text, muted: ate(apagado ?? mistura(text, background, 0.42), text, seLe(5, fundos)) };
}

/** As opções do `applyTheme`, e a família de cada tema para quando a pessoa trocar de claro para escuro. */
export function montar(lido: Lido) {
  const opcoes: Opcoes = {};
  if (lido.marca) opcoes.accent = lido.marca;
  if (lido.raio !== undefined) opcoes.shape = lido.raio;
  if (lido.letra) opcoes.font = lido.letra;
  if (!lido.fundo) return { opcoes, familias: null };
  const escuro = luz(lido.fundo) < 0.18, deste = familia(lido.fundo, lido);
  // Do outro tema só se sabe o tom: um neutro com um pouco do fundo de origem.
  const outro = familia(mistura(escuro ? "#f6f6f7" : "#0b0b0d", lido.fundo, escuro ? 0.05 : 0.025));
  return { opcoes: { ...opcoes, theme: escuro ? "dark" : "light", colors: deste } as Opcoes, familias: escuro ? { dark: deste, light: outro } : { light: deste, dark: outro } };
}

const papeis: [keyof Lido, RegExp][] = [
  ["marca", /^(primary|brand|brand-primary|primary-500|primary-600|brand-500|brand-600|marca|primaria|cor-primaria|cor-marca|bs-primary)$/],
  ["fundo", /^(background|bg|page|body-bg|bs-body-bg|fundo)$/], ["painel", /^(card|surface|panel|superficie)$/], ["linha", /^(border|border-color|bs-border-color|borda)$/],
  ["texto", /^(foreground|text|body-color|bs-body-color|texto)$/], ["apagado", /^(muted-foreground|text-muted|text-secondary)$/],
];
const raio = (v?: string) => {
  const [, n, unidade] = /^([\d.]+)(px|rem|em)?$/.exec(v?.trim() ?? "") ?? [];
  return n === undefined ? undefined : Math.min(24, Math.round(Number(n) * (unidade?.endsWith("em") ? 16 : 1)));
};

/** Aceita uma cor, variáveis de CSS (shadcn, Tailwind 4, Bootstrap ou próprias) e o estilo copiado de um botão no inspetor. */
export function lerTexto(texto: string, hex: (cor: string) => Hex | null): Lido | null {
  const limpo = texto.trim();
  const cor = (v?: string) => {
    if (!v) return null;
    // O shadcn antigo guarda só os números do hsl.
    const valor = /^[\d.]+(deg)?\s+[\d.]+%\s+[\d.]+%$/.test(v) ? `hsl(${v})` : v;
    return /^(#|rgb|hsl|oklch|oklab|lab|lch|color\()|^[a-z]+$/i.test(valor) ? hex(valor) : null;
  };
  const sozinha = /^#?([\da-f]{3}|[\da-f]{6})$/i.test(limpo) ? `#${limpo.replace("#", "")}` : /^(rgb|hsl|oklch|oklab)a?\([^()]*\)$|^[a-z]+$/i.test(limpo) ? limpo : null;
  // Uma palavra pode ser o nome de uma cor ("tomato") ou não ser nada.
  if (sozinha) { const marca = hex(sozinha.length === 4 ? `#${[...sozinha.slice(1)].map(x => x + x).join("")}` : sozinha); return marca && { marca }; }

  const vars = new Map<string, string>();
  // Só o primeiro valor de cada nome: o do tema escuro vem depois.
  for (const [, nome, valor] of limpo.matchAll(/--([\w-]+)\s*:\s*([^;}]+)/g)) { const n = nome!.toLowerCase().replace(/^color-/, ""); if (!vars.has(n)) vars.set(n, valor!.trim()); }
  const seguir = (v?: string, voltas = 0): string | undefined => { const nome = /^var\(\s*--(?:color-)?([\w-]+)/.exec(v ?? "")?.[1]; return nome && voltas < 5 ? seguir(vars.get(nome.toLowerCase()), voltas + 1) : v; };
  const regra = (nome: string) => new RegExp(`(?:^|[;{\\s])${nome}\\s*:\\s*([^;}]+)`, "i").exec(limpo)?.[1]?.trim();

  const lido: Lido = {};
  for (const [papel, nomes] of papeis) for (const [nome, valor] of vars) { const c = nomes.test(nome) && !lido[papel] ? cor(seguir(valor)) : null; if (c) Object.assign(lido, { [papel]: c }); }
  if (!vars.size) { const c = cor(regra("background-color") ?? regra("background")); if (c) lido.marca = c; }
  if (!lido.marca && !lido.fundo) return null;
  const canto = raio(seguir(vars.get("radius") ?? vars.get("radius-md") ?? vars.get("border-radius") ?? vars.get("bs-border-radius"))) ?? (vars.size ? undefined : raio(regra("border-radius")));
  if (canto !== undefined) lido.raio = canto;
  const letra = seguir(vars.get("font-sans") ?? vars.get("font-family") ?? vars.get("font")) ?? (vars.size ? undefined : regra("font-family"));
  if (letra && !letra.includes("(")) lido.letra = letra;
  return lido;
}

/** O fundo e as cores de marca de uma imagem, da que mais pesa à que menos pesa. */
export function lerPixels(dados: Uint8ClampedArray): { fundo?: Hex; cores: Hex[] } {
  type Caixa = { n: number; maior: { n: number; cor: number[] } };
  // A cor que se repete, e não a média: a média de um fundo claro com o branco dos cartões não existe na tela.
  const exatas = new Map<number, { n: number; cor: number[] }>(), caixas = new Map<number, Caixa>();
  let total = 0;
  for (let i = 0; i < dados.length; i += 4) {
    if (dados[i + 3]! < 200) continue;
    const cor = [dados[i]!, dados[i + 1]!, dados[i + 2]!], chave = (cor[0]! << 16) | (cor[1]! << 8) | cor[2]!, exata = exatas.get(chave) ?? { n: 0, cor };
    exata.n++; total++;
    exatas.set(chave, exata);
  }
  for (const exata of exatas.values()) {
    // Tons vizinhos contam juntos, menos o branco puro, que costuma ser o cartão.
    const [r, g, b] = exata.cor as [number, number, number], chave = Math.min(r, g, b) === 255 ? -1 : (r >> 4 << 8) | (g >> 4 << 4) | (b >> 4), caixa = caixas.get(chave);
    caixas.set(chave, { n: (caixa?.n ?? 0) + exata.n, maior: caixa && caixa.maior.n >= exata.n ? caixa.maior : exata });
  }
  const cor = ({ maior }: Caixa) => maior.cor, croma = (c: number[]) => Math.max(...c) - Math.min(...c);
  const ordem = [...caixas.values()].sort((a, b) => b.n - a.n);
  const neutros = ordem.filter(c => croma(cor(c)) <= 40 && c.n > total * 0.1);
  // Cartões brancos sobre uma página cinza ocupam mais que ela: o fundo é o cinza.
  const branco = neutros[0] && escrever(cor(neutros[0])) === "#ffffff";
  const fundo = (branco && neutros.find((c, i) => i && luz(escrever(cor(c))) > 0.7)) || neutros[0];

  const porMatiz = new Map<number, { peso: number; maior: Caixa }>();
  for (const caixa of ordem) {
    const c = cor(caixa), [r, g, b] = c as [number, number, number], d = croma(c);
    if (d < 60) continue;
    const max = Math.max(r, g, b), h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4, matiz = Math.round(h * 3) % 18;
    const antes = porMatiz.get(matiz);
    porMatiz.set(matiz, { peso: (antes?.peso ?? 0) + caixa.n * (d / 255), maior: antes?.maior ?? caixa });
  }
  const cores = [...porMatiz.values()].filter(m => m.peso > total * 0.0004).sort((a, b) => b.peso - a.peso).slice(0, 4).map(m => escrever(cor(m.maior)));
  return { ...(fundo ? { fundo: escrever(cor(fundo)) } : {}), cores };
}

/** O trecho para copiar: só o que foge do padrão. */
export function codigoTema({ theme, accent, shape, density, material, colors, font }: Opcoes) {
  const texto = (v: string) => JSON.stringify(v), partes = [`theme: ${texto(theme ?? "dark")}`, `accent: ${texto(accent ?? "blue")}`];
  if (shape !== undefined && shape !== "soft") partes.push(`shape: ${typeof shape === "number" ? shape : texto(shape)}`);
  if (density === "compact") partes.push('density: "compact"');
  if (material === "solid") partes.push('material: "solid"');
  if (colors) partes.push(`colors: { ${Object.entries(colors).map(([k, v]) => `${k}: ${texto(v)}`).join(", ")} }`);
  if (font) partes.push(`font: ${texto(font)}`);
  const linha = `applyTheme({ ${partes.join(", ")} });`;
  return linha.length <= 88 ? linha : `applyTheme({\n${partes.map(p => `  ${p},`).join("\n")}\n});`;
}
