import { expect, test, type Locator, type Page } from "@playwright/test";
import { abrir, provarCondicoes } from "./apoio/condicoes";

provarCondicoes("approval", { exemplo: 1 });

const pedido = (palco: Locator) => palco.getByRole("group", { name: /lembrete|Unir|desconto|visita|entregas|cardápio/i }).first();
/** Tempo de o cartão se assentar: antes disso, o clique é recusado de propósito. */
const assentar = (page: Page) => page.waitForTimeout(600);
const meio = async (alvo: Locator) => { const b = (await alvo.boundingBox())!; return [b.x + b.width / 2, b.y + b.height / 2] as const; };

test("clique duplo envia uma vez, o foco não cai e vai ao recibo; desfazer volta", async ({ page }) => {
  const palco = await abrir(page, "approval"), cartao = pedido(palco);
  await cartao.getByRole("textbox", { name: "Texto do lembrete" }).fill("Oi! Posso mandar o boleto?");
  await assentar(page);
  const enviar = cartao.getByRole("button", { name: "Enviar para 3 clientes" });
  await enviar.dblclick();
  await expect(enviar).toHaveAttribute("aria-disabled", "true");
  // O WebKit não dá foco a botão clicado com o ponteiro, como o Safari.
  expect(await page.evaluate(() => document.activeElement!.tagName)).toMatch(/BUTTON|BODY/);
  await expect(cartao).toHaveAttribute("data-status", "approved");
  await expect(cartao).toContainText(/Aprovada por você às \d\d:\d\d/);
  const desfazer = cartao.getByRole("button", { name: "Desfazer" });
  await desfazer.focus();
  await page.keyboard.press("Enter");
  await expect(cartao).toHaveAttribute("data-status", "waiting");
  await expect.poll(() => page.evaluate(() => document.activeElement!.closest("[data-status]") !== null)).toBe(true);
  await expect(cartao.getByRole("textbox", { name: "Texto do lembrete" })).toHaveValue("Oi! Posso mandar o boleto?");
});

test("só pelo teclado: aprovar leva o foco ao recibo", async ({ page }) => {
  const palco = await abrir(page, "approval"), cartao = pedido(palco);
  const enviar = cartao.getByRole("button", { name: "Enviar para 3 clientes" });
  await enviar.focus();
  await page.keyboard.press("Enter");
  await page.waitForTimeout(400);
  await expect(enviar).toBeFocused();
  await expect(cartao).toHaveAttribute("data-status", "approved");
  expect(await page.evaluate(() => document.activeElement!.textContent)).toContain("Aprovada por você");
  // Com o prazo correndo e o foco nele, o botão não some da mão da pessoa.
  await cartao.getByRole("button", { name: "Desfazer" }).focus();
  await page.waitForTimeout(10_500);
  await expect(cartao.getByRole("button", { name: "Desfazer" })).toBeFocused();
});

test("texto que chega acima empurra o cartão: o clique daquele instante não decide nada, e o seguinte decide", async ({ page }) => {
  const palco = await abrir(page, "approval"), cartao = pedido(palco);
  await palco.evaluate(el => { el.style.display = "block"; el.insertAdjacentHTML("afterbegin", "<div id=texto></div>"); });
  const recusar = cartao.getByRole("button", { name: "Não enviar" });
  await assentar(page);
  const y0 = (await recusar.boundingBox())!.y;
  await page.evaluate(() => { document.getElementById("texto")!.style.height = "37px"; });
  await page.mouse.click(...await meio(recusar));
  expect((await recusar.boundingBox())!.y).toBeCloseTo(y0 + 37, 0);
  await expect(cartao.getByText("O pedido mudou de lugar", { exact: false }).first()).toBeVisible();
  await expect(cartao.getByRole("textbox", { name: /Motivo/ })).toHaveCount(0);
  await assentar(page);
  await page.mouse.click(...await meio(recusar));
  await expect(cartao.getByRole("textbox", { name: /Motivo/ })).toBeFocused();
});

