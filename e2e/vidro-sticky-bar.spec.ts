import { expect, test, type Locator, type Page } from "@playwright/test";
import { abrir, provarCondicoes } from "./apoio/condicoes";
import { terminar } from "./apoio/tempo";

const slug = "sticky-bar";
provarCondicoes(slug, { exemplo: 2 });

/** O material está na camada de trás da barra. */
const material = (barra: Locator) => barra.evaluate(el => {
  const s = getComputedStyle(el, "::before"), ctx = document.createElement("canvas").getContext("2d")!;
  ctx.fillStyle = s.backgroundColor; ctx.fillRect(0, 0, 1, 1);
  return { opacidade: Number(s.opacity), filtro: s.backdropFilter || s.getPropertyValue("-webkit-backdrop-filter") || "none", alfa: ctx.getImageData(0, 0, 1, 1).data[3]! };
});
const temVidro = async (barra: Locator, sim: boolean) => {
  await expect(barra).toHaveJSProperty("isConnected", true);
  await expect.poll(() => barra.evaluate(el => el.hasAttribute("data-livre")), { timeout: 20_000 }).toBe(!sim);
  await expect.poll(async () => (await material(barra)).opacidade, { timeout: 20_000 }).toBe(sim ? 1 : 0);
};
const barraDe = (palco: Locator) => palco.locator("[data-side][data-size]").first();
const caixaDe = (palco: Locator) => palco.locator("[data-g-sticky]").first();
const rolar = (caixa: Locator, top: number) => caixa.evaluate((el, top) => el.scrollTo({ top, behavior: "instant" }), top);
const cantos = (el: Locator) => el.evaluate(e => { const r = e.getBoundingClientRect(); return [r.top, r.height].map(Math.round).join(); });
/** O foco parou debaixo de uma barra? Olha uma faixa do topo e uma do pé de quem está em foco. */
const coberto = (page: Page) => page.evaluate(async () => {
  // A vitrine rola suave: vale onde o foco para, com cinco quadros no mesmo lugar.
  const el = document.activeElement!;
  for (let y = NaN, iguais = 0; iguais < 5;) { await new Promise(requestAnimationFrame); const novo = el.getBoundingClientRect().top; iguais = novo === y ? iguais + 1 : 0; y = novo; }
  const r = el.getBoundingClientRect();
  if (el === document.body || el.closest("[data-side][data-size]")) return "";
  return [r.top + 1, r.bottom - 1].some(y => [r.left + 2, r.left + r.width / 2].some(x => { const barra = document.elementFromPoint(x, y)?.closest("[data-side][data-size]"); return barra && !el.contains(barra); })) ? el.outerHTML.slice(0, 90) : "";
});

test("na página: sem material no alto, vidro ao rolar, e a altura não muda", async ({ page }) => {
  await abrir(page, slug);
  const topo = page.locator(".topo"), pagina = page.locator("html");
  await rolar(pagina, 0);
  await temVidro(topo, false);
  const antes = await cantos(topo);
  await rolar(pagina, 400);
  await temVidro(topo, true);
  expect((await material(topo)).filtro).toContain("blur(20px)");
  expect(await cantos(topo)).toBe(antes);
  await rolar(pagina, 0);
  await temVidro(topo, false);
});

test("em caixa: descobre quem rola, entrega o título e não muda de altura", async ({ page }) => {
  const palco = await abrir(page, slug), caixa = caixaDe(palco), barra = barraDe(palco), titulo = barra.locator("[aria-hidden]").filter({ hasText: "Pedidos" });
  await temVidro(barra, false);
  await expect(palco.getByRole("heading", { name: "Pedidos" })).toHaveCount(1);
  const medir = async () => `${await cantos(barra)} ${await titulo.evaluate(e => (e as HTMLElement).offsetTop)}`;
  const antes = await medir();
  expect(await titulo.evaluate(e => getComputedStyle(e).opacity)).toBe("0");
  await rolar(caixa, 200);
  await temVidro(barra, true);
  await expect.poll(() => titulo.evaluate(e => getComputedStyle(e).opacity)).toBe("1");
  expect(await medir()).toBe(antes);
  await expect(palco.getByRole("heading", { name: "Pedidos" })).toHaveCount(1);
  await rolar(caixa, 0);
  await temVidro(barra, false);
  await expect.poll(() => titulo.evaluate(e => getComputedStyle(e).opacity)).toBe("0");
});

