import { expect, test, type Locator, type Page } from "@playwright/test";
import { abrir, provarCondicoes } from "./apoio/condicoes";

const slug = "message-input";
// Vazia, a caixa é toda neutra: a cor de destaque aparece no botão de enviar, quando há texto.
provarCondicoes(slug, { exemplo: 2 });

const campo = (palco: Locator | Page) => palco.getByRole("textbox").first();
const altura = (alvo: Locator) => alvo.evaluate(el => el.getBoundingClientRect().height);

test("menção: um Ctrl+Z desfaz inteira, refazer traz a ligação de volta, Backspace apaga inteira", async ({ page, browserName }) => {
  test.fixme(browserName === "webkit" && process.platform === "darwin", "no Safari do Mac, desfazer a menção apaga também o texto digitado antes dela");
  const palco = await abrir(page, slug), area = campo(palco), fichas = palco.locator("[aria-hidden] > span", { hasText: "@" });
  await area.click();
  await page.keyboard.type("Oi @joao");
  await expect(palco.getByRole("option")).toHaveText([/João Lima/]);
  await page.keyboard.press("Enter");
  await expect(area).toHaveValue("Oi @João Lima ");
  await expect(fichas).toHaveText(["@João Lima"]);
  await page.keyboard.press("ControlOrMeta+z");
  await expect(area).toHaveValue("Oi @joao");
  await expect(fichas).toHaveCount(0);
  await page.keyboard.press(browserName === "firefox" ? "ControlOrMeta+Shift+z" : "ControlOrMeta+Shift+Z");
  await expect(area).toHaveValue("Oi @João Lima ");
  await expect(fichas).toHaveText(["@João Lima"]);
  await page.keyboard.press("Backspace");
  await page.keyboard.press("Backspace");
  await expect(area).toHaveValue("Oi ");
  await page.keyboard.press("ControlOrMeta+z");
  await expect(fichas).toHaveText(["@João Lima"]);
});

test("cresce com o texto até o teto, sem rolar a página nem cortar uma linha, e volta ao enviar", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1200 });
  const palco = await abrir(page, slug), area = campo(palco);
  await area.click();
  const parada = await page.evaluate(() => scrollY), uma = await altura(area);
  await page.keyboard.type("um");
  expect(await altura(area)).toBe(uma);
  await page.keyboard.press("Shift+Enter");
  await page.keyboard.type("dois");
  expect(await altura(area)).toBeGreaterThan(uma + 15);
  expect(await area.evaluate(el => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(0);
  for (let i = 0; i < 15; i++) await page.keyboard.press("Shift+Enter");
  expect(await altura(area)).toBeLessThanOrEqual(200);
  expect(await page.evaluate(() => scrollY)).toBe(parada);
  await page.keyboard.type("fim");
  await page.keyboard.press("Enter");
  await expect(area).toHaveValue("");
  await expect.poll(() => altura(area)).toBe(uma);
  await expect(area).toBeFocused();
});

test("só com o teclado: enviar, parar e voltar ao texto, sem o foco se perder; enviar não muda de lugar", async ({ page, browserName }) => {
  // No WebKit do Playwright, Tab pula botões, como no Safari sem a opção ligada.
  const tab = browserName === "webkit" ? "Alt+Tab" : "Tab";
  const palco = await abrir(page, slug), area = campo(palco), enviar = palco.getByRole("button", { name: "Enviar mensagem" }), parar = palco.getByRole("button", { name: "Parar resposta" });
  await area.focus();
  await page.keyboard.type("Quem está atrasado?");
  const antes = await enviar.boundingBox();
  await page.keyboard.press("Enter");
  await expect(parar).toBeVisible();
  expect(await enviar.boundingBox()).toEqual(antes);
  await page.keyboard.type("e quanto?");
  await page.keyboard.press("Enter");
  await expect(palco.getByRole("status")).toHaveText("Pare a resposta ou espere terminar para enviar.");
  await expect(area).toHaveValue("e quanto?");
  await page.keyboard.press(tab);
  await expect(palco.getByRole("button", { name: "Anexar arquivo" })).toBeFocused();
  await page.keyboard.press(tab);
  await expect(parar).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(parar).toHaveCount(0);
  await expect(area).toBeFocused();
  await expect(area).toHaveValue("e quanto?");
});