test("aparecer no meio da digitação não rouba o foco", async ({ page }) => {
  const palco = await abrir(page, "approval", 4), cartao = pedido(palco);
  await palco.evaluate(el => el.insertAdjacentHTML("afterbegin", "<input aria-label=conversa>"));
  await cartao.getByRole("button", { name: "Agora não" }).focus();
  await page.keyboard.press("Enter");
  await expect(cartao).toHaveAttribute("data-status", "denied");
  const campo = page.getByRole("textbox", { name: "conversa" });
  await campo.focus();
  await palco.getByRole("button", { name: "Recomeçar" }).evaluate((b: HTMLButtonElement) => b.click());
  await page.keyboard.type("continuo digitando", { delay: 15 });
  await expect(cartao).toHaveAttribute("data-status", "waiting");
  await expect(campo).toBeFocused();
  await expect(campo).toHaveValue("continuo digitando");
});

test("segurar para confirmar, no lugar do botão", async ({ page }) => {
  const palco = await abrir(page, "approval", 4), cartao = pedido(palco);
  const segurar = cartao.getByRole("button", { name: "Segure para publicar" });
  await segurar.scrollIntoViewIfNeeded();
  await page.mouse.move(...await meio(segurar));
  await page.mouse.down();
  await page.waitForTimeout(300);
  await page.mouse.up();
  await expect(cartao).toHaveAttribute("data-status", "waiting");
  await page.mouse.down();
  await expect(cartao).toHaveAttribute("data-status", "approved");
  await page.mouse.up();
});

test("em sequência: Enter repetido decide um pedido só, e o foco vai ao próximo", async ({ page }) => {
  const palco = await abrir(page, "approval", 2);
  await palco.getByRole("button", { name: "Dar desconto" }).focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  const segundo = palco.getByRole("group", { name: "Remarcar a visita à Autopeças Norte" });
  await expect(segundo).toBeVisible();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  await page.waitForTimeout(900);
  await expect(segundo).toBeVisible();
  expect(await page.evaluate(() => document.activeElement!.textContent)).toContain("Remarcar a visita");
});

test("sem volta: pede a caixa e o motivo, e Esc guarda o que foi digitado", async ({ page }) => {
  const palco = await abrir(page, "approval", 1), cartao = pedido(palco);
  await assentar(page);
  await cartao.getByRole("button", { name: "Unir cadastros" }).click();
  await expect(cartao.getByRole("checkbox")).toBeFocused();
  await expect(cartao.getByText("Marque a caixa para continuar.")).toBeVisible();
  await assentar(page);
  await cartao.getByRole("button", { name: "Recusar" }).click();
  await page.keyboard.type("Falta conferir o CNPJ");
  await page.keyboard.press("Escape");
  await expect(cartao.getByRole("button", { name: "Recusar" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(cartao.getByRole("textbox", { name: "Motivo da recusa" })).toHaveValue("Falta conferir o CNPJ");
  await assentar(page);
  await cartao.getByRole("button", { name: "Confirmar recusa" }).click();
  await expect(cartao).toContainText(/Recusada por Marina Costa/);
  await expect(cartao).toContainText("Falta conferir o CNPJ");
});

test("texto comprido em 320 px: e-mail sem espaço não sai do cartão nem empurra os botões", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  const palco = await abrir(page, "approval", 1), cartao = palco.locator("[data-status]").first();
  await cartao.evaluate(el => {
    const longo = "mariaeduarda.albuquerque.financeiro@associacaocomercial.exemplo.com.br";
    for (const alvo of el.querySelectorAll("h3, li span:not(:has(*)), li:not(:has(*)), button span:not(:has(*)), label span")) alvo.textContent = longo;
  });
  expect(await cartao.evaluate(el => [...el.querySelectorAll("*")].filter(f => !f.closest("[role=status]") && f.getBoundingClientRect().right > el.getBoundingClientRect().right + 1).map(f => f.outerHTML.slice(0, 80)))).toEqual([]);
});
