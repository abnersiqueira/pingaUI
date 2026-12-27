import { expect, test, type Locator, type Page } from "@playwright/test";

const quadro = (page: Page, i = 0) => page.locator(".previa").nth(i);
const parar = (page: Page) => page.evaluate(() => new Promise<void>(pronto => {
  let antes = -1, iguais = 0;
  const olhar = () => { iguais = scrollY === antes ? iguais + 1 : 0; antes = scrollY; if (iguais > 9) pronto(); else requestAnimationFrame(olhar); };
  olhar();
}));
const caixa = async (l: Locator) => (await l.boundingBox())!;

test("EventCalendar: arrastar muda dia e hora de 15 em 15 minutos, e puxar a borda muda o fim", async ({ page }) => {
  // Quarta: há dias antes e depois na mesma semana.
  await page.clock.setFixedTime(new Date(2026, 11, 23, 8));
  await page.goto("/componentes/event-calendar");
  const evento = quadro(page).getByRole("button", { name: /^Treinamento/ });
  await expect(evento).toHaveAccessibleName(/quinta-feira, 24 de dezembro, 14:00 às 16:30/);
  await evento.scrollIntoViewIfNeeded();
  await parar(page);
  const r = await caixa(evento), dia = (await caixa(quadro(page).locator("[data-horas]").first())).width, hora = 52;
  await page.mouse.move(r.x + 30, r.y + 20);
  await page.mouse.down();
  await page.mouse.move(r.x + 30 - dia, r.y + 20 - hora * 1.3, { steps: 10 });
  await page.mouse.up();
  await expect(evento).toHaveAccessibleName(/quarta-feira, 23 de dezembro, 12:45 às 15:15/);
  await expect(page.getByText("Treinamento", { exact: true })).toHaveCount(1); // Arrastar não abriu o evento.

  const novo = await caixa(evento);
  await page.mouse.move(novo.x + 30, novo.y + novo.height - 3);
  await page.mouse.down();
  await page.mouse.move(novo.x + 30, novo.y + novo.height - 3 - hora, { steps: 6 });
  await page.mouse.up();
  await expect(evento).toHaveAccessibleName(/quarta-feira, 23 de dezembro, 12:45 às 14:15/);
});

test("EventCalendar no mês: arrastar entre semanas; a recusa devolve", async ({ page }) => {
  await page.goto("/componentes/event-calendar");
  const agenda = quadro(page, 1), auditoria = agenda.getByRole("button", { name: /^Auditoria/ }), carla = agenda.getByRole("button", { name: /^Férias/ });
  await carla.scrollIntoViewIfNeeded();
  await parar(page);
  const casa = await caixa(agenda.locator("[data-dia]").first()), a = await caixa(auditoria), c = await caixa(carla);
  await page.mouse.move(c.x + 20, c.y + 10);
  await page.mouse.down();
  await page.mouse.move(c.x + 20 + casa.width, c.y + 10, { steps: 6 });
  await page.mouse.up();
  await expect(carla).toHaveAccessibleName(/15.*19 de dezembro/);
  await page.mouse.move(a.x + 20, a.y + 10);
  await page.mouse.down();
  await page.mouse.move(a.x + 20, a.y + 10 + casa.height, { steps: 6 });
  await page.mouse.up();
  await expect(auditoria).toHaveAccessibleName(/16.*17 de dezembro/);
  await expect(auditoria).toHaveAccessibleName(/9.*10 de dezembro/);
  await expect(agenda.getByRole("status")).toContainText("Não foi possível mudar Auditoria");
});

test("EventCalendar em 390 px com toque: deslizar rola, segurar pega, e nada vaza da página", async ({ browser }) => {
  const contexto = await browser.newContext({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true });
  const page = await contexto.newPage(), cdp = await contexto.newCDPSession(page);
  const toque = (type: "touchStart" | "touchMove" | "touchEnd", x = 0, y = 0) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
  await page.clock.setFixedTime(new Date(2026, 11, 23, 8));
  await page.goto("/componentes/event-calendar");
  const agenda = quadro(page), evento = agenda.getByRole("button", { name: /^Reunião do time/ });
  await evento.evaluate(e => e.closest("[data-rolagem]")!.scrollIntoView({ block: "center" }));
  await parar(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  const rolagem = agenda.locator("[data-rolagem]"), topo = () => rolagem.evaluate(e => e.scrollTop), antes = await topo();
  let r = await caixa(evento);
  await toque("touchStart", r.x + 20, r.y + 20);
  for (let i = 1; i <= 6; i++) await toque("touchMove", r.x + 20, r.y + 20 - i * 12);
  await page.waitForTimeout(350);
  await expect(agenda.locator("[data-pego]")).toHaveCount(0);
  await toque("touchEnd");
  await expect.poll(topo).toBeGreaterThan(antes);
  await expect(evento).toHaveAccessibleName(/09:00 às 10:00/);

  await rolagem.evaluate((e, y) => { e.scrollTop = y; }, antes);
  await page.waitForTimeout(300);
  r = await caixa(evento);
  await toque("touchStart", r.x + 20, r.y + 20);
  await expect(agenda.locator("[data-pego]")).toHaveCount(1);
  for (let i = 1; i <= 8; i++) await toque("touchMove", r.x + 20, r.y + 20 + i * 9);
  await toque("touchEnd");
  await expect(evento).toHaveAccessibleName(/10:00 às 11:00/);
  await contexto.close();
});

test("Cascader: níveis, busca e Esc; em 320 px cabe e o toque não abre o teclado", async ({ browser, page }) => {
  await page.goto("/componentes/cascader");
  const campo = quadro(page).getByRole("button", { name: /^Assunto/ });
  await campo.click();
  const busca = page.getByRole("combobox", { name: "Buscar em tudo" });
  await expect(busca).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("dialog").getByRole("option")).toHaveCount(2);
  await page.keyboard.type("duas");
  await expect(page.getByRole("dialog").getByRole("option")).toHaveText(/Cobrado duas vezes.*Cobrança \/ Cartão/);
  await page.keyboard.press("Escape");
  await expect(busca).toHaveValue("");
  await page.keyboard.type("duas");
  await page.keyboard.press("Enter");
  await expect(campo).toHaveAccessibleName("Assunto Cobrança / Cartão / Cobrado duas vezes");
  await expect(campo).toBeFocused();

  const contexto = await browser.newContext({ viewport: { width: 320, height: 640 }, hasTouch: true, isMobile: true }), celular = await contexto.newPage();
  await celular.goto("/componentes/cascader");
  await quadro(celular).getByRole("button", { name: /^Assunto/ }).tap();
  const painel = celular.getByRole("dialog");
  await expect(painel.getByRole("option").first()).toBeVisible();
  await expect(painel.getByRole("combobox")).not.toBeFocused();
  await painel.evaluate(e => Promise.all(e.getAnimations().map(a => a.finished)));
  const r = await caixa(painel);
  expect(r.x).toBeGreaterThanOrEqual(0);
  expect(r.x + r.width).toBeLessThanOrEqual(320);
  expect((await caixa(painel.getByRole("option").first())).height).toBeGreaterThanOrEqual(44);
  await contexto.close();
});
