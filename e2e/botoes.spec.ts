import { expect, test, type Locator, type Page } from "@playwright/test";

const email = "mariaeduarda.albuquerque.financeiro@associacaocomercial.exemplo.com.br";
const abrir = async (page: Page, nome = "Salvar") => {
  await page.goto("/componentes/button");
  return page.locator("main").getByRole("button", { name: nome, exact: true }).first();
};
const largura = (botao: Locator) => botao.evaluate(el => (el as HTMLElement).offsetWidth);

test("carregar não muda a largura, e o giro para onde está ao terminar", async ({ page }) => {
  await abrir(page);
  const botao = page.locator("main").getByRole("button", { name: "Ver carregando" });
  const antes = await largura(botao);
  await botao.click();
  await expect(botao).toHaveAttribute("aria-busy", "true");
  expect(await largura(botao)).toBe(antes);
  await expect(botao.locator("[data-text]")).toBeVisible();
  await expect(botao).not.toHaveAttribute("aria-busy", "true");
  expect(await largura(botao)).toBe(antes);
  // Tirar a animação faria o anel voltar ao início num salto.
  expect(await botao.locator("[data-spinner]").evaluate(el => el.getAnimations().map(a => a.playState))).toContain("paused");
});

test("em 320px, uma palavra maior que a tela quebra dentro do botão, com ou sem ícone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await abrir(page);
  const botao = page.locator("main .palco button").first();
  for (const icone of [false, true]) {
    const sobra = await botao.evaluate((el, { texto, icone }) => {
      const alvo = el.querySelector("[data-text]")!;
      alvo.textContent = texto;
      if (icone) alvo.before(document.createElementNS("http://www.w3.org/2000/svg", "svg"));
      const caixa = el.getBoundingClientRect(), linha = document.createRange();
      linha.selectNodeContents(alvo);
      return Math.max(...[...linha.getClientRects()].map(r => r.right - caixa.right), document.documentElement.scrollWidth - innerWidth);
    }, { texto: email, icone });
    expect(sobra).toBeLessThanOrEqual(0);
  }
});

test("iconOnly é quadrado: 40 px com mouse", async ({ page }) => {
  const botao = await abrir(page, "Adicionar contato");
  expect(await botao.evaluate(el => [(el as HTMLElement).offsetWidth, (el as HTMLElement).offsetHeight])).toEqual([40, 40]);
});

test("todas as variantes mantêm 4,5:1 com o mouse e pressionadas, nos 8 destaques", async ({ page }) => {
  await abrir(page);
  await page.addStyleTag({ content: "* { transition: none !important; }" });
  const falhas: string[] = [];
  for (const nome of ["Salvar", "Convidar", "Editar", "Cancelar", "Excluir"]) {
    const botao = page.locator("main").getByRole("button", { name: nome, exact: true }).first();
    await botao.hover();
    for (const gesto of ["mouse", "pressionado"]) {
      if (gesto === "pressionado") await page.mouse.down();
      falhas.push(...await botao.evaluate((el, gesto) => {
        const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
        const luz = (...cores: string[]) => {
          for (const cor of cores) { ctx.fillStyle = cor; ctx.fillRect(0, 0, 1, 1); }
          const [r, g, b] = [...ctx.getImageData(0, 0, 1, 1).data].map(v => v / 255).map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
          return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
        };
        const ruins: string[] = [], html = document.documentElement;
        for (const tema of ["dark", "light"]) for (const destaque of ["blue", "neutral", "violet", "green", "amber", "orange", "coral", "rose"]) {
          Object.assign(html.dataset, { theme: tema, accent: destaque });
          const estilo = getComputedStyle(el), fundo = getComputedStyle(html).getPropertyValue("--g-surface");
          const [a, b] = [luz(fundo, estilo.backgroundColor, estilo.color), luz(fundo, estilo.backgroundColor)].sort((x, y) => y - x) as [number, number];
          const c = (a + 0.05) / (b + 0.05);
          if (c < 4.5) ruins.push(`${el.textContent} ${gesto} ${tema} ${destaque}: ${c.toFixed(2)}`);
        }
        return ruins;
      }, gesto));
    }
    await page.mouse.move(0, 0);
    await page.mouse.up();
  }
  expect(falhas).toEqual([]);
});

test.describe("em tela de toque", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 800 } });
  test("alvo de 44 px, e o hover não fica preso depois do toque", async ({ page }) => {
    const icone = await abrir(page, "Adicionar contato");
    expect(await icone.evaluate(el => [(el as HTMLElement).offsetWidth, (el as HTMLElement).offsetHeight])).toEqual([44, 44]);
    const botao = page.locator("main").getByRole("button", { name: "Editar", exact: true });
    const parado = await botao.evaluate(el => getComputedStyle(el).backgroundColor);
    await botao.tap();
    await expect(botao).toHaveCSS("background-color", parado);
  });
});

test("sem navigator.clipboard e com uma janela aberta, copia e o foco segue no botão", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(Navigator.prototype, "clipboard", { get: () => undefined }));
  await page.goto("/componentes/copy-button");
  await page.getByRole("button", { name: "Ver chave de acesso" }).click();
  const janela = page.getByRole("dialog"), copiar = janela.getByRole("button", { name: "Copiar chave" });
  await copiar.click();
  await expect(copiar).toHaveAccessibleName("Copiado Copiar chave");
  await expect(copiar).toBeFocused();
  await janela.evaluate(el => el.appendChild(document.createElement("textarea")).focus());
  await page.keyboard.press("ControlOrMeta+V");
  await expect(janela.locator("textarea")).toHaveValue("exemplo-de-chave-2041");
});
