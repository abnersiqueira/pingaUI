import { expect, test, type Locator, type Page } from "@playwright/test";
import { abrir, provarCondicoes } from "./apoio/condicoes";

const EDITOR = 0, QUADRO = 1, FLUXO = 2, ESTADOS = 3;
provarCondicoes("toolbar", { exemplo: ESTADOS });

const barra = (palco: Locator) => palco.getByRole("toolbar").first();
const botao = (onde: Locator, name: string) => onde.getByRole("button", { name, exact: true });
const focado = (page: Page) => page.evaluate(() => document.activeElement?.getAttribute("aria-label") || (document.activeElement as HTMLElement | null)?.innerText || document.activeElement?.tagName);

test("teclado: um Tab entra, setas passam pelo menu e pelo ToggleGroup, outro Tab sai, e a volta lembra o último", async ({ page }) => {
  const palco = await abrir(page, "toolbar", EDITOR), b = barra(palco);
  const primeiro = botao(b, "Desfazer");
  await primeiro.focus();
  const nomes = [await focado(page)];
  for (let i = 0; i < 20; i++) { await page.keyboard.press("ArrowRight"); const n = await focado(page); if (n === nomes[0]) break; nomes.push(n); }
  expect(nomes).toEqual(["Desfazer", "Refazer", expect.stringMatching(/^Título/), "Negrito", "Itálico", "Código", "Lista", "Lista numerada", "Citação", "Link", "Buscar", "Letra normal", "Letra grande"]);
  await page.keyboard.press("End");
  expect(await focado(page)).toBe("Letra grande");
  await page.keyboard.press("Home");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  expect(await focado(page)).toBe("Negrito");
  await page.keyboard.press("Tab");
  await expect(palco.getByRole("textbox", { name: "Texto da visita" })).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  expect(await focado(page)).toBe("Negrito");
});

