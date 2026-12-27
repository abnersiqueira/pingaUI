import { expect, test, type Locator } from "@playwright/test";

const caixa = async (l: Locator) => (await l.boundingBox())!;

test("tabela no celular: o cabeçalho se alinha com as linhas", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/componentes/sortable-data-table");
  const tabela = page.locator(".palco-area").first().getByRole("table"), cab = tabela.getByRole("row").first(), linha = tabela.getByRole("row").nth(1);
  const [a, b] = [await caixa(cab.getByRole("checkbox")), await caixa(linha.getByRole("checkbox"))];
  expect(Math.abs(a.x + a.width / 2 - (b.x + b.width / 2))).toBeLessThan(1);
  const texto = (l: Locator) => l.evaluate(el => { const r = document.createRange(); r.selectNodeContents(el); const c = r.getBoundingClientRect(); return { x: c.left, fim: c.right }; });
  const [nome, ana] = [await texto(cab.getByText("Nome", { exact: true })), await texto(linha.getByText("Ana Souza", { exact: true }))];
  expect(Math.abs(nome.x - ana.x)).toBeLessThan(2);
  const [conversas, doze] = [await texto(cab.getByText("Conversas", { exact: true })), await texto(linha.getByText("12", { exact: true }))];
  expect(Math.abs(conversas.fim - doze.fim)).toBeLessThan(2);
});

test("ConfirmMorph: o botão que confirma a exclusão usa a cor de perigo", async ({ page }) => {
  await page.goto("/componentes/confirm-morph");
  const palco = page.locator(".palco-area").first();
  await palco.getByRole("button", { name: "Excluir cliente" }).click();
  await page.mouse.move(0, 0);
  // O fundo sai de um color-mix e vem em oklab: os dois lados viram pixel antes de comparar.
  const pixel = (l: Locator, cor?: string) => l.evaluate((el, cor) => {
    const d = document.createElement("i"); d.style.background = cor ?? ""; document.body.append(d);
    const c = document.createElement("canvas").getContext("2d")!; c.fillStyle = getComputedStyle(cor ? d : el).backgroundColor; d.remove(); c.fillRect(0, 0, 1, 1);
    return [...c.getImageData(0, 0, 1, 1).data].join();
  }, cor);
  const confirmar = palco.getByRole("button", { name: "Excluir", exact: true });
  await expect(confirmar).toBeVisible();
  await expect.poll(() => pixel(confirmar)).toBe(await pixel(confirmar, "var(--g-danger-solid)"));
});

test("agenda: o nome do evento de 1 hora mostra só linhas inteiras", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/componentes/event-calendar");
  const nome = page.locator(".palco-area").first().getByText("Reunião do time", { exact: true }).first();
  await expect(nome).toBeVisible();
  // O evento corta o que passa dele: a caixa do nome precisa caber inteira, em linhas completas.
  const m = await nome.evaluate(el => { const e = el.closest("button, [role=button]")!.getBoundingClientRect(), n = el.getBoundingClientRect(), lh = parseFloat(getComputedStyle(el).lineHeight); return { sobra: n.bottom - e.bottom, linhas: n.height / lh }; });
  expect(m.sobra).toBeLessThanOrEqual(0);
  expect(Math.abs(m.linhas - Math.round(m.linhas))).toBeLessThan(.05);
});
