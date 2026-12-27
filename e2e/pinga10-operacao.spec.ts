import { expect, test, type Page } from "@playwright/test";

const url = "/telas/atendimento#operacao";
const erros: string[] = [];
test.beforeEach(async ({ page }) => {
  erros.length = 0;
  page.on("pageerror", e => { if (!e.message.startsWith("ResizeObserver loop")) erros.push(e.message); });
  page.on("console", m => { if (m.type() === "error") erros.push(m.text()); });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto(url);
  await expect(mosaico(page)).toBeVisible();
});
test.afterEach(() => { expect(erros).toEqual([]); });

const mosaico = (page: Page) => page.getByRole("region", { name: "Conversas", exact: true });
const linhas = (page: Page) => page.getByRole("grid").or(page.getByRole("table")).last().getByRole("row");

test("os números batem com a fila do atendimento, e Abrir leva à conversa", async ({ page }) => {
  const legenda = mosaico(page).getByRole("button", { name: /^Espera uma pessoa/ });
  await page.getByRole("button", { name: "Pausar" }).click();
  await expect(page.getByText(/^Parada às \d\d:\d\d$/)).toBeVisible();
  expect(Number((await legenda.innerText()).match(/\d+/)![0])).toBeGreaterThanOrEqual(5);
  await expect(page.getByText(/5 na sua fila/)).toBeVisible();
  await page.getByRole("link", { name: "Abrir conversa com Colégio Horizonte" }).click();
  await expect(page.getByRole("region", { name: /^Conversa com/ })).toBeVisible();
  await expect(page).toHaveURL(/#atendimento\/horizonte$/);
});

test("filtrar pela legenda, tentar de novo, e a linha não sai de baixo do ponteiro", async ({ page }) => {
  await page.getByRole("button", { name: "Pausar" }).click();
  await mosaico(page).getByRole("button", { name: /^Falhou/ }).click();
  await expect(page.getByRole("heading", { level: 2, name: /^Falhou/ })).toBeVisible();
  const botao = page.getByRole("button", { name: /^Tentar de novo: / }).first(), nome = (await botao.getAttribute("aria-label"))!.replace("Tentar de novo: ", ""), total = await page.getByRole("button", { name: /^Tentar de novo: / }).count();
  await botao.click();
  // Mesmo parada, a tela mostra o que a pessoa fez.
  const linha = linhas(page).filter({ hasText: nome });
  await expect(linha).toContainText("Com a IA");
  await expect(page.getByRole("button", { name: /^Tentar de novo: / })).toHaveCount(total - 1);
  await page.mouse.move(700, 20);
  await page.getByRole("heading", { level: 1 }).focus();
  await expect(linha).toHaveCount(0);
});

test("clicar em um quadrado mostra só aquela conversa, e dá para voltar", async ({ page }) => {
  await page.getByRole("button", { name: "Pausar" }).click();
  await mosaico(page).locator("[data-i='40']").click();
  const nome = await mosaico(page).locator("[data-texto]").textContent();
  await expect(page.getByRole("heading", { level: 2, name: nome! })).toBeVisible();
  await expect(linhas(page).filter({ hasText: nome! })).toHaveCount(1);
  await page.getByRole("button", { name: "Ver o que pede atenção" }).click();
  await expect(page.getByRole("heading", { level: 2, name: /^Pedem atenção/ })).toBeVisible();
});

test("ao vivo os dados andam; em pausa ficam parados; ao continuar, voltam", async ({ page }) => {
  const quadro = () => mosaico(page).locator("[data-i]").evaluateAll(l => l.map(e => e.getAttribute("style") ?? "vaga").join());
  const um = await quadro();
  await expect.poll(quadro, { timeout: 8000 }).not.toBe(um);
  await page.getByRole("button", { name: "Pausar" }).click();
  const dois = await quadro();
  await page.waitForTimeout(3000);
  expect(await quadro()).toBe(dois);
  await page.getByRole("button", { name: "Continuar" }).click();
  await expect(page.getByText("Ao vivo", { exact: true })).toBeVisible();
  await expect.poll(quadro, { timeout: 8000 }).not.toBe(dois);
});

test("avisar a equipe troca o botão pelo que aconteceu", async ({ page }) => {
  await page.getByRole("button", { name: "Pausar" }).click();
  const botao = page.getByRole("button", { name: /^Avisar .+ sobre / }).first(), nome = (await botao.getAttribute("aria-label"))!.split(" sobre ")[1]!;
  await botao.click();
  await expect(linhas(page).filter({ hasText: nome })).toContainText("Avisada");
});

for (const largura of [360, 768, 1440]) test(`nada vaza de lado em ${largura} px`, async ({ page }) => {
  await page.setViewportSize({ width: largura, height: 900 });
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => {
    const raiz = document.querySelector("main")!;
    return [...raiz.querySelectorAll<HTMLElement>("*")].filter(el => {
      if (!el.checkVisibility() || el.closest("svg")) return false;
      for (let p: HTMLElement | null = el.parentElement; p && p !== raiz; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowX) || getComputedStyle(p).clipPath !== "none") return false;
      return el.getBoundingClientRect().right > innerWidth + 1;
    }).map(el => el.outerHTML.slice(0, 100));
  })).toEqual([]);
  // O valor da média cabe na coluna dela.
  expect(await page.getByRole("region", { name: "Novas por minuto" }).evaluate(r => { const m = [...r.querySelectorAll("span")].filter(e => !e.children.length && /^Média \d+$/.test(e.textContent!) && getComputedStyle(e).visibility !== "hidden")[0]!; return m.getBoundingClientRect().right <= r.getBoundingClientRect().right - 8; })).toBe(true);
});