test("ferramenta pelo teclado: foco no campo, setas do campo, dois níveis e Esc um por vez", async ({ page }) => {
  const palco = await abrir(page, "toolbar", QUADRO), b = barra(palco);
  await botao(b, "Texto").focus();
  await page.keyboard.press("Enter");
  await expect(botao(b, "Maior")).toBeVisible();
  expect(await focado(page)).toBe("Menor");
  await page.keyboard.press("End");
  expect(await focado(page)).toBe("Cor do texto");
  await page.keyboard.press("Enter");
  await expect(botao(b, "Azul")).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Space");
  await expect(botao(b, "Verde")).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Escape");
  await expect(botao(b, "Cor do texto")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(botao(b, "Texto")).toBeFocused();
  await expect(b.locator("[data-face]")).toHaveCount(1);

  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  const campo = b.getByRole("textbox");
  await expect(campo).toBeFocused();
  await page.keyboard.type("abc");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.type("x");
  await expect(campo).toHaveValue("abxc");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect(botao(b, "Comentar").last()).toBeFocused();
});

test("clique duplo em qualquer ferramenta, ou em Voltar, não aciona o que ficou embaixo do ponteiro", async ({ page }) => {
  const palco = await abrir(page, "toolbar", QUADRO), b = barra(palco);
  await page.evaluate(() => { (window as never as { cliques: string[] }).cliques = []; document.addEventListener("click", e => (window as never as { cliques: string[] }).cliques.push((e.target as Element).closest("button")?.getAttribute("aria-label") ?? "nada"), true); });
  const cliques = () => page.evaluate(() => (window as never as { cliques: string[] }).cliques.splice(0));
  const centro = async (alvo: Locator) => { const c = (await alvo.boundingBox())!; return [c.x + c.width / 2, c.y + c.height / 2] as const; };
  for (const nome of ["Texto", "Comentar"]) {
    await page.mouse.dblclick(...await centro(botao(b, nome)));
    await expect(b.locator("[data-face='']")).toHaveAttribute("data-inativa");
    expect(await cliques()).toEqual([nome]);
    await page.waitForTimeout(600);
    await page.mouse.dblclick(...await centro(botao(b, "Voltar")));
    await expect(b.locator("[data-face='']")).not.toHaveAttribute("data-inativa");
    expect(await cliques()).toEqual(["Voltar"]);
    await page.waitForTimeout(600);
  }
  await expect(botao(b, "Selecionar")).toHaveAttribute("aria-pressed", "true");
});

test("sem espaço: vai para Mais pela largura, sem piscar, sem laço, e volta quando cabe", async ({ page }) => {
  const palco = await abrir(page, "toolbar", EDITOR), b = barra(palco);
  const erros: string[] = [];
  page.on("pageerror", e => erros.push(e.message));
  page.on("console", m => { if (m.type() === "error") erros.push(m.text()); });
  const r = await b.evaluate(async raiz => {
    const pai = raiz.parentElement!, no = raiz.firstElementChild!, face = no.querySelector<HTMLElement>("[data-face='']")!, inteiro = pai.getBoundingClientRect().width, de = pai.style.width;
    const quadros: { passou: number; linhas: number; fora: number }[] = [];
    let mudancas = 0;
    const quadro = () => new Promise(requestAnimationFrame);
    // Depois da pintura: o que a pessoa vê em cada quadro.
    const pintado = () => new Promise<void>(ok => requestAnimationFrame(() => { const c = new MessageChannel(); c.port1.onmessage = () => ok(); c.port2.postMessage(0); }));
    new MutationObserver(l => { mudancas += l.length; }).observe(face, { subtree: true, attributes: true, attributeFilter: ["data-fora"] });
    for (let w = inteiro; w >= 180; w -= 13) {
      pai.style.width = `${w}px`;
      await pintado();
      quadros.push({ passou: no.getBoundingClientRect().right - raiz.getBoundingClientRect().right, linhas: Math.round(no.getBoundingClientRect().height), fora: face.querySelectorAll(":scope > [role=group][data-fora]").length });
    }
    await quadro(); await quadro();
    const antes = mudancas;
    for (let i = 0; i < 20; i++) await quadro();
    const parado = mudancas - antes;
    pai.style.width = de;
    await pintado(); await pintado();
    return { quadros, parado, noFim: face.querySelectorAll(":scope > [data-fora]").length, mais: face.lastElementChild!.hasAttribute("data-fora") };
  });
  expect(r.quadros.filter(q => q.passou > 0.6)).toEqual([]);
  // Uma linha só enquanto há o que recolher.
  expect(r.quadros.filter(q => q.linhas > 46 && q.fora < 5)).toEqual([]);
  expect(Math.max(...r.quadros.map(q => q.fora))).toBe(5);
  expect(r.quadros.map(q => q.fora)).toEqual([...r.quadros.map(q => q.fora)].sort((x, y) => x - y));
  expect(r.parado).toBe(0);
  expect(r.noFim).toBe(1);
  expect(r.mais).toBe(true);
  expect(erros).toEqual([]);
});

test("320 px: o menu Mais aciona e abre a ferramenta, que cabe, e Esc devolve o foco", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  const palco = await abrir(page, "toolbar", EDITOR), b = barra(palco);
  await botao(b, "Mais").click();
  const menu = page.getByRole("menu");
  await expect(menu.getByRole("menuitem", { name: "Lista", exact: true })).toBeVisible();
  // O ToggleGroup também: a escolha aparece marcada e muda daqui.
  await menu.getByRole("menuitemcheckbox", { name: "Letra grande" }).click();
  await expect(menu).toBeHidden();
  await botao(b, "Mais").click();
  await expect(menu.getByRole("menuitemcheckbox", { name: "Letra grande" })).toBeChecked();
  await expect(menu.getByRole("menuitemcheckbox", { name: "Letra normal" })).not.toBeChecked();
  const m = (await menu.boundingBox())!;
  expect(m.x).toBeGreaterThanOrEqual(0);
  expect(m.x + m.width).toBeLessThanOrEqual(320);
  await menu.getByRole("menuitem", { name: /Buscar/ }).click();
  const campo = b.getByRole("textbox", { name: "Buscar no texto" });
  await expect(campo).toBeFocused();
  await expect(b.getByRole("status")).toHaveText("1 de 2");
  const caixa = (await b.locator("> div").boundingBox())!;
  expect(caixa.x + caixa.width).toBeLessThanOrEqual(320);
  expect((await campo.boundingBox())!.width).toBeGreaterThan(90);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await page.keyboard.press("Escape");
  await expect(botao(b, "Mais")).toBeFocused();
});

