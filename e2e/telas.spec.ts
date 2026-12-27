import { expect, test, type Locator, type Page } from "@playwright/test";

const quadro = (page: Page, i = 0) => page.locator(".previa").nth(i);
const coluna = (page: Page, nome: string, i = 0) => quadro(page, i).getByRole("region", { name: new RegExp(`^${nome},`) });
// Pelo CSS: na mão, o cartão de origem fica escondido do leitor de tela.
const nomes = (c: Locator) => c.locator("li a").allTextContents();
const meio = async (l: Locator) => { const r = (await l.boundingBox())!; return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; };
const semCopia = (page: Page) => expect(page.locator("body > [aria-hidden=true][class*=copia]")).toHaveCount(0);

test("Sidebar: recolhida, cada item cabe na barra, a dica diz o nome e ⌘B volta", async ({ page }) => {
  await page.goto("/componentes/sidebar");
  const nav = quadro(page).getByRole("navigation", { name: "Sistema" }), item = nav.getByRole("button", { name: "Conversas, 3" });
  await quadro(page).getByRole("button", { name: "Recolher menu" }).click();
  await expect.poll(async () => (await nav.boundingBox())!.width).toBeLessThan(65);
  const barra = (await nav.boundingBox())!, caixa = (await item.boundingBox())!;
  expect(caixa.x + caixa.width).toBeLessThanOrEqual(barra.x + barra.width - 8);
  await item.hover();
  await expect(page.getByRole("tooltip")).toContainText("Conversas");
  await item.focus();
  await page.keyboard.press("ControlOrMeta+b");
  await expect.poll(async () => (await nav.boundingBox())!.width).toBeGreaterThan(260);
  await expect(item).toBeFocused();
});

test("Sidebar em 390 px: gaveta que fecha ao escolher", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto("/componentes/sidebar");
  await quadro(page).getByRole("button", { name: "Abrir menu" }).click();
  const gaveta = page.getByRole("dialog", { name: "Sistema" });
  await gaveta.getByRole("button", { name: "Contatos" }).click();
  await expect(gaveta).toHaveCount(0);
  await expect(quadro(page).locator("p", { hasText: "Contatos" })).toBeVisible();
  await expect(quadro(page).getByRole("button", { name: "Abrir menu" })).toBeFocused();
});

test("Kanban: arrastar com o mouse muda de coluna e de posição, e não abre o link do cartão", async ({ page }) => {
  await page.goto("/componentes/kanban");
  const novo = coluna(page, "Novo"), proposta = coluna(page, "Proposta");
  await quadro(page).scrollIntoViewIfNeeded();
  const de = await meio(novo.getByRole("link", { name: "Ana Souza" })), para = await meio(proposta.getByRole("listitem").first());
  await page.mouse.move(de.x, de.y);
  await page.mouse.down();
  await page.mouse.move(para.x, para.y + 50, { steps: 12 });
  await expect.poll(() => nomes(proposta)).toEqual(["Davi Rocha", "Ana Souza"]);
  await page.mouse.up();
  await expect(proposta).toHaveAccessibleName("Proposta, 2");
  await semCopia(page);
  expect(new URL(page.url()).hash).toBe("");
  // Sem arrastar, o link continua valendo.
  await proposta.getByRole("link", { name: "Ana Souza" }).click();
  expect(new URL(page.url()).hash).toBe("#cliente-1");
});

test("Kanban: Esc no meio do arraste devolve o cartão", async ({ page }) => {
  await page.goto("/componentes/kanban");
  const novo = coluna(page, "Novo");
  await expect(novo.getByRole("listitem")).toHaveCount(3);
  const antes = await nomes(novo);
  await quadro(page).scrollIntoViewIfNeeded();
  const de = await meio(novo.getByRole("listitem").first()), para = await meio(coluna(page, "Proposta"));
  await page.mouse.move(de.x, de.y);
  await page.mouse.down();
  await page.mouse.move(para.x, para.y, { steps: 8 });
  await expect.poll(() => nomes(novo)).toHaveLength(2);
  await page.keyboard.press("Escape");
  await expect.poll(() => nomes(novo)).toEqual(antes);
  await page.mouse.up();
  await semCopia(page);
});

test("Kanban: se o sistema recusa, o cartão volta e o anúncio diz", async ({ page }) => {
  await page.goto("/componentes/kanban");
  const alca = quadro(page, 1).getByRole("button", { name: "Mover Sem permissão para encerrar" });
  await alca.focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await expect(coluna(page, "Encerrado", 1).getByRole("listitem")).toHaveAttribute("aria-busy", "true");
  await expect(coluna(page, "Aberto", 1).getByRole("listitem")).toHaveCount(2);
  await expect(quadro(page, 1).getByRole("status")).toHaveText("Não foi possível mover Sem permissão para encerrar. O cartão voltou para Aberto.");
  await expect(alca).toBeFocused();
});

test("Kanban em toque: segurar pega; deslizar logo rola a página e não pega", async ({ browser }) => {
  const contexto = await browser.newContext({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true });
  const page = await contexto.newPage(), cdp = await contexto.newCDPSession(page);
  const toque = (type: "touchStart" | "touchMove" | "touchEnd", x = 0, y = 0) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
  await page.goto("/componentes/kanban");
  const novo = coluna(page, "Novo"), bruno = novo.getByRole("listitem").nth(1);
  await bruno.scrollIntoViewIfNeeded();
  let p = await meio(bruno);
  const rolagem = await page.evaluate(() => scrollY);
  await toque("touchStart", p.x, p.y);
  for (let i = 1; i <= 8; i++) await toque("touchMove", p.x, p.y - i * 20);
  await page.waitForTimeout(350);
  expect(await quadro(page).locator("[data-pego]").count()).toBe(0);
  await toque("touchEnd");
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(rolagem);

  await bruno.evaluate(e => e.scrollIntoView({ block: "center" }));
  // A rolagem é suave: só mede depois que ela para.
  await page.evaluate(() => new Promise<void>(pronto => {
    let antes = -1, iguais = 0;
    const olhar = () => { iguais = scrollY === antes ? iguais + 1 : 0; antes = scrollY; if (iguais > 9) pronto(); else requestAnimationFrame(olhar); };
    olhar();
  }));
  p = await meio(bruno);
  const parada = await page.evaluate(() => scrollY);
  await toque("touchStart", p.x, p.y);
  await expect(quadro(page).locator("[data-pego]")).toHaveCount(1);
  for (let i = 1; i <= 10; i++) await toque("touchMove", p.x, p.y - i * 8);
  await expect.poll(() => nomes(novo)).toEqual(["Bruno Lima", "Ana Souza", "Carla Reis"]);
  expect(await page.evaluate(() => scrollY)).toBe(parada);
  await toque("touchEnd");
  await semCopia(page);
  expect(await nomes(novo)).toEqual(["Bruno Lima", "Ana Souza", "Carla Reis"]);
  await contexto.close();
});