test("âncora para abaixo da barra", async ({ page }) => {
  await abrir(page, slug, 3);
  await page.locator('.indice a[href="#propriedades"]').click();
  const titulo = page.locator("#propriedades h2");
  await expect(titulo).toBeInViewport();
  await expect.poll(() => titulo.evaluate(el => Math.round(el.getBoundingClientRect().top))).toBeGreaterThanOrEqual(56);
});

test("o foco por Tab nunca para embaixo da barra, na ida e na volta", async ({ page, browserName }) => {
  test.setTimeout(90_000);
  // No Safari, Tab só passa por botões e links com Option.
  const tab = browserName === "webkit" ? "Alt+Tab" : "Tab", volta = browserName === "webkit" ? "Alt+Shift+Tab" : "Shift+Tab";
  await page.setViewportSize({ width: 1280, height: 520 });
  // Caixa com barra em cima, e depois com barra embaixo.
  for (const exemplo of [0, 1]) {
    const palco = await abrir(page, slug, exemplo), dentro = palco.locator("button:visible, input:visible, textarea:visible");
    await dentro.first().focus();
    let vistos = 0;
    for (const tecla of [tab, volta]) for (let i = 0; i < 22; i++) {
      await page.keyboard.press(tecla);
      expect(await coberto(page), `${exemplo} ${tecla} ${i}`).toBe("");
      if (await palco.evaluate(el => el.contains(document.activeElement))) vistos++;
    }
    expect(vistos).toBeGreaterThan(12);
  }
});