test("se o grupo em foco não cabe mais, o foco vai para Mais", async ({ page }) => {
  const palco = await abrir(page, "toolbar", EDITOR), b = barra(palco);
  await botao(b, "Citação").focus();
  await b.evaluate(r => { r.parentElement!.style.width = "300px"; });
  await expect(botao(b, "Mais")).toBeFocused();
});

for (const [exemplo, ferramenta] of [[QUADRO, null], [QUADRO, "Texto"], [QUADRO, "Comentar"], [FLUXO, null]] as const) {
  test(`vidro: texto e ícone legíveis no pior fundo (${exemplo === QUADRO ? "quadro" : "fluxo"}, ${ferramenta ?? "barra"})`, async ({ page }) => {
    for (const [tema, fundo] of [["dark", "#fff"], ["light", "#000"], ["light", "#fff"]] as const) {
      const palco = await abrir(page, "toolbar", exemplo), b = barra(palco);
      await page.evaluate(t => { document.documentElement.dataset.theme = t; }, tema);
      if (ferramenta) await botao(b, ferramenta).click();
      await page.mouse.move(2, 2);
      const caixa = b.locator("> div");
      expect(await caixa.evaluate(el => getComputedStyle(el, "::before").backdropFilter)).toContain("blur");
      const fora = "*:not([role=toolbar], [role=toolbar] *)";
      await page.addStyleTag({ content: `*,*::before,*::after{transition:none!important}${fora},${fora}::before,${fora}::after{background:${fundo}!important;color:${fundo}!important;border-color:${fundo}!important;outline-color:${fundo}!important;box-shadow:none!important;fill:${fundo}!important;stroke:${fundo}!important;opacity:1!important}` });
      await page.waitForTimeout(400);
      const alvos = await caixa.evaluate(raiz => {
        const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
        const cor = (c: string) => { ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = c; ctx.fillRect(0, 0, 1, 1); return [...ctx.getImageData(0, 0, 1, 1).data]; };
        return [...raiz.querySelectorAll<HTMLElement>("[data-face]:not([data-inativa]) :is(button, input, span)")]
          .filter(el => !el.closest("[data-fora], [aria-disabled=true], :disabled, [style*='50%']") && (el.matches("input") || el.querySelector(":scope > svg") || [...el.childNodes].some(n => n.nodeType === 3 && n.textContent!.trim())) && !el.matches("[data-variant], [class*=primary]"))
          .map(el => { const r = el.getBoundingClientRect(), campo = el.matches("input") && !(el as HTMLInputElement).value; return { nome: el.getAttribute("aria-label") ?? el.textContent!, cor: cor(getComputedStyle(el, campo ? "::placeholder" : undefined).color), min: campo || !el.querySelector("svg") ? 4.5 : 3, x: r.x + 3, y: r.y + r.height / 2 }; });
      });
      expect(alvos.length).toBeGreaterThan(1);
      const foto = (await page.screenshot()).toString("base64");
      const ruins = await page.evaluate(async ({ foto, alvos }) => {
        const img = new Image(); img.src = `data:image/png;base64,${foto}`; await img.decode();
        const tela = document.createElement("canvas"); tela.width = img.width; tela.height = img.height;
        const ctx = tela.getContext("2d", { willReadFrequently: true })!; ctx.drawImage(img, 0, 0);
        const luz = (c: number[]) => { const [r, g, b] = c.map(v => v / 255).map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!; };
        return alvos.map(a => {
          const fundo = [...ctx.getImageData(Math.round(a.x), Math.round(a.y), 1, 1).data].slice(0, 3), t = a.cor[3]! / 255;
          const [p, q] = [luz(a.cor.slice(0, 3).map((v, i) => v * t + fundo[i]! * (1 - t))), luz(fundo)].sort((x, y) => y - x);
          return { nome: a.nome, min: a.min, contraste: Number(((p! + 0.05) / (q! + 0.05)).toFixed(2)) };
        });
      }, { foto, alvos });
      expect(ruins.filter(a => a.contraste < a.min), `${tema} sobre ${fundo}`).toEqual([]);
      test.info().annotations.push({ type: "menor contraste", description: `${tema} sobre ${fundo}: ${Math.min(...ruins.map(a => a.contraste))}` });
    }
  });
}

