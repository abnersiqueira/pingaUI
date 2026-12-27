import { expect, test } from "@playwright/test";

const quadro = (page: import("@playwright/test").Page, i: number) => page.locator(".previa").nth(i);

test("Item: a linha inteira é clicável, e a ação por cima dela tem o próprio clique", async ({ page }) => {
  await page.goto("/componentes/item");
  const lista = quadro(page, 0), bruno = lista.getByRole("listitem").nth(1), alvo = bruno.getByRole("button", { name: "Bruno Lima", exact: true });
  await bruno.getByRole("button", { name: "Transferir Bruno Lima" }).click();
  await expect(alvo).toHaveAttribute("aria-pressed", "false");
  // No canto da linha, longe do título.
  const caixa = (await bruno.boundingBox())!;
  await page.mouse.click(caixa.x + 4, caixa.y + 4);
  await expect(alvo).toHaveAttribute("aria-pressed", "true");
});

test("Item e InputGroup em 320 px: texto comprido não vaza, e em toque cada alvo tem 44 px", async ({ browser }) => {
  const contexto = await browser.newContext({ viewport: { width: 320, height: 800 }, hasTouch: true, isMobile: true });
  const page = await contexto.newPage();
  for (const slug of ["item", "input-group", "separator", "file-type"]) {
    await page.goto(`/componentes/${slug}`);
    await expect(page.locator(".palco-area > *").first()).toBeVisible();
    const vazam = await page.locator(".palco-area *").evaluateAll(els => els.filter(e => {
      const r = e.getBoundingClientRect();
      return r.width > 1 && (r.right > innerWidth + 0.5 || r.left < -0.5);
    }).map(e => e.outerHTML.slice(0, 80)));
    expect(vazam, slug).toEqual([]);
  }
  await page.goto("/componentes/item");
  for (const li of await quadro(page, 0).getByRole("listitem").all()) expect((await li.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await page.goto("/componentes/input-group");
  expect((await quadro(page, 0).getByLabel("Endereço da loja").boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await contexto.close();
});

test("InputGroup: o prefixo põe o cursor no campo, e o anel fica na caixa ou no botão", async ({ page }) => {
  await page.goto("/componentes/input-group");
  const campo = quadro(page, 0).getByLabel("Endereço da loja"), anel = (alvo: import("@playwright/test").Locator) => alvo.evaluate(e => getComputedStyle(e).outlineStyle);
  await quadro(page, 0).getByText("https://").click();
  await expect(campo).toBeFocused();
  await page.keyboard.type("loja");
  await expect(campo).toHaveValue("loja");
  expect(await anel(campo)).toBe("none");
  expect(await anel(campo.locator(".."))).toBe("solid");
  const chave = quadro(page, 2).getByLabel("Chave da API");
  await chave.focus();
  await page.keyboard.press("Tab");
  await expect(quadro(page, 2).getByRole("button", { name: /Copiar/ })).toBeFocused();
  expect(await anel(chave.locator(".."))).toBe("none");
});

for (const tema of ["dark", "light"]) test(`FileType: 4,5:1 em todas as famílias, no tema ${tema}`, async ({ page }) => {
  await page.goto("/componentes/file-type");
  await expect(quadro(page, 0).locator("[data-family]")).toHaveCount(9);
  await page.evaluate(t => { document.documentElement.dataset.theme = t; }, tema);
  // As cores passam por um canvas, porque color-mix e oklch não voltam em rgb.
  const razoes = await quadro(page, 0).locator("[data-family]").evaluateAll(els => {
    const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
    const luz = (cor: string) => {
      ctx.fillStyle = cor; ctx.fillRect(0, 0, 1, 1);
      const [r, g, b] = [...ctx.getImageData(0, 0, 1, 1).data].map(v => v / 255).map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
    };
    return els.map(e => { const s = getComputedStyle(e), [a, b] = [luz(s.color), luz(s.backgroundColor)].sort((x, y) => y - x); return [e.getAttribute("data-family"), (a! + 0.05) / (b! + 0.05)] as const; });
  });
  for (const [familia, razao] of razoes) expect(razao, familia!).toBeGreaterThanOrEqual(4.5);
});