for (const tema of ["dark", "light"] as const) test(`tema ${tema}: todo texto da barra com 4,5:1 no pior fundo, em cada situação`, async ({ page }) => {
  const palco = await abrir(page, slug, 2);
  await page.evaluate(t => { document.documentElement.dataset.theme = t; }, tema);
  await terminar(page);
  for (const i of [1, 2, 3, 4, 5]) {
    const caixa = palco.locator("[data-g-sticky]").nth(i), barra = barraDe(caixa);
    await temVidro(barra, true);
    const cores = await barra.evaluate(el => {
      const ctx = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true })!;
      return [...el.querySelectorAll<HTMLElement>("*")].filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent!.trim())).map(e => { ctx.fillStyle = getComputedStyle(e).color; ctx.fillRect(0, 0, 1, 1); return [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3); });
    });
    expect(cores.length).toBe(i === 1 ? 1 : 2);
    await caixa.evaluate(el => { const p = el.querySelector("p")!; p.style.color = "transparent"; el.style.border = "0"; });
    await page.addStyleTag({ content: "[data-side][data-size] > * { visibility: hidden !important }" });
    for (const fundo of ["#fff", "#000", "#ffe600", "#ff0040", "#0030ff", "#00d060"]) {
      await caixa.evaluate((el, cor) => { el.style.background = cor; }, fundo);
      const foto = (await page.screenshot({ clip: (await barra.boundingBox())! })).toString("base64");
      const pontos = await page.evaluate(async foto => {
        const imagem = await createImageBitmap(await (await fetch(`data:image/png;base64,${foto}`)).blob()), ctx = Object.assign(document.createElement("canvas"), { width: imagem.width, height: imagem.height }).getContext("2d")!;
        ctx.drawImage(imagem, 0, 0);
        return [.25, .5, .75].map(y => [...ctx.getImageData(imagem.width / 2, Math.floor(imagem.height * y), 1, 1).data].slice(0, 3));
      }, foto);
      const luz = (c: number[]) => { const [r, g, b] = c.map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r! + .7152 * g! + .0722 * b!; };
      for (const cor of cores) for (const ponto of pontos) {
        const [a, b] = [luz(cor), luz(ponto)].sort((x, y) => y - x);
        expect((a! + .05) / (b! + .05), `barra ${i}, ${cor} em ${ponto}, fundo ${fundo}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  }
});

for (const [nome, midia, consulta] of [["forced-colors", { forcedColors: "active" }, "(forced-colors: active)"], ["prefers-contrast", { contrast: "more" }, "(prefers-contrast: more)"], ['data-material="solid"', {}, ""]] as const) test(`com ${nome}: sólida com conteúdo por baixo, e nada em repouso`, async ({ page }) => {
  await page.emulateMedia(midia);
  const palco = await abrir(page, slug);
  test.skip(Boolean(consulta) && !await page.evaluate(q => matchMedia(q).matches, consulta), "o motor não emula esta condição");
  if (!consulta) await page.evaluate(() => { document.documentElement.dataset.material = "solid"; });
  const barra = barraDe(palco);
  await temVidro(barra, false);
  await rolar(caixaDe(palco), 200);
  await temVidro(barra, true);
  expect(await material(barra)).toEqual({ opacidade: 1, filtro: "none", alfa: 255 });
});

test("salvar: avisa que falta, mostra o andamento e termina", async ({ page }) => {
  const palco = await abrir(page, slug, 1), situacao = palco.getByRole("status").first(), salvar = palco.getByRole("button", { name: "Salvar" });
  const altura = await cantos(barraDe(palco));
  await palco.getByLabel("Site").fill("loja.example");
  await expect(situacao).toHaveText("Alterações não salvas");
  await salvar.click();
  await expect(situacao).toHaveText("Salvando…");
  await expect(situacao).toHaveText("Tudo salvo");
  expect((await cantos(barraDe(palco))).split(",")[1]).toBe(altura.split(",")[1]);
});

for (const tema of ["dark", "light"] as const) test(`tabelas, tema ${tema}: cabeçalho de vidro com 4,5:1 no pior fundo`, async ({ page }) => {
  for (const [nome, cabecalho, papel] of [["data-table", "[role=row]", "grid"], ["comparison-table", "[role=rowgroup]", "region"]] as const) {
    const palco = await abrir(page, nome), caixa = palco.locator(`[role=${papel}]`).first(), cabeca = caixa.locator(cabecalho).first();
    await page.evaluate(t => { document.documentElement.dataset.theme = t; }, tema);
    await rolar(caixa, 200);
    await temVidro(cabeca, true);
    // O fundo é preto ou branco puro, e o vidro é a cor da peça sobre ele: a conta é a do pior caso, sem desfoque.
    expect(await cabeca.evaluate(el => {
      const ctx = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true })!;
      const pintar = (...cores: string[]) => { for (const c of cores) { ctx.fillStyle = c; ctx.fillRect(0, 0, 1, 1); } return [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3); };
      const luz = (c: number[]) => { const [r, g, b] = c.map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r! + .7152 * g! + .0722 * b!; };
      const vidro = getComputedStyle(el, "::before").backgroundColor;
      return [...el.querySelectorAll<HTMLElement>("*")].filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent!.trim())).flatMap(e => ["#fff", "#000"].map(fundo => {
        const [a, b] = [luz(pintar(fundo, vidro)), luz(pintar(getComputedStyle(e).color))].sort((x, y) => y - x);
        return `${e.textContent} ${fundo} ${((a! + .05) / (b! + .05)).toFixed(2)}`;
      })).filter(t => Number(t.split(" ").at(-1)) < 4.5);
    }), nome).toEqual([]);
  }
});
