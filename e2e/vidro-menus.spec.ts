import { expect, test, type Locator, type Page } from "@playwright/test";
import { abrir } from "./apoio/condicoes";
import { menorContraste } from "./apoio/contraste";
import { instante, lento, terminar } from "./apoio/tempo";

type Gesto = (page: Page, palco: Locator) => Promise<void>;
const primeiro: Gesto = (_, palco) => palco.getByRole("button").first().click();
const ultimo: Gesto = (_, palco) => palco.getByRole("button").last().click();
const passar = (alvo: string): Gesto => async (page, palco) => {
  const c = (await palco.locator(alvo).first().boundingBox())!;
  await page.mouse.move(c.x + c.width * 0.45, c.y + c.height * 0.45);
  await page.mouse.move(c.x + c.width * 0.5, c.y + c.height * 0.5, { steps: 4 });
};
const setaAbaixo = (gesto: Gesto): Gesto => async (page, palco) => { await gesto(page, palco); await page.locator("[data-weight]").last().waitFor(); await page.keyboard.press("ArrowDown"); };

const listas: Record<string, Gesto> = {
  "dropdown-menu": primeiro, "split-button": ultimo, "button-group": ultimo, select: (_, palco) => palco.getByRole("combobox").click(),
  "context-menu": (_, palco) => palco.locator("> *").first().click({ button: "right", position: { x: 60, y: 20 } }), "user-menu": primeiro,
  "page-header": (_, palco) => palco.getByRole("button", { name: "Mais ações" }).click(), "swipe-actions": (_, palco) => palco.locator("[data-swipe-more]").first().click(),
};
const paineis: Record<string, Gesto> = {
  popover: primeiro, "hover-card": passar("a, button"), "notification-center": primeiro, "emoji-picker": primeiro, "floating-button-group": async () => {},
  reactions: (_, palco) => palco.getByRole("button", { name: "Adicionar reação" }).click(),
};
const graficos: Record<string, Gesto> = {
  "brush-chart": passar("svg"), "slope-chart": passar("svg"), streamgraph: passar("svg"), ridgeline: passar("svg"), "line-chart": passar("svg"),
  treemap: passar("[aria-roledescription=treemap]"), "waffle-chart": passar('[class*="_grid_"]'), "activity-heatmap": passar('[class*="_grid_"]'),
};
const todas = { ...Object.fromEntries(Object.entries(listas).map(([s, g]) => [s, setaAbaixo(g)])), ...paineis, ...graficos };
const vidro = (page: Page) => page.locator('[data-weight]:not([data-state="closed"])').last();
/** O WebKit às vezes guarda o penúltimo valor de uma transição que já acabou: a espera é pela transição, não pelo número. */
const chegar = (camada: Locator) => expect.poll(() => camada.evaluate(el => el.getAnimations().every(a => a.playState === "finished"))).toBe(true);
const opacidade = (camada: Locator) => camada.evaluate(el => Number(getComputedStyle(el).opacity));

for (const [slug, gesto] of Object.entries(todas)) {
  test(`${slug}: texto principal e apagado com 4,5:1 no pior fundo`, async ({ page }) => {
    for (const [tema, fundo] of [["dark", "#fff"], ["light", "#000"]] as const) {
      const palco = await abrir(page, slug);
      await page.evaluate(t => { document.documentElement.dataset.theme = t; }, tema);
      await gesto(page, palco);
      const camada = vidro(page);
      await chegar(camada);
      expect(await camada.evaluate(el => getComputedStyle(el).backdropFilter)).toContain("blur");
      // Tudo que não é a camada vira uma parede de uma cor só. A lista de avisos, vazia, fica acima dela e a cobriria.
      const fora = "*:not([data-weight], [data-weight] *)";
      await page.addStyleTag({ content: `*,*::before,*::after{transition:none!important}[data-toast-list]:empty{display:none!important}${fora},${fora}::before,${fora}::after{background:${fundo}!important;color:${fundo}!important;border-color:${fundo}!important;outline-color:${fundo}!important;box-shadow:none!important;fill:${fundo}!important;stroke:${fundo}!important;opacity:1!important}` });
      await page.waitForTimeout(350);
      expect(await opacidade(camada)).toBe(1);
      const medidas = await menorContraste(page, camada);
      expect(medidas.length, tema).toBeGreaterThan(0);
      expect(medidas.filter(m => m.contraste < (m.texto === "ícone" ? 3 : 4.5)), tema).toEqual([]);
    }
  });

  // Um de cada família: todos usam a mesma camada.
  if (["dropdown-menu", "popover", "line-chart"].includes(slug)) test(`${slug}: na ordem comum, e sem desfoque para quem não quer vidro`, async ({ page }) => {
    await gesto(page, await abrir(page, slug));
    const camada = vidro(page);
    await expect(camada).toBeVisible();
    // A barra flutuante fica no lugar em que a tela a põe.
    if (slug !== "floating-button-group") expect(await camada.evaluate(el => getComputedStyle(el).zIndex)).toBe(slug in graficos ? "80" : "60");
    // A preferência já vale quando a camada abre, como no aparelho de quem a usa.
    for (const [nome, midia, consulta] of [["forced-colors", { forcedColors: "active", contrast: null }, "(forced-colors: active)"], ["mais contraste", { forcedColors: null, contrast: "more" }, "(prefers-contrast: more)"], ["material sólido", { forcedColors: null, contrast: null }, ""]] as const) {
      await page.emulateMedia(midia);
      const palco = await abrir(page, slug);
      // Motor que não imita a condição: nada a conferir nele.
      if (consulta && !(await page.evaluate(c => matchMedia(c).matches, consulta))) { test.info().annotations.push({ type: "não imitado", description: nome }); continue; }
      if (!consulta) await page.evaluate(() => { document.documentElement.dataset.material = "solid"; });
      await gesto(page, palco);
      expect(await camada.evaluate(el => {
        const s = getComputedStyle(el), ctx = document.createElement("canvas").getContext("2d")!;
        ctx.fillStyle = s.backgroundColor; ctx.fillRect(0, 0, 1, 1);
        return `${s.backdropFilter} ${ctx.getImageData(0, 0, 1, 1).data[3]}`;
      }), nome).toBe("none 255");
    }
  });
}