test("sólida para quem não quer vidro", async ({ page }) => {
  for (const [nome, midia, consulta] of [["forced-colors", { forcedColors: "active", contrast: null }, "(forced-colors: active)"], ["mais contraste", { forcedColors: null, contrast: "more" }, "(prefers-contrast: more)"], ["material sólido", { forcedColors: null, contrast: null }, ""]] as const) {
    await page.emulateMedia(midia);
    const palco = await abrir(page, "toolbar", QUADRO);
    if (consulta && !(await page.evaluate(c => matchMedia(c).matches, consulta))) { test.info().annotations.push({ type: "não imitado", description: nome }); continue; }
    if (!consulta) await page.evaluate(() => { document.documentElement.dataset.material = "solid"; });
    expect(await barra(palco).locator("> div").evaluate(el => {
      const s = getComputedStyle(el, "::before"), ctx = document.createElement("canvas").getContext("2d")!;
      ctx.fillStyle = s.backgroundColor; ctx.fillRect(0, 0, 1, 1);
      return `${s.backdropFilter} ${ctx.getImageData(0, 0, 1, 1).data[3]}`;
    }), nome).toBe("none 255");
  }
});

test.describe("no toque", () => {
  test.use({ hasTouch: true });
  test("alvo de 44, sem sobrepor, barra de 52, e o toque duplo não aciona a ação nova", async ({ page, browserName }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    const palco = await abrir(page, "toolbar", QUADRO), b = barra(palco);
    // O Firefox e o WebKit do teste não viram ponteiro grosso só com hasTouch.
    if (!(await page.evaluate(() => matchMedia("(pointer: coarse)").matches))) { test.skip(true, `${browserName} não imita toque`); return; }
    const medir = () => b.locator("[data-face]:not([data-inativa]) :is(button, input):visible").evaluateAll(l => l.map(el => { const r = el.getBoundingClientRect(); return { w: r.width, h: r.height, x: r.x, d: r.right, y: r.y }; }));
    const conferir = (l: Awaited<ReturnType<typeof medir>>) => {
      expect(l.filter(r => r.h < 44 || r.w < 44)).toEqual([]);
      l.forEach((r, i) => { const p = l[i + 1]; if (p && Math.abs(p.y - r.y) < 5) expect(p.x).toBeGreaterThanOrEqual(r.d); });
    };
    conferir(await medir());
    expect((await b.locator("> div").boundingBox())!.height).toBe(52);
    const c = (await botao(b, "Comentar").boundingBox())!;
    await page.touchscreen.tap(c.x + 20, c.y + 20);
    await page.touchscreen.tap(c.x + 26, c.y + 24);
    await expect(b.getByRole("textbox")).toBeFocused();
    conferir(await medir());
  });
});
