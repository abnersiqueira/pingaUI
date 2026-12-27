import { expect, it } from "vitest";
import { contrastRatio } from "../src/tema/cor";
import { codigoTema, familia, lerPixels, lerTexto, montar, type Hex } from "../vitrine/src/marca";

/** No navegador quem converte é um canvas; aqui basta o que os casos usam. */
const hex = (cor: string): Hex | null => {
  const nomes: Record<string, Hex> = { "rgb(255, 90, 0)": "#ff5a00", "hsl(222.2 47.4% 11.2%)": "#0f172a", "hsl(0 0% 100%)": "#ffffff", "oklch(0.985 0 0)": "#fafafa", white: "#ffffff", tomato: "#ff6347" };
  return /^#[\da-f]{6}$/i.test(cor) ? (cor.toLowerCase() as Hex) : (nomes[cor] ?? null);
};

it("uma cor sozinha vira a marca", () => {
  expect(lerTexto("#0F5C4A", hex)).toEqual({ marca: "#0f5c4a" });
  expect(lerTexto(" 0f5c4a ", hex)).toEqual({ marca: "#0f5c4a" });
  expect(lerTexto("rgb(255, 90, 0)", hex)).toEqual({ marca: "#ff5a00" });
  expect(lerTexto("tomato", hex)).toEqual({ marca: "#ff6347" });
});

it("lê as variáveis do shadcn, em hsl solto, e segue var()", () => {
  const css = `@layer base { :root { --brand: 222.2 47.4% 11.2%; --background: 0 0% 100%; --primary: var(--brand); --radius: 0.5rem; --accent: #eeeeee; } .dark { --background: #000000; --primary: #ffffff; } }`;
  expect(lerTexto(css, hex)).toEqual({ marca: "#0f172a", fundo: "#ffffff", raio: 8 });
});

it("lê o tema do Tailwind 4 e a letra", () => {
  expect(lerTexto(`@theme { --color-primary: #ff5a00; --color-background: oklch(0.985 0 0); --font-sans: "Sora", sans-serif; --radius-md: 4px; }`, hex))
    .toEqual({ marca: "#ff5a00", fundo: "#fafafa", letra: `"Sora", sans-serif`, raio: 4 });
});

it("lê o estilo copiado de um botão no inspetor", () => {
  expect(lerTexto("background-color: rgb(255, 90, 0); border-radius: 6px; font-family: Sora, sans-serif; color: white;", hex)).toEqual({ marca: "#ff5a00", raio: 6, letra: "Sora, sans-serif" });
});

it("texto sem cor nenhuma não muda nada", () => {
  for (const texto of ["", "olá", "display: flex; gap: 8px", "url(javascript:1)"]) expect(lerTexto(texto, hex)).toBeNull();
});

it("do print saem o fundo, a cor que mais pesa e as outras, sem contar o cinza", () => {
  const pontos = (n: number, ...cor: number[]) => Array.from({ length: n }, () => [...cor, 255]).flat();
  const lido = lerPixels(new Uint8ClampedArray([...pontos(700, 244, 246, 245), ...pontos(150, 60, 60, 62), ...pontos(100, 15, 92, 74), ...pontos(12, 200, 40, 50)]));
  expect(lido.fundo).toBe("#f4f6f5");
  expect(lido.cores).toEqual(["#0f5c4a", "#c82832"]);
  // Branco por cima de uma página cinza: o fundo é o cinza.
  expect(lerPixels(new Uint8ClampedArray([...pontos(600, 255, 255, 255), ...pontos(300, 238, 240, 242)])).fundo).toBe("#eef0f2");
  // O tom que se repete, e não a média dele com o branco.
  expect(lerPixels(new Uint8ClampedArray([...pontos(600, 255, 255, 255), ...pontos(300, 247, 244, 240)])).fundo).toBe("#f7f4f0");
  // Uma foto escura e colorida não vira fundo.
  expect(lerPixels(new Uint8ClampedArray(pontos(900, 200, 40, 50))).fundo).toBeUndefined();
});

it.each(["#ffffff", "#f4f1ec", "#c9c9c9", "#070707", "#111827", "#3b3b3b"] as Hex[])("a família de %s se lê em toda superfície", fundo => {
  const c = familia(fundo), superficies = [c.background, c.surface, c.surfaceAlt];
  for (const s of superficies) {
    expect(contrastRatio(c.text, s)).toBeGreaterThanOrEqual(7);
    expect(contrastRatio(c.muted, s)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(c.controlBorder, s)).toBeGreaterThanOrEqual(3);
  }
});

it("o tema segue o fundo lido, e o outro tema também fica pronto", () => {
  const { opcoes, familias } = montar({ marca: "#0f5c4a", fundo: "#f4f6f5", raio: 8 });
  expect(opcoes).toMatchObject({ theme: "light", accent: "#0f5c4a", shape: 8, colors: { background: "#f4f6f5" } });
  expect(contrastRatio(familias!.dark.background, "#000000")).toBeLessThan(1.5);
  expect(montar({ marca: "#ff5a00" }).opcoes).toEqual({ accent: "#ff5a00" });
});

it("o código mostra só o que muda do padrão", () => {
  expect(codigoTema({ theme: "dark", accent: "blue", density: "comfortable", material: "glass", shape: "soft" })).toBe('applyTheme({ theme: "dark", accent: "blue" });');
  expect(codigoTema({ theme: "light", accent: "#0f5c4a", shape: 4, density: "compact", material: "solid", colors: { background: "#ffffff" }, font: "Sora" })).toBe(
    'applyTheme({\n  theme: "light",\n  accent: "#0f5c4a",\n  shape: 4,\n  density: "compact",\n  material: "solid",\n  colors: { background: "#ffffff" },\n  font: "Sora",\n});');
});

it("no escuro, os links do destaque se leem no painel, venha o fundo de onde vier", async () => {
  const { contrastRatio, marca } = await import("../src/tema/cor");
  for (const fundo of ["#1e1e1e", "#18181b", "#0f172a", "#fafafa", "#fff7ed", "#eef0f2"] as const) for (const cor of ["#0f5c4a", "#ff5a00", "#7a2e1d", "#3b5bdb"]) {
    const { familias } = montar({ marca: cor as "#000000", fundo, painel: "#2a2a2a" });
    const { background, surface } = familias!.dark;
    for (const sob of [background, surface]) expect(contrastRatio(marca(cor)["--_g-marca-escuro"], sob), `${cor} em ${sob}`).toBeGreaterThanOrEqual(4.49);
  }
});
