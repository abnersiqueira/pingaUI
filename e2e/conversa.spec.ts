import { expect, test } from "@playwright/test";

const semVazar = (page: import("@playwright/test").Page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

test("EmojiPicker: os dados só chegam ao abrir; a seta para baixo segue a coluna que se vê; escolher põe no cursor", async ({ page }) => {
  const pedidos: string[] = [];
  page.on("request", r => { if (/emojis-/.test(r.url())) pedidos.push(r.url()); });
  await page.goto("/componentes/emoji-picker");
  const quadro = page.locator(".previa").first(), campo = quadro.getByRole("textbox", { name: "Mensagem" });
  await campo.click();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.press("ArrowLeft");
  await quadro.getByRole("button", { name: "Emoji" }).click();
  const camada = page.getByRole("dialog", { name: "Escolher emoji" });
  await expect(camada.getByRole("searchbox")).toBeFocused();
  await expect(camada.getByRole("option").first()).toBeVisible();
  expect(pedidos).toHaveLength(1);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowRight");
  const caixa = () => page.evaluate(() => { const r = document.activeElement!.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y) }; });
  const antes = await caixa();
  await page.keyboard.press("ArrowDown");
  const depois = await caixa();
  // Um pixel é arredondamento.
  expect(Math.abs(depois.x - antes.x)).toBeLessThanOrEqual(1);
  expect(depois.y).toBeGreaterThan(antes.y);
  await camada.getByRole("searchbox").fill("caminhao");
  await page.keyboard.press("Enter");
  await expect(camada).toHaveCount(0);
  await expect(campo).toHaveValue(/^🚚|^🚛|^🚒/);
});

test("EmojiPicker em 320 px com toque: cabe, com alvos de 44 px", async ({ browser }) => {
  const contexto = await browser.newContext({ viewport: { width: 320, height: 560 }, hasTouch: true, isMobile: true });
  const page = await contexto.newPage();
  await page.goto("/componentes/emoji-picker");
  await page.locator(".previa").first().getByRole("button", { name: "Emoji" }).tap();
  const camada = page.getByRole("dialog", { name: "Escolher emoji" });
  await expect(camada.getByRole("option").first()).toBeVisible();
  // A camada entra crescendo: só mede depois que ela para.
  await camada.evaluate(e => Promise.all(e.getAnimations().map(x => x.finished)));
  const caixa = (await camada.boundingBox())!;
  expect(caixa.x).toBeGreaterThanOrEqual(0);
  expect(caixa.x + caixa.width).toBeLessThanOrEqual(320);
  expect(caixa.y).toBeGreaterThanOrEqual(0);
  expect(caixa.y + caixa.height).toBeLessThanOrEqual(560);
  for (const alvo of [camada.getByRole("option").first(), camada.getByRole("button").first(), camada.getByRole("radio").last()]) {
    const r = (await alvo.boundingBox())!;
    expect(Math.min(r.width, r.height)).toBeGreaterThanOrEqual(44);
    expect(r.x + r.width).toBeLessThanOrEqual(caixa.x + caixa.width);
  }
  expect(await semVazar(page)).toBeLessThanOrEqual(0);
  // A última categoria começa fora da vista e aparece quando a grade chega nela.
  const bandeiras = camada.getByRole("button", { name: "Bandeiras" });
  await expect(bandeiras).not.toBeInViewport({ ratio: 1 });
  await camada.getByRole("listbox").evaluate(e => { e.scrollTop = e.scrollHeight; });
  await expect(bandeiras).toBeInViewport({ ratio: 0.95 });
  await contexto.close();
});

test("Questionnaire: muda de caminho, falha e envia na segunda vez", async ({ page }) => {
  await page.goto("/componentes/questionnaire");
  const quadro = page.locator(".previa").first();
  await quadro.getByRole("radio", { name: /elogiar/ }).check();
  await quadro.getByRole("button", { name: "Continuar" }).click();
  await expect(quadro.getByRole("heading", { name: "Quer contar mais?" })).toBeFocused();
  await expect(quadro.getByRole("button", { name: "Enviar" })).toBeVisible();
  await quadro.getByRole("button", { name: "Voltar" }).click();
  await expect(quadro.getByRole("radio", { name: /elogiar/ })).toBeChecked();

  const nota = page.locator(".previa").nth(1);
  await nota.getByRole("radio", { name: "Bom" }).check();
  await nota.getByRole("button", { name: "Enviar" }).click();
  await expect(nota.getByRole("alert")).toContainText("Não foi possível enviar.");
  await nota.getByRole("button", { name: "Enviar" }).click();
  await expect(nota.getByRole("status")).toHaveText("Nota registrada. Obrigado!");
});
