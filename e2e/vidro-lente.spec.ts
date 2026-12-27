import { expect, test, type Locator, type Page } from "@playwright/test";
import { abrir } from "./apoio/condicoes";

const LENTE = 1;
test.use({ hasTouch: true, viewport: { width: 390, height: 800 } });

type Passo = { tipo: "pointerdown" | "pointermove" | "pointerup" | "pointercancel"; x: number; y: number };
/** O dedo, nos três motores: os mesmos eventos que o navegador manda, sempre para o elemento em que o toque começou. */
async function dedo(page: Page, { tipo, x, y }: Passo) {
  await page.evaluate(({ tipo, x, y }) => {
    const w = window as unknown as { _alvo?: Element };
    if (tipo === "pointerdown") w._alvo = document.elementFromPoint(x, y)!;
    w._alvo!.dispatchEvent(new PointerEvent(tipo, { bubbles: true, cancelable: true, composed: true, pointerId: 7, pointerType: "touch", isPrimary: true, button: tipo === "pointermove" ? -1 : 0, buttons: tipo === "pointerup" ? 0 : 1, clientX: x, clientY: y }));
  }, { tipo, x, y });
}
const meio = async (l: Locator) => { const c = (await l.boundingBox())!; return { x: c.x + c.width / 2, y: c.y + c.height / 2, w: c.width, h: c.height }; };
const peca = (palco: Locator) => palco.getByRole("group", { name: "Período" });
const opcao = (palco: Locator, name: string) => peca(palco).getByRole("button", { name });
const lente = (palco: Locator) => peca(palco).locator("> [data-state]");
const escolhida = (palco: Locator) => peca(palco).locator("[aria-pressed=true]").innerText();
const preparar = async (page: Page) => { const palco = await abrir(page, "segmented-control", LENTE); await expect(page.locator(".palco-area > *")).toHaveCount(2); await page.evaluate(() => document.fonts.ready); await peca(palco).evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" })); return palco; };
const segurar = async (page: Page, palco: Locator, nome: string) => { const m = await meio(opcao(palco, nome)); await dedo(page, { tipo: "pointerdown", ...m }); await expect(lente(palco)).toBeVisible(); return m; };

test("deslize rápido, sem tempo para a lente, escolhe a opção sob o dedo; tremer no lugar é só um clique", async ({ page }) => {
  const palco = await preparar(page), clique = () => opcao(palco, "Semana").evaluate(b => b.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 })));
  const de = await meio(opcao(palco, "Semana")), ate = await meio(opcao(palco, "Ano"));
  await peca(palco).evaluate((_, [de, ate]) => {
    const alvo = document.elementFromPoint(de.x, de.y)!, manda = (tipo: string, x: number) => alvo.dispatchEvent(new PointerEvent(tipo, { bubbles: true, cancelable: true, pointerId: 7, pointerType: "touch", isPrimary: true, clientX: x, clientY: de.y }));
    manda("pointerdown", de.x); manda("pointermove", (de.x + ate.x) / 2); manda("pointermove", ate.x); manda("pointerup", ate.x);
  }, [de, ate] as const);
  await clique();
  await expect(peca(palco).locator("[aria-pressed=true]")).toHaveText("Ano");
  await expect(lente(palco)).toHaveCount(0);
  await dedo(page, { tipo: "pointerdown", ...de });
  await dedo(page, { tipo: "pointermove", x: de.x + de.w / 2 - 4, y: de.y });
  await dedo(page, { tipo: "pointerup", x: de.x + de.w / 2 - 4, y: de.y });
  await clique();
  await expect(peca(palco).locator("[aria-pressed=true]")).toHaveText("Semana");
});

test("arrastar e soltar confirma uma vez só, e o clique que vem atrás não desfaz", async ({ page }) => {
  const palco = await preparar(page), de = await segurar(page, palco, "Semana"), ate = await meio(opcao(palco, "Ano"));
  for (let i = 1; i <= 6; i++) await dedo(page, { tipo: "pointermove", x: de.x + ((ate.x - de.x) * i) / 6, y: de.y });
  expect(await escolhida(palco)).toBe("Semana");
  await dedo(page, { tipo: "pointerup", x: ate.x, y: ate.y });
  await opcao(palco, "Semana").evaluate(b => b.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 })));
  await expect(peca(palco).locator("[aria-pressed=true]")).toHaveText("Ano");
  await expect(lente(palco)).toHaveCount(0);
  await expect(palco.getByText("R$ 517.400")).toBeVisible();
  await opcao(palco, "Dia").tap();
  expect(await escolhida(palco)).toBe("Dia");
});

