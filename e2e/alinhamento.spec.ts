import { expect, test, type Page } from "@playwright/test";

const xs = (page: Page, tabela: string) => page.getByRole("grid", { name: tabela, exact: true }).evaluate(grid =>
  [...grid.querySelectorAll('[role="row"]')].slice(0, 6).map(row => [...row.children].map(c => Math.round(c.getBoundingClientRect().x)).join(",")));

for (const width of [390, 1280]) for (const tabela of ["Clientes", "Com ações"]) {
  test(`colunas alinhadas em ${width}px (${tabela})`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/componentes/data-table");
    await expect(page.getByRole("grid", { name: tabela, exact: true }).getByRole("row").nth(1)).toBeVisible();
    expect(new Set(await xs(page, tabela)).size).toBe(1);
  });
}

test("valor alinhado à direita é cortado no fim, com reticências", async ({ page }) => {
  await page.goto("/componentes/data-table");
  const text = page.getByRole("grid", { name: "Com ações" }).getByRole("row").nth(1).getByText("R$ 1.234.567.890,12");
  const info = await text.evaluate(el => {
    const cell = el.closest('[role="gridcell"]')!.getBoundingClientRect(), box = el.getBoundingClientRect();
    return { dentro: box.left >= cell.left, reticencias: getComputedStyle(el).textOverflow, cortado: el.scrollWidth > el.clientWidth };
  });
  expect(info).toEqual({ dentro: true, reticencias: "ellipsis", cortado: true });
});
