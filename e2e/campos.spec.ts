import { expect, test, type Locator, type Page } from "@playwright/test";

const campo = (page: Page, rotulo: string) => page.locator("main").getByRole("textbox", { name: rotulo }).first();
const estado = (alvo: Locator) => alvo.evaluate((el: HTMLInputElement) => [el.value, el.selectionStart, el.selectionEnd]);
const cursor = (alvo: Locator, n: number) => alvo.evaluate((el: HTMLInputElement, n) => { el.focus(); el.setSelectionRange(n, n); }, n);
// Sem tocar na área de transferência da máquina. O campo recebe um trecho de uma vez, como ao colar.
const colar = (page: Page, texto: string) => page.evaluate(t => document.execCommand("insertText", false, t), texto);

test("CPF: digitar no meio, apagar para os dois lados, recusar e colar mantêm texto e cursor", async ({ page }) => {
  await page.goto("/componentes/cpf-field");
  const cpf = campo(page, "CPF");
  await cpf.pressSequentially("12345678909");
  expect(await estado(cpf)).toEqual(["123.456.789-09", 14, 14]);
  await cursor(cpf, 5);
  await cpf.press("7");
  expect(await estado(cpf)).toEqual(["123.456.789-09", 5, 5]);
  await cpf.press("Backspace");
  expect(await estado(cpf)).toEqual(["123.567.890-9", 3, 3]);
  await cpf.press("4");
  expect(await estado(cpf)).toEqual(["123.456.789-09", 5, 5]);
  await cursor(cpf, 3);
  await cpf.press("Delete");
  expect(await estado(cpf)).toEqual(["123.567.890-9", 3, 3]);
  await cpf.selectText();
  await colar(page, "CPF: 529.982.247-25");
  expect(await estado(cpf)).toEqual(["529.982.247-25", 14, 14]);
});

test("R$ e telefone: o cursor acompanha a pontuação que entra sozinha", async ({ page }) => {
  await page.goto("/componentes/money-field");
  const valor = campo(page, "Mensalidade");
  await valor.pressSequentially("1500");
  await cursor(valor, 1);
  await valor.press("2");
  expect(await estado(valor)).toEqual(["12.500", 2, 2]);
  await valor.press("Tab");
  await expect(valor).toHaveValue("12.500,00");
  await valor.selectText();
  await colar(page, "R$ 1.234,56");
  await expect(valor).toHaveValue("1.234,56");
  await page.goto("/componentes/phone-field");
  const telefone = campo(page, "WhatsApp");
  await telefone.pressSequentially("5511900000000");
  await expect(telefone).toHaveValue("55 (11) 90000-0000");
  await telefone.press("Tab");
  await expect(telefone).toHaveValue("(11) 90000-0000");
});

test("desfazer nunca separa a tela do valor enviado", async ({ page }) => {
  await page.goto("/componentes/cpf-field");
  const cpf = page.locator("form").getByRole("textbox"), envio = page.locator('input[type="hidden"][name="cpf"]');
  const iguais = async () => expect((await cpf.inputValue()).replace(/\D/g, "")).toBe(await envio.inputValue());
  await cpf.pressSequentially("1234567");
  for (let i = 0; i < 4; i++) { await page.keyboard.press("ControlOrMeta+z"); await iguais(); }
  await cpf.selectText();
  await colar(page, "529.982.247-25");
  await iguais();
  for (let i = 0; i < 4; i++) { await page.keyboard.press("ControlOrMeta+z"); await iguais(); }
  await cpf.fill("529.982.247-25");
  await expect(envio).toHaveValue("52998224725");
});

const contarCliques = (page: Page) => page.locator("form").getByRole("button").evaluate(botao => {
  const w = window as unknown as { cliques: number };
  w.cliques = 0;
  botao.addEventListener("click", () => { w.cliques++; });
});
const cliques = (page: Page) => page.evaluate(() => (window as unknown as { cliques: number }).cliques);

test("sair do campo errado apertando Salvar não perde o clique; pelo Tab, a mensagem abre na hora", async ({ page }) => {
  await page.goto("/componentes/cpf-field");
  const cpf = page.locator("form").getByRole("textbox"), salvar = page.locator("form").getByRole("button");
  await contarCliques(page);
  await cpf.pressSequentially("12");
  // As demonstrações carregam aos poucos, e cada uma empurra as de baixo.
  await page.waitForLoadState("networkidle");
  await salvar.scrollIntoViewIfNeeded();
  const { x, y, width } = (await salvar.boundingBox())!;
  // Perto da borda de cima: a mensagem empurraria o botão para baixo.
  await page.mouse.move(x + width / 2, y + 3);
  await page.mouse.down();
  await page.waitForTimeout(100);
  // O toque encolhe o botão em menos de 1 px de cada lado.
  expect(Math.abs((await salvar.boundingBox())!.y - y)).toBeLessThanOrEqual(1);
  await expect(cpf).not.toHaveAttribute("aria-invalid");
  await page.mouse.up();
  await expect(cpf).toHaveAttribute("aria-invalid", "true");
  expect(await cliques(page)).toBe(1);
  await page.reload();
  await cpf.pressSequentially("12");
  await cpf.press("Tab");
  await expect(cpf).toHaveAttribute("aria-invalid", "true", { timeout: 50 });
});

