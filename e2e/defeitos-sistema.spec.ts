import { expect, test, type Page } from "@playwright/test";

const previa = (page: Page, n = 1) => page.locator(".previa").nth(n);

test("ContextMenu: dentro da área, o campo e o botão são deles; o botão direito abre o menu", async ({ page }) => {
  await page.goto("/componentes/context-menu");
  const quadro = previa(page), campo = quadro.getByLabel("Observação");
  await campo.click();
  await page.keyboard.type("a b c");
  await expect(campo).toHaveValue("a b c");
  await quadro.getByRole("button", { name: "Salvar observação" }).click();
  await expect(page.getByRole("menu")).toHaveCount(0);
  await quadro.getByRole("button", { name: "Salvar observação" }).click({ button: "right" });
  await expect(page.getByRole("menuitem", { name: "Abrir ficha" })).toBeFocused();
});

test("MultiSelect e Combobox: a lista longa rola até a opção ativa, e o mouse parado não a rouba", async ({ page }) => {
  for (const [slug, nome] of [["multi-select", /^Estados atendidos/], ["combobox", "Estado"]] as const) {
    await page.goto(`/componentes/${slug}`);
    const campo = previa(page).getByRole("combobox", { name: nome }), lista = page.getByRole("listbox");
    await campo.click();
    await expect(lista).toBeVisible();
    // O mouse fica parado sobre a lista enquanto as setas a rolam.
    await lista.getByRole("option").nth(2).hover();
    await page.waitForTimeout(300);
    for (let i = 0; i < 12; i++) { await page.keyboard.press("ArrowDown"); await page.waitForTimeout(60); }
    const ativa = page.locator(`[id="${await campo.getAttribute("aria-activedescendant")}"]`);
    await expect(ativa).toHaveText("Paraíba");
    const [l, a] = [(await lista.boundingBox())!, (await ativa.boundingBox())!];
    expect(l.height).toBeLessThanOrEqual(302);
    expect(a.y).toBeGreaterThanOrEqual(l.y - 1);
    expect(a.y + a.height).toBeLessThanOrEqual(l.y + l.height + 1);
  }
});

test("ChatThread: carregar o histórico deixa a leitura no lugar", async ({ page }) => {
  await page.goto("/componentes/chat-thread");
  const quadro = previa(page), rolagem = quadro.locator("[data-chat-scroller]");
  await quadro.scrollIntoViewIfNeeded();
  const topoDe = (texto: string) => rolagem.evaluate((r, t) => {
    const linha = [...r.querySelectorAll("li")].find(li => li.innerText.includes(t))!;
    return Math.round(linha.getBoundingClientRect().top - r.getBoundingClientRect().top);
  }, texto);
  // No topo, onde o navegador não ancora sozinho, e no meio, onde ele ancora.
  for (const [topo, texto] of [[0, "Mensagem 40"], [300, "Mensagem 27"]] as const) {
    await rolagem.evaluate((r, y) => { r.scrollTop = y; }, topo);
    await page.waitForTimeout(150);
    const antes = await topoDe(texto);
    await quadro.getByRole("button", { name: "Carregar anteriores" }).click();
    await page.waitForTimeout(400);
    expect(Math.abs(await topoDe(texto) - antes)).toBeLessThanOrEqual(2);
    await expect(quadro.getByRole("button", { name: /nova|new/i }).filter({ hasNotText: "Receber" })).toHaveCount(0);
  }
  await quadro.getByRole("button", { name: "Receber mensagem" }).click();
  await expect(quadro.getByRole("button", { name: /1 .*nova/i })).toBeVisible();
});

test("NotificationCenter: o aviso que chega aparece na contagem e na lista", async ({ page }) => {
  await page.goto("/componentes/notification-center");
  const quadro = previa(page);
  await quadro.getByRole("button", { name: "Simular aviso" }).click();
  await quadro.getByRole("button", { name: "Notificações, 2 não lidas" }).click();
  await expect(page.getByRole("dialog").getByText("Mensagem nova 1")).toBeVisible();
});

test("DatePicker: depois de escolher o dia, o Tab segue adiante e fica lá", async ({ page }) => {
  await page.goto("/componentes/date-picker");
  const campo = previa(page, 0).getByRole("button", { name: /Vencimento/ });
  await campo.click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  await page.waitForTimeout(400);
  await expect(campo).not.toBeFocused();
  expect(await page.evaluate(() => document.activeElement !== document.body && !document.activeElement!.closest("[role=dialog]"))).toBe(true);
});

test("TimePicker: abrir com o mouse e escolher com o teclado", async ({ page }) => {
  await page.goto("/componentes/time-picker");
  const campo = previa(page, 0).getByRole("combobox");
  await campo.click();
  await expect(campo).toBeFocused();
  const antes = await campo.innerText();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("listbox")).toHaveCount(0);
  expect(await campo.innerText()).not.toBe(antes);
});
