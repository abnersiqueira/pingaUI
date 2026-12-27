import { expect, test, type Page } from "@playwright/test";
import { terminar } from "./apoio/tempo";

const longo = "mariaeduarda.albuquerque.financeiro@associacaocomercial.exemplo.com.br";
const semRolagemLateral = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test("com a janela aberta, F8 leva aos botões do aviso e Tab volta à janela", async ({ page }) => {
  await page.goto("/componentes/toast");
  await page.getByRole("button", { name: "Erro", exact: true }).click();
  await page.getByRole("navigation", { name: "Principal" }).getByRole("link", { name: "Camadas" }).click();
  await page.getByRole("navigation", { name: "Principal" }).getByRole("link", { name: "Dialog" }).click();
  await page.getByRole("button", { name: "Abrir janela" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  const onde = () => page.evaluate(() => (document.activeElement?.closest("[role=region]") ? "aviso" : document.activeElement?.closest("[role=dialog]") ? "janela" : "fora"));
  await expect.poll(onde).toBe("janela");
  await page.keyboard.press("F8");
  await expect.poll(onde).toBe("aviso");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(page.locator('li[data-tone="danger"]').getByRole("button", { name: "Fechar" })).toBeFocused();
  await page.keyboard.press("Tab");
  expect(await onde()).toBe("janela");

  // Esc no aviso fecha só o aviso; o que foi digitado na janela continua lá.
  await page.getByRole("dialog").getByLabel("Motivo").fill("Resolvido");
  await page.keyboard.press("F8");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape"); // repetido enquanto o aviso ainda sai
  await expect(page.locator("li[data-tone]")).toHaveCount(0);
  await expect(page.getByRole("dialog").getByLabel("Motivo")).toHaveValue("Resolvido");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

for (const width of [320, 1280]) {
  test(`aviso com palavra longa mantém o botão fechar na tela em ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 });
    await page.goto("/componentes/toast");
    await page.getByRole("button", { name: "Erro", exact: true }).click();
    const aviso = page.locator('li[data-tone="danger"]');
    await aviso.locator("[data-title]").evaluate((el, t) => { el.textContent = t; }, longo);
    const box = (await aviso.getByRole("button", { name: "Fechar" }).boundingBox())!;
    expect(box.x + box.width).toBeLessThanOrEqual(width);
  });
}

test("janela em 320px: texto longo não corta os botões, e Fechar continua à vista ao rolar", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 480 });
  await page.goto("/componentes/dialog");
  await page.getByRole("button", { name: "Abrir janela" }).click();
  const janela = page.getByRole("dialog");
  const fechar = janela.getByRole("button", { name: "Fechar", exact: true }).last();
  await terminar(page);
  const antes = (await fechar.boundingBox())!, caixa = (await janela.boundingBox())!;
  expect(Math.round(antes.x + antes.width)).toBe(Math.round(caixa.x + caixa.width - 17));
  expect(Math.round(antes.y)).toBe(Math.round(caixa.y + 17));
  await janela.getByRole("heading").evaluate((el, t) => { el.textContent = `${t} `.repeat(30); }, longo);
  // Conteúdo do sistema: parágrafo com palavra longa quebra, e imagem fica do próprio tamanho.
  const imagem = await janela.getByLabel("Motivo").evaluate((el, t) => {
    const corpo = el.parentElement!.parentElement!, p = document.createElement("p"), img = new Image();
    p.textContent = t;
    img.src = "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='64' height='64'/>";
    corpo.append(p, img);
    return img.decode().then(() => img.getBoundingClientRect().width);
  }, longo);
  expect(imagem).toBe(64);
  expect(await janela.evaluate(el => el.scrollWidth - el.clientWidth)).toBe(0);
  await janela.evaluate(el => { el.scrollTop = el.scrollHeight; });
  expect(await janela.evaluate(el => el.scrollTop)).toBeGreaterThan(100);
  await expect(fechar).toBeInViewport();
});

test("botão com texto longo quebra em vez de alargar a página; na tabela, fica em uma linha", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/componentes/button");
  await page.locator("main").getByRole("button", { name: "Salvar" }).first().locator("[data-text]").evaluate(el => { el.textContent = "Enviar o contrato para todos os clientes selecionados"; });
  expect(await semRolagemLateral(page)).toBe(0);
  // Ao lado de um texto, numa linha apertada, o botão quebra entre palavras, nunca letra por letra.
  for (const rota of ["button", "action-button"]) {
    await page.goto(`/componentes/${rota}`);
    const altura = await page.locator("main").getByRole("button", { name: "Salvar" }).first().evaluate(el => {
      (el.querySelector("[data-current]") ?? el.querySelector("[data-text]"))!.textContent = "Reenviar";
      const linha = document.createElement("div"), texto = document.createElement("span"), caixa = document.createElement("div");
      linha.style.cssText = "display:flex;width:280px;gap:8px";
      texto.textContent = "Associação Comercial e Industrial do Norte";
      el.before(linha);
      linha.append(texto, caixa);
      caixa.append(el);
      return el.getBoundingClientRect().height;
    });
    expect(altura, rota).toBeLessThanOrEqual(48);
  }
  await page.goto("/componentes/data-table");
  const acao = page.getByRole("grid", { name: "Com ações", exact: true }).getByRole("row").nth(1).getByRole("button");
  await expect(acao).toHaveCSS("white-space", "nowrap");
});

test("célula e título cortados mostram o texto inteiro sob o ponteiro", async ({ page }) => {
  await page.goto("/componentes/data-table");
  const grid = page.getByRole("grid", { name: "Com ações", exact: true });
  const valor = grid.getByRole("row").nth(1).getByText("R$ 1.234.567.890,12");
  await valor.hover();
  expect(await valor.evaluate(el => (el as HTMLElement).title === el.textContent)).toBe(true);
  const titulo = grid.getByRole("columnheader").nth(1).locator("span").first();
  await titulo.evaluate(el => { el.textContent = "Valor total do contrato assinado no ano"; });
  const dentro = await titulo.evaluate(el => {
    const cell = el.closest('[role="columnheader"]')!.getBoundingClientRect(), box = el.getBoundingClientRect();
    return box.left >= cell.left && box.right <= cell.right;
  });
  expect(dentro).toBe(true);
});

test("com o mouse em um aviso, o tempo de todos para, e o quarto não o tira", async ({ page }) => {
  await page.goto("/componentes/toast");
  await page.clock.install();
  const criar = (nome: string) => page.getByRole("button", { name: nome, exact: true }).evaluate(el => (el as HTMLElement).click());
  for (const nome of ["Informação", "Sucesso", "Alerta"]) await criar(nome);
  const avisos = page.locator("li[data-toast-id][data-state=open]");
  await avisos.first().hover();
  await page.clock.runFor(20_000);
  await expect(avisos).toHaveCount(3);
  await criar("Informação");
  await expect(page.locator('li[data-tone="success"][data-state=open]')).toHaveCount(0);
  await expect(page.locator('li[data-tone="info"][data-state=open]')).toHaveCount(2);
  await page.mouse.move(5, 5);
  await page.clock.runFor(6000);
  await expect(avisos).toHaveCount(0);
});
