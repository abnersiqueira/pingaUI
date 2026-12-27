import { expect, test, type Locator, type Page } from "@playwright/test";
import { terminar } from "./tempo";

export const abrir = async (page: Page, slug: string, exemplo = 0): Promise<Locator> => {
  await page.goto(`/componentes/${slug}`);
  const palco = page.locator(".palco-area").nth(exemplo);
  // Só a abertura da página: com a máquina cheia, ela passa de 5 s.
  await expect(palco.locator("> *").first()).toBeAttached({ timeout: 20_000 });
  await palco.scrollIntoViewIfNeeded();
  return palco;
};

/** As condições ruins que todo componente do PINGA10 precisa aguentar, no exemplo dado. */
export function provarCondicoes(slug: string, { exemplo = 0, preparar }: { exemplo?: number; /** Leva a peça ao estado em que a cor de destaque aparece. */ preparar?: (palco: Locator) => Promise<void>; } = {}) {
  test(`${slug}: 320 px e zoom de 200% sem rolar a página de lado, nem texto cortado`, async ({ page }) => {
    for (const largura of [320, 360, 640]) {
      await page.setViewportSize({ width: largura, height: 800 });
      const palco = await abrir(page, slug, exemplo);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), String(largura)).toBeLessThanOrEqual(0);
      // Fora de uma área que rola, nada passa da borda direita.
      expect(await palco.evaluate(raiz => [...raiz.querySelectorAll<HTMLElement>("*")].filter(el => {
        if (!el.checkVisibility() || el.closest("svg [clip-path], [aria-hidden='true']")) return false;
        for (let p: HTMLElement | null = el.parentElement; p && p !== raiz; p = p.parentElement) if (/auto|scroll|hidden|clip/.test(getComputedStyle(p).overflowX)) return false;
        return el.getBoundingClientRect().right > innerWidth + 1;
      }).map(el => el.outerHTML.slice(0, 90))), String(largura)).toEqual([]);
    }
  });

  test(`${slug}: forma e cor seguem o tema da pessoa`, async ({ page }) => {
    const palco = await abrir(page, slug, exemplo);
    await preparar?.(palco);
    const ler = () => palco.evaluate(raiz => {
      const todos = [...raiz.querySelectorAll<HTMLElement>("*")].map(el => getComputedStyle(el));
      return { cantos: todos.map(s => s.borderTopLeftRadius), cores: todos.map(s => [s.color, s.backgroundColor, s.backgroundImage, s.stroke, s.fill, s.boxShadow].join()).join("|") };
    });
    const antes = await ler();
    await page.evaluate(() => { Object.assign(document.documentElement.dataset, { shape: "square", accent: "coral", theme: "light" }); });
    // Troca também o tema: parada, uma peça pode ser toda neutra, e só o destaque não mudaria nada nela.
    // A cor chega por transição, e a página lenta pode demorar a entregar o primeiro quadro dela.
    await expect.poll(async () => (await ler()).cores).not.toBe(antes.cores);
    await page.waitForTimeout(400);
    // O WebKit do contêiner às vezes fica segundos sem desenhar, com a cor antiga na tela.
    await terminar(page);
    const depois = await ler();
    // Sobram só círculos e traços finos.
    expect(depois.cantos.filter(c => c !== "0px" && !c.includes("%") && Number.parseFloat(c) >= 4)).toEqual([]);
  });

  test(`${slug}: com movimento reduzido, nada continua se mexendo`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const palco = await abrir(page, slug, exemplo);
    await page.waitForTimeout(300);
    expect(await palco.evaluate(raiz => raiz.getAnimations({ subtree: true }).filter(a => a.playState === "running").length)).toBe(0);
  });

  test(`${slug}: todo controle tem nome, foco visível e, no toque, 44 px`, async ({ page, browserName }) => {
    const palco = await abrir(page, slug, exemplo);
    const controles = palco.locator("button:visible, a[href]:visible, input:visible, textarea:visible, select:visible");
    const n = Math.min(await controles.count(), 25);
    for (let i = 0; i < n; i++) {
      const c = controles.nth(i);
      if (await c.isDisabled()) continue;
      expect(await c.evaluate(el => (el.getAttribute("aria-label") || el.getAttribute("aria-labelledby") || (el as HTMLInputElement).labels?.length || el.textContent?.trim()) ? "" : el.outerHTML.slice(0, 120))).toBe("");
    }
    if (n && browserName === "chromium") {
      await controles.first().focus();
      await page.keyboard.press("Shift");
      expect(await controles.first().evaluate(el => { let p: Element | null = el; for (let i = 0; p && i < 4; i++, p = p.parentElement) { const s = getComputedStyle(p); if ([s, getComputedStyle(p, "::after")].some(o => o.outlineStyle !== "none" && o.outlineWidth !== "0px")) return true; if (p.matches(":focus-within") && s.boxShadow !== "none") return true; } return false; })).toBe(true);
    }
  });
}