test("composição de verdade e acento morto: o Enter que confirma não envia, e a lista filtra com acento", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "só o protocolo do Chromium abre uma composição");
  const palco = await abrir(page, slug), area = campo(palco), cdp = await page.context().newCDPSession(page);
  await area.click();
  await cdp.send("Input.imeSetComposition", { text: "´", selectionStart: 1, selectionEnd: 1 });
  await cdp.send("Input.insertText", { text: "á" });
  await expect(area).toHaveValue("á");
  await page.keyboard.type(" @jo");
  await cdp.send("Input.imeSetComposition", { text: "~", selectionStart: 1, selectionEnd: 1 });
  await cdp.send("Input.dispatchKeyEvent", { type: "rawKeyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 229 });
  await expect(area).toHaveValue("á @jo~");
  await cdp.send("Input.imeSetComposition", { text: "", selectionStart: 0, selectionEnd: 0 });
  await cdp.send("Input.insertText", { text: "ã" });
  await expect(palco.getByRole("option")).toHaveCount(2);
  await area.fill("");
  await cdp.send("Input.imeSetComposition", { text: "にほん", selectionStart: 3, selectionEnd: 3 });
  await cdp.send("Input.dispatchKeyEvent", { type: "rawKeyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 229 });
  await cdp.send("Input.insertText", { text: "日本" });
  await expect(area).toHaveValue("日本");
  await expect(palco.getByRole("button", { name: "Parar resposta" })).toHaveCount(0);
});

test("celular de 360 px com o teclado aberto: enviar continua à vista, e a lista cabe acima dele", async ({ browser, browserName }) => {
  test.skip(browserName === "firefox", "o Firefox do Playwright não imita celular");
  const contexto = await browser.newContext({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true }), page = await contexto.newPage();
  // O teclado de verdade só existe no aparelho: aqui, a área visível encolhe como ele faz.
  await page.addInitScript(() => {
    const v = Object.assign(new EventTarget(), { offsetTop: 0, offsetLeft: 0, height: innerHeight, width: innerWidth, scale: 1 });
    Object.defineProperty(window, "visualViewport", { configurable: true, value: v });
    Object.assign(window, { teclado: (h: number) => { v.height = innerHeight - h; v.dispatchEvent(new Event("resize")); } });
  });
  const palco = await abrir(page, slug), area = campo(palco), enviar = palco.getByRole("button", { name: "Enviar mensagem" });
  await area.tap();
  // A entrada fica colada no fim da tela, como num chat.
  await palco.evaluate(el => { const caixa = el.querySelector("textarea")!.closest("[role=group]")!; scrollBy(0, caixa.getBoundingClientRect().bottom - innerHeight + 4); });
  await page.evaluate(() => (window as unknown as { teclado: (h: number) => void }).teclado(320));
  const fundo = 740 - 320, caixa = async (l: Locator) => (await l.boundingBox())!;
  await expect.poll(async () => { const c = await caixa(enviar); return c.y + c.height; }).toBeLessThanOrEqual(fundo);
  expect((await caixa(enviar)).height).toBeGreaterThanOrEqual(44);
  await page.keyboard.type("@");
  const lista = palco.getByRole("listbox"), opcao = palco.getByRole("option").first();
  await expect(opcao).toBeVisible();
  const l = await caixa(lista);
  expect(l.y).toBeGreaterThanOrEqual(0);
  expect(l.y + l.height).toBeLessThanOrEqual((await caixa(area)).y);
  expect((await caixa(opcao)).height).toBeGreaterThanOrEqual(44);
  await opcao.tap();
  await expect(area).toHaveValue("@João Lima ");
  await expect(area).toBeFocused();
  // Enter quebra a linha; o botão envia e o teclado não fecha.
  await page.keyboard.press("Enter");
  await expect(area).toHaveValue("@João Lima \n");
  await enviar.tap();
  await expect(area).toHaveValue("");
  await expect(area).toBeFocused();
  await page.evaluate(() => (window as unknown as { teclado: (h: number) => void }).teclado(0));
  await expect.poll(() => palco.evaluate(el => getComputedStyle(el.querySelector("textarea")!.closest("[role=group]")!).translate)).toBe("none");
  await contexto.close();
});

test("anexo: sobe, mostra a porcentagem, e remover no meio cancela", async ({ page }) => {
  const palco = await abrir(page, slug), area = campo(palco);
  await palco.locator("input[type=file]").setInputFiles([{ name: "contrato.pdf", mimeType: "application/pdf", buffer: Buffer.from("x") }, { name: "virus.exe", mimeType: "application/x-msdownload", buffer: Buffer.from("x") }]);
  await expect(palco.getByRole("alert")).toContainText("Tipo de arquivo não aceito: virus.exe");
  await expect(palco.getByRole("progressbar", { name: "contrato.pdf" })).toBeVisible();
  // Pelo teclado: no Safari, clicar não foca o botão.
  await palco.getByRole("button", { name: "Remover contrato.pdf" }).press("Enter");
  await expect(palco.getByRole("progressbar")).toHaveCount(0);
  await expect(area).toBeFocused();
  await palco.locator("input[type=file]").setInputFiles([{ name: "contrato.pdf", mimeType: "application/pdf", buffer: Buffer.from("x") }]);
  await expect(palco.getByText("1 anexo", { exact: true })).toBeVisible({ timeout: 20_000 });
  await palco.getByRole("button", { name: "Enviar mensagem" }).click();
  await expect(palco.getByText("1 anexo", { exact: true })).toHaveCount(0);
});

test("nome de arquivo e texto sem espaço não alargam em 320 px, e a barra não quebra quando Parar aparece", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  const palco = await abrir(page, slug), area = campo(palco), longo = "mariaeduarda.albuquerque.financeiro@associacaocomercial.exemplo.com.br";
  await palco.locator("input[type=file]").setInputFiles([{ name: `${longo}.pdf`, mimeType: "application/pdf", buffer: Buffer.from("x") }]);
  await area.fill(longo);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await expect(palco.getByRole("button", { name: /^Remover/ })).toBeInViewport();
  await expect(palco.getByText("1 anexo", { exact: true })).toBeVisible({ timeout: 20_000 });
  const barra = () => palco.getByRole("button", { name: "Enviar mensagem" }).evaluate(el => el.parentElement!.parentElement!.getBoundingClientRect().height);
  const antes = await barra();
  await area.press("Enter");
  await expect(palco.getByRole("button", { name: "Parar resposta" })).toBeVisible();
  expect(await barra()).toBe(antes);
});