for (const [lado, dx, dy] of [["cima", 0, -1], ["baixo", 0, 1]] as const) {
  test(`sair 24 px por ${lado} cancela; menos que isso, não`, async ({ page }) => {
    const palco = await preparar(page), de = await segurar(page, palco, "Semana"), ate = await meio(opcao(palco, "Ano")), caixa = await meio(peca(palco));
    await dedo(page, { tipo: "pointermove", x: ate.x + dx, y: caixa.y + dy * (caixa.h / 2 + 22) });
    await expect(lente(palco)).toHaveAttribute("data-state", "open");
    await dedo(page, { tipo: "pointermove", x: ate.x + dx, y: caixa.y + dy * (caixa.h / 2 + 26) });
    await expect(lente(palco)).toHaveCount(0);
    // Voltar não reabre o gesto cancelado.
    await dedo(page, { tipo: "pointermove", ...ate });
    await dedo(page, { tipo: "pointerup", ...ate });
    await opcao(palco, "Semana").evaluate(b => b.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 })));
    await page.waitForTimeout(200);
    expect(await escolhida(palco)).toBe("Semana");
    expect(de.x).toBeLessThan(ate.x);
  });
}

test("mouse, teclado e movimento reduzido: nenhuma lente", async ({ page }) => {
  const palco = await preparar(page), m = await meio(opcao(palco, "Mês"));
  await page.mouse.move(m.x, m.y);
  await page.mouse.down();
  await page.waitForTimeout(250);
  await expect(lente(palco)).toHaveCount(0);
  await page.mouse.up();
  expect(await escolhida(palco)).toBe("Mês");
  await page.keyboard.press("ArrowRight");
  expect(await escolhida(palco)).toBe("Ano");
  await expect(lente(palco)).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  const parado = await preparar(page);
  await dedo(page, { tipo: "pointerdown", ...(await meio(opcao(parado, "Dia"))) });
  await page.waitForTimeout(250);
  await expect(lente(parado)).toHaveCount(0);
  expect(await peca(parado).locator("> div").evaluate(el => getComputedStyle(el).touchAction)).toBe("auto");
});

test("quando as opções não cabem, arrastar continua rolando a lista", async ({ page }) => {
  const palco = await preparar(page);
  await peca(palco).evaluate(el => { el.style.width = "150px"; });
  await expect(peca(palco).locator("> div")).toHaveAttribute("data-sobra", "fim");
  expect(await peca(palco).locator("> div").evaluate(el => getComputedStyle(el).touchAction)).toBe("auto");
  await dedo(page, { tipo: "pointerdown", ...(await meio(opcao(palco, "Dia"))) });
  await page.waitForTimeout(250);
  await expect(lente(palco)).toHaveCount(0);
});

test.describe("com toques de verdade", () => {
  test.skip(({ browserName }) => browserName !== "chromium", "só o Chromium deixa mandar toques que o próprio navegador interpreta");

  const mao = async (page: Page) => {
    const cdp = await page.context().newCDPSession(page);
    const tocar = (type: "touchStart" | "touchMove" | "touchEnd", x = 0, y = 0) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
    return tocar;
  };

  test("arrastar para baixo começando na peça rola a página, sem escolher nada", async ({ page }) => {
    const palco = await preparar(page), tocar = await mao(page), m = await meio(opcao(palco, "Ano"));
    for (const espera of [0, 160]) {
      const antes = await page.evaluate(() => scrollY);
      const y = (await meio(opcao(palco, "Ano"))).y;
      await tocar("touchStart", m.x, y);
      await page.waitForTimeout(espera);
      for (let i = 1; i <= 12; i++) { await tocar("touchMove", m.x + (i % 2), y + i * 10); await page.waitForTimeout(16); }
      await tocar("touchEnd");
      await page.waitForTimeout(400);
      expect(antes - await page.evaluate(() => scrollY), `depois de ${espera} ms`).toBeGreaterThan(70);
      expect(await escolhida(palco)).toBe("Semana");
      await expect(lente(palco)).toHaveCount(0);
      await peca(palco).evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" }));
      await page.waitForTimeout(100);
    }
  });

  test("deslizar em 20 ms escolhe", async ({ page }) => {
    const palco = await preparar(page), tocar = await mao(page), de = await meio(opcao(palco, "Semana")), ate = await meio(opcao(palco, "Ano"));
    // Sem esperar a resposta de cada toque, que esticaria o gesto além dos 80 ms.
    const idas = [tocar("touchStart", de.x, de.y)];
    for (let i = 1; i <= 3; i++) { idas.push(tocar("touchMove", de.x + ((ate.x - de.x) * i) / 3, de.y)); await new Promise(ok => { setTimeout(ok, 20 / 3); }); }
    idas.push(tocar("touchEnd"));
    await Promise.all(idas);
    await expect(peca(palco).locator("[aria-pressed=true]")).toHaveText("Ano");
  });

  test("arrastar para o lado escolhe, e a página não anda", async ({ page }) => {
    const palco = await preparar(page), tocar = await mao(page), de = await meio(opcao(palco, "Dia")), ate = await meio(opcao(palco, "Mês"));
    const antes = await page.evaluate(() => scrollY);
    await tocar("touchStart", de.x, de.y);
    await expect(lente(palco)).toBeVisible();
    for (let i = 1; i <= 12; i++) { await tocar("touchMove", de.x + ((ate.x - de.x) * i) / 12, de.y + i); await page.waitForTimeout(16); }
    await tocar("touchEnd");
    await expect(peca(palco).locator("[aria-pressed=true]")).toHaveText("Mês");
    await expect(lente(palco)).toHaveCount(0);
    expect(await page.evaluate(() => scrollY)).toBe(antes);
  });
});