test("com toque, o clique também chega", async ({ browser, browserName, baseURL }) => {
  test.skip(browserName === "firefox", "o Playwright não simula o toque do Firefox para Android");
  const context = await browser.newContext({ hasTouch: true, baseURL }), page = await context.newPage();
  await page.goto("/componentes/cpf-field");
  const cpf = page.locator("form").getByRole("textbox");
  await contarCliques(page);
  await cpf.tap();
  await cpf.pressSequentially("12");
  await page.locator("form").getByRole("button").tap();
  await expect(cpf).toHaveAttribute("aria-invalid", "true");
  expect(await cliques(page)).toBe(1);
  await context.close();
});

test("em 320 px, com textos de 60 caracteres sem espaço, nada sai da tela nem passa por baixo do sinal", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  const longo = "maria.aparecida.de.souza.oliveira.santos@empresa-exemplo.com.br";
  for (const slug of ["cpf-field", "money-field"]) {
    await page.goto(`/componentes/${slug}`);
    const entrada = page.locator(".palco-area").first().getByRole("textbox").first();
    await entrada.evaluate((el, longo) => {
      const raiz = el.parentElement!.parentElement!;
      raiz.querySelector("label")!.firstChild!.textContent = longo;
      raiz.querySelector("[id$=-help]")!.firstChild!.textContent = longo;
    }, longo);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    const { campoFim, sinal, recuo, prefixo } = await entrada.evaluate(el => {
      const caixa = el.parentElement!, r = el.getBoundingClientRect(), estilo = getComputedStyle(el);
      const antes = el.previousElementSibling?.getBoundingClientRect();
      return { campoFim: r.right - parseFloat(estilo.paddingRight), sinal: caixa.lastElementChild!.getBoundingClientRect().left, recuo: r.left + parseFloat(estilo.paddingLeft), prefixo: antes?.right ?? 0 };
    });
    expect(campoFim).toBeLessThanOrEqual(sinal);
    expect(recuo).toBeGreaterThan(prefixo);
  }
});

test("em toque, 44 px de altura e texto de 16 px", async ({ browser, browserName, baseURL }) => {
  test.skip(browserName !== "chromium", "só o Chromium simula o ponteiro de toque nas media queries");
  const context = await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 800 }, baseURL }), page = await context.newPage();
  for (const slug of ["cpf-field", "money-field"]) {
    await page.goto(`/componentes/${slug}`);
    const entrada = page.locator("main").getByRole("textbox").first();
    expect((await entrada.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await expect(entrada).toHaveCSS("font-size", "16px");
    if (slug === "money-field") await expect(page.locator("main").getByText("R$", { exact: true }).first()).toHaveCSS("font-size", "16px");
  }
  await context.close();
});

test("em alto contraste, o visto e o indicador aparecem", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "forced-colors só é simulado no Chromium");
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/componentes/cpf-field");
  const cpf = campo(page, "CPF do responsável"), visto = cpf.locator("..").locator("svg");
  await expect(visto).toHaveCSS("opacity", "1");
  const fundo = await cpf.evaluate(el => getComputedStyle(el).backgroundColor);
  expect(await visto.evaluate(el => getComputedStyle(el).color)).not.toBe(fundo);
  await page.goto("/componentes/cep-field");
  const cep = campo(page, "CEP");
  await cep.pressSequentially("01001000");
  const giro = cep.locator("..").locator("[data-spinning]");
  await expect(giro).toHaveCSS("opacity", "1");
  expect(await giro.evaluate(el => getComputedStyle(el).borderTopColor)).not.toBe(fundo);
  await expect(page.getByText("Endereço encontrado")).toBeVisible();
  await expect(campo(page, "Rua")).toHaveValue("Rua das Acácias");
});

test.describe("ponto e vírgula nos campos de número", () => {
  const trocar = async (page: Page, texto: string) => { await page.keyboard.press("ControlOrMeta+a"); await page.keyboard.press("Backspace"); await page.keyboard.type(texto); };

  test("MoneyInput: digitar, inserir de uma vez, recortar e colar dão o mesmo valor, e o cursor fica no lugar", async ({ page }) => {
    await page.goto("/componentes/money-input");
    const campo = page.locator(".palco-area").first().getByRole("spinbutton");
    await campo.click();
    for (const [texto, valor] of [["12.50", "12.5"], ["12,50", "12.5"], ["1.250", "1250"], ["1.250,00", "1250"], ["1.250.000,99", "1250000.99"]] as const) {
      await trocar(page, texto);
      await expect(campo, texto).toHaveAttribute("aria-valuenow", valor);
      // Um trecho inteiro, como o do teclado do celular e o de arrastar.
      await page.keyboard.press("ControlOrMeta+a");
      await page.keyboard.insertText(texto);
      await expect(campo, `${texto} de uma vez`).toHaveAttribute("aria-valuenow", valor);
    }
    await trocar(page, "1250");
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press(".");
    await expect(campo).toHaveValue("12,50");
    expect(await campo.evaluate((i: HTMLInputElement) => i.selectionStart)).toBe(3);
    await trocar(page, "1250");
    await page.keyboard.press("Backspace");
    await expect(campo).toHaveAttribute("aria-valuenow", "125");
  });

  test("NumberField inteiro: 12,5 arredonda ao sair, e o ponto digitado não move o cursor", async ({ page }) => {
    await page.goto("/componentes/number-field");
    const campo = page.locator(".palco-area").first().getByRole("spinbutton");
    await campo.click();
    await trocar(page, "12,5");
    await expect(campo).toHaveValue("12,5");
    await page.keyboard.press("Tab");
    await expect(campo).toHaveValue("13");
    await campo.click();
    await trocar(page, "1.5");
    await expect(campo).toHaveValue("1,5");
    expect(await campo.evaluate((i: HTMLInputElement) => i.selectionStart)).toBe(3);
  });
});