const botaoDe: Record<string, (palco: Locator) => Locator> = {
  "dropdown-menu": p => p.getByRole("button").first(), popover: p => p.getByRole("button").first(),
};
for (const [slug, achar] of Object.entries(botaoDe)) {
  test(`${slug}: reabrir no meio da saída vale o clique e parte de onde está`, async ({ page }) => {
    const palco = await abrir(page, slug), botao = achar(palco);
    await lento(page);
    const c = (await botao.boundingBox())!, clicar = () => page.mouse.click(c.x + c.width / 2, c.y + c.height / 2);
    await clicar();
    const camada = page.locator("[data-weight]").last();
    await expect(camada).toHaveAttribute("data-state", "open");
    await terminar(page);
    await page.keyboard.press("Escape");
    await expect(camada).toHaveAttribute("data-state", "closed");
    expect(await page.evaluate(() => getComputedStyle(document.body).pointerEvents)).not.toBe("none");
    await instante(page, 30);
    const antes = await opacidade(camada);
    expect(antes).toBeGreaterThan(0.05);
    expect(antes).toBeLessThan(0.95);
    await clicar();
    await expect(camada).toHaveAttribute("data-state", "open");
    expect(Math.abs(await opacidade(camada) - antes)).toBeLessThan(0.05);
    await terminar(page);
    expect(await opacidade(camada)).toBe(1);
    // Fechada de vez, some e devolve a página.
    await page.keyboard.press("Escape");
    await terminar(page);
    await expect(camada).toHaveCount(0);
    expect(await page.evaluate(() => getComputedStyle(document.body).pointerEvents)).not.toBe("none");
  });
}

for (const toque of [false, true]) {
  test.describe(toque ? "no toque" : "com o mouse", () => {
    test.use({ hasTouch: toque });
    test(`linha de menu com ${toque ? 44 : 32} px e ícone no mesmo lugar em todos`, async ({ page, browserName }) => {
      const medidas: Record<string, object> = {};
      for (const [slug, gesto] of Object.entries(listas)) {
        await gesto(page, await abrir(page, slug));
        // O Firefox e o WebKit do teste não viram ponteiro grosso só com hasTouch.
        if (toque && !(await page.evaluate(() => matchMedia("(pointer: coarse)").matches))) { test.skip(true, `${browserName} não imita toque`); return; }
        const camada = vidro(page);
        await chegar(camada);
        await page.waitForTimeout(300);
        medidas[slug] = await camada.evaluate(raiz => {
          const itens = [...raiz.querySelectorAll<HTMLElement>("[role=menuitem], [role=menuitemcheckbox], [role=option]")], caixa = raiz.getBoundingClientRect();
          const com = itens.map(i => i.querySelector<HTMLElement>("[data-icone]")).find(Boolean), r = itens[0]!.getBoundingClientRect();
          return { alturas: [...new Set(itens.map(i => Math.round(i.getBoundingClientRect().height)))], margem: Math.round(r.x - caixa.x), icone: com ? Math.round(com.getBoundingClientRect().x - caixa.x) : 16, lado: com ? com.getBoundingClientRect().width : 16, letra: getComputedStyle(itens[0]!).fontSize };
        });
      }
      const igual = { alturas: [toque ? 44 : 32], margem: 6, icone: 16, lado: 16, letra: "13px" };
      expect(medidas).toEqual(Object.fromEntries(Object.keys(listas).map(s => [s, igual])));
    });
  });
}
