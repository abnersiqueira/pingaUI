import { expect, test } from "@playwright/test";

const destaques = ["blue", "neutral", "violet", "green", "amber", "orange", "coral", "rose"];
const fundos = ["bg", "surface", "surface-2", "selected"];
const pares: [string, string, number][] = [
  ...fundos.flatMap(f => ["text", "muted", "accent", "success", "warning", "danger", "info"].map((t): [string, string, number] => [t, f, 4.5])),
  ...fundos.map((f): [string, string, number] => ["control-border", f, 3]),
  ...["accent-soft", "accent-soft-hover"].flatMap(f => ["text", "muted", "accent"].map((t): [string, string, number] => [t, f, 4.5])),
  ...["action", "action-hover", "action-press"].map((f): [string, string, number] => ["on-action", f, 4.5]),
  ["on-danger", "danger-solid", 4.5],
];

// As cores passam por um canvas, porque color-mix é devolvido em oklab.
for (const tema of ["dark", "light"]) {
  test(`tema ${tema}: textos com 4,5:1 e contorno de campos com 3:1 nos 8 destaques`, async ({ page }) => {
    await page.goto("/");
    const { falhas, conferidos } = await page.evaluate(({ tema, destaques, pares }) => {
      const html = document.documentElement, sonda = document.body.appendChild(document.createElement("i"));
      const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
      const luz = (nome: string) => {
        sonda.style.color = `var(--g-${nome})`;
        ctx.fillStyle = getComputedStyle(sonda).color;
        ctx.fillRect(0, 0, 1, 1);
        const [r, g, b] = [...ctx.getImageData(0, 0, 1, 1).data].map(v => v / 255).map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
        return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
      };
      const falhas: string[] = [], conferidos = new Set<string>();
      html.dataset.theme = tema;
      for (const destaque of destaques) {
        html.dataset.accent = destaque;
        conferidos.add(getComputedStyle(html).getPropertyValue("--g-action") + getComputedStyle(html).getPropertyValue("--g-accent"));
        for (const [frente, fundo, minimo] of pares) {
          if (!getComputedStyle(html).getPropertyValue(`--g-${fundo}`)) { falhas.push(`--g-${fundo} não existe`); continue; }
          const [a, b] = [luz(frente), luz(fundo)].sort((x, y) => y - x) as [number, number];
          const c = (a + 0.05) / (b + 0.05);
          if (c < minimo) falhas.push(`${destaque}: ${frente} sobre ${fundo} ${c.toFixed(2)}`);
        }
      }
      return { falhas, conferidos: conferidos.size };
    }, { tema, destaques, pares });
    expect(falhas).toEqual([]);
    // Se um destaque não existisse, valeria o azul, e o teste passaria sem conferir nada.
    expect(conferidos).toBe(8);
  });
}

// O que é fundo ou seleção fica sem cor em qualquer destaque: assim, cor na tela quer sempre dizer alguma coisa.
for (const tema of ["dark", "light"]) {
  test(`tema ${tema}: fundos, bordas e seleção são neutros nos 8 destaques`, async ({ page }) => {
    await page.goto("/");
    const { coloridas, selecoes } = await page.evaluate(({ tema, destaques }) => {
      const html = document.documentElement, sonda = document.body.appendChild(document.createElement("i"));
      const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
      const coloridas: string[] = [], selecoes = new Set<string>();
      html.dataset.theme = tema;
      for (const destaque of destaques) {
        html.dataset.accent = destaque;
        for (const nome of ["--g-bg", "--g-surface", "--g-surface-2", "--g-border", "--g-selected", "--pinga-accent-soft"]) {
          sonda.style.color = `var(${nome})`;
          ctx.fillStyle = getComputedStyle(sonda).color;
          ctx.fillRect(0, 0, 1, 1);
          const rgb = [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3);
          if (Math.max(...rgb) - Math.min(...rgb) > 8) coloridas.push(`${destaque}: ${nome} ${rgb}`);
          if (nome === "--g-selected") selecoes.add(String(rgb));
        }
      }
      return { coloridas, selecoes: selecoes.size };
    }, { tema, destaques });
    expect(coloridas).toEqual([]);
    expect(selecoes).toBe(1);
  });
}
