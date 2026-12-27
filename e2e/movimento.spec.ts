import { expect, test, type Locator, type Page } from "@playwright/test";
import { lento } from "./apoio/tempo";

declare global { interface Window { larguras: Animation[] } }

/** Toda animação de largura nasce pausada, e o teste escolhe o instante: nada depende do relógio da máquina. */
const abrir = async (page: Page, texto = "Enviar com erro") => {
  await page.addInitScript(() => {
    window.larguras = [];
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (...args) {
      const animation = animate.apply(this, args);
      if (JSON.stringify(args[0]).includes("width")) { animation.pause(); window.larguras.push(animation); }
      return animation;
    };
  });
  await page.goto("/componentes/action-button");
  return page.locator("main button[data-state]").filter({ hasText: texto });
};
const largura = (botao: Locator) => botao.evaluate(el => parseFloat(getComputedStyle(el).width));
const total = (page: Page) => page.evaluate(() => window.larguras.length);

test("movimento reduzido: a largura troca sem animar", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const botao = await abrir(page), inicial = await largura(botao);
  await botao.click();
  await expect(botao).toHaveAttribute("aria-busy", "true");
  expect(await largura(botao)).not.toBeCloseTo(inicial, 0);
  expect(await total(page)).toBe(0);
});

test("reserveWidth mantém a largura em todos os estados", async ({ page }) => {
  const botao = await abrir(page, "Importar contatos"), inicial = await largura(botao);
  await botao.click();
  await expect(botao).toHaveAttribute("aria-busy", "true");
  expect(await largura(botao)).toBe(inicial);
  await page.locator("main").getByRole("button", { name: "Cancelar" }).click();
  await expect(botao).toHaveAttribute("data-state", "idle");
  expect(await largura(botao)).toBe(inicial);
  expect(await total(page)).toBe(0);
});

test("em 320px, texto de espera maior que a tela não rola a página nem anima", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  const botao = await abrir(page);
  await botao.locator('[data-label="pending"] [data-text]').evaluate(el => { el.textContent = "Enviando o contrato para todos os clientes selecionados na lista de cobrança"; });
  const sobra = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(await sobra()).toBeLessThanOrEqual(0);
  await botao.click();
  await expect(botao).toHaveAttribute("aria-busy", "true");
  expect(await sobra()).toBeLessThanOrEqual(0);
  expect(await total(page)).toBe(0);
  // Quebrou em linhas, inteiro dentro do botão.
  const cabe = await botao.evaluate(el => {
    const linha = document.createRange(), caixa = el.getBoundingClientRect();
    linha.selectNodeContents(el.querySelector("[data-current] [data-text]")!);
    return [...linha.getClientRects()].every(r => r.left >= caixa.left && r.right <= caixa.right && r.bottom <= caixa.bottom);
  });
  expect(cabe).toBe(true);
});

test("em tela larga, numa linha apertada ou numa célula, o texto aparece inteiro", async ({ page }) => {
  for (const [i, exemplo] of (["Publicar fluxo", "Importar contatos"] as const).entries()) for (const onde of ["linha", "celula"]) {
    const botao = i ? page.locator("main button[data-state]").filter({ hasText: exemplo }) : await abrir(page, exemplo);
    if (i) await page.goto("/componentes/action-button");
    const corte = await botao.evaluate((el, onde) => {
      const caixa = document.createElement("div");
      caixa.style.width = "420px";
      const longo = "Associação Comercial e Industrial do Vale do São Francisco e região, filial de Petrolina";
      caixa.innerHTML = onde === "linha" ? `<div style="display:flex;gap:8px"><span>${longo}</span></div>` : `<table><tbody><tr><td>${longo}</td><td></td></tr></tbody></table>`;
      el.before(caixa);
      (onde === "linha" ? caixa.firstElementChild! : caixa.querySelector("td:last-child")!).append(el);
      const linha = document.createRange(), texto = el.querySelector("[data-current]")!;
      linha.selectNodeContents(texto);
      const dentro = linha.getBoundingClientRect(), area = texto.parentElement!.getBoundingClientRect();
      return Math.max(area.left - dentro.left, dentro.right - area.right);
    }, onde);
    expect(corte, `${exemplo}, ${onde}`).toBeLessThanOrEqual(0.5);
  }
});

const altura = (alvo: Locator) => alvo.evaluate(el => el.getBoundingClientRect().height);
const movendo = (page: Page) => page.evaluate(() => document.querySelectorAll("main [data-moving]").length);

test("Field: a página que já abre com erro não se move", async ({ page }) => {
  await page.goto("/componentes/field");
  await lento(page);
  await expect(page.getByText("Complete o e-mail")).toBeVisible();
  expect(await movendo(page)).toBe(0);
});

test("Field, movimento reduzido: a mensagem ocupa o lugar na hora e só esmaece", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/componentes/field");
  await lento(page, ["spring", "spring-slow"]);
  const entrada = page.getByLabel("Responsável", { exact: true }), caixa = entrada.locator(".."), inicial = await altura(caixa);
  await page.getByRole("button", { name: "Conferir" }).click();
  const aberta = await altura(caixa);
  expect(aberta).toBeGreaterThan(inicial + 15);
  await entrada.fill("Ana");
  // Ao sair, o texto apaga antes de a altura fechar.
  expect(await altura(caixa)).toBeCloseTo(aberta, 1);
  await expect(page.getByText("Escolha quem cuida da conta")).toBeAttached();
});

test.describe("DataTable", () => {
  const tabela = (page: Page, nome: string) => page.getByRole("grid", { name: nome, exact: true });
  /** Lugar de cada linha na tela, pelo texto da primeira coluna, e o lugar em que ela deveria parar. */
  const linhas = (grid: Locator) => grid.evaluate(el => {
    const corpo = el.querySelector("[role=rowgroup]")!.getBoundingClientRect().top;
    return Object.fromEntries([...el.querySelectorAll<HTMLElement>("[data-index]")].map(l => [l.querySelector("[role=gridcell]")!.textContent!, { y: l.getBoundingClientRect().top - corpo, fim: Number(l.dataset.index) * 44 }]));
  });

  test("movimento reduzido: ordenar troca na hora", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/componentes/data-table");
    const grid = tabela(page, "Com ações");
    await grid.getByRole("button", { name: "Valor" }).click();
    await expect(grid.getByRole("columnheader", { name: "Valor" })).toHaveAttribute("aria-sort", "ascending");
    for (const { y, fim } of Object.values(await linhas(grid))) expect(Math.abs(y - fim)).toBeLessThanOrEqual(1);
  });
});
