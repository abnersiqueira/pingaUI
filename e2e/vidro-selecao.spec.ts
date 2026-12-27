import { expect, test, type Locator, type Page } from "@playwright/test";
import { abrir, provarCondicoes } from "./apoio/condicoes";
import { terminar } from "./apoio/tempo";

const slug = "selection-bar";
provarCondicoes(slug, { exemplo: 2 });

const barraDe = (palco: Locator) => palco.getByRole("region", { name: "Ações da seleção" });
const caixa = async (alvo: Locator) => (await alvo.boundingBox())!;
/** O que está desenhado no meio do elemento é ele mesmo. */
const livre = (alvo: Locator) => alvo.evaluate(el => { const r = el.getBoundingClientRect(); return [0.1, 0.5, 0.9].every(f => el.contains(document.elementFromPoint(r.x + r.width * f, r.y + r.height / 2))); });
const parada = async (page: Page) => { await page.waitForTimeout(50); await terminar(page); await page.waitForTimeout(50); };
/** O WebKit não dá foco a botão nem a caixa clicados. */
const teclaNaLinha = async (palco: Locator, nome: RegExp) => { await palco.getByRole("row", { name: nome }).focus(); };

test("tabela: a última linha rola até acima da barra, e o foco nunca para embaixo dela", async ({ page }) => {
  const palco = await abrir(page, slug), barra = barraDe(palco), grade = palco.getByRole("grid");
  await teclaNaLinha(palco, /Ana Souza 1 /);
  await page.keyboard.press("End");
  const ultima = palco.getByRole("row", { name: /340/ });
  await expect(ultima).toBeFocused();
  const linha = await caixa(ultima), topo = (await caixa(barra)).y;
  expect(linha.y + linha.height).toBeLessThanOrEqual(topo);
  expect(await livre(ultima)).toBe(true);
  // Também com a roda, sem foco.
  await grade.evaluate(el => { el.scrollTop = 0; });
  await grade.evaluate(el => { el.scrollTop = el.scrollHeight; });
  await expect.poll(async () => { const r = await caixa(ultima); return r.y + r.height; }).toBeLessThanOrEqual(topo);
  // Descendo linha a linha.
  await grade.evaluate(el => { el.scrollTop = 0; });
  await teclaNaLinha(palco, /Ana Souza 1 /);
  for (let i = 0; i < 12; i++) await page.keyboard.press("ArrowDown");
  const atual = palco.locator("[role=row]:focus"), r = await caixa(atual);
  expect(r.y + r.height).toBeLessThanOrEqual((await caixa(barra)).y + 1);
});

test("a linha marcada pelo teclado sobe se a barra nascer em cima dela", async ({ page }) => {
  const palco = await abrir(page, slug), barra = barraDe(palco);
  await barra.getByRole("button", { name: "Limpar seleção" }).click();
  await expect(barra).toHaveCount(0);
  const linhas = palco.locator("[data-row-id]"), fim = await palco.getByRole("grid").evaluate(el => el.getBoundingClientRect().bottom);
  const alturas = await linhas.evaluateAll(todas => todas.map(l => l.getBoundingClientRect().bottom)), i = alturas.filter(a => a <= fim).length - 1;
  await linhas.nth(i).focus();
  await page.keyboard.press("Space");
  await expect(barra).toBeVisible();
  await expect.poll(async () => { const r = await caixa(palco.locator("[role=row]:focus")); return r.y + r.height; }).toBeLessThanOrEqual((await caixa(barra)).y + 1);
});

test("Esc, na ordem: dica, painel, menu, pergunta e só então a seleção; o foco volta à lista", async ({ page }) => {
  const palco = await abrir(page, slug), barra = barraDe(palco);
  await teclaNaLinha(palco, /Bruno Lima 2 /);
  await page.keyboard.press("F6");
  const arquivar = barra.getByRole("button", { name: /^Arquivar/ });
  await expect(arquivar).toBeFocused();
  await page.keyboard.press("F6");
  await expect(palco.getByRole("row", { name: /Bruno Lima 2 / })).toBeFocused();

  const contagem = barra.getByRole("button", { name: /^3 clientes/ });
  await barra.getByRole("button", { name: "Limpar seleção" }).focus();
  await page.keyboard.press("Tab");
  if (!(await contagem.evaluate(el => el === document.activeElement))) await contagem.focus();
  const painel = page.getByRole("group", { name: "Itens selecionados" });
  await expect(painel).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(painel).toBeHidden();
  await expect(contagem).toBeFocused();

  const mais = barra.getByRole("button", { name: /^(Mais|Ações)$/ });
  await mais.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menu")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu")).toHaveCount(0);
  await expect(mais).toBeFocused();

  await page.keyboard.press("Enter");
  await page.keyboard.press("End");
  await expect(page.getByRole("menuitem", { name: "Excluir" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(barra.getByRole("button", { name: "Cancelar" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(mais).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(barra).toHaveCount(0);
  await expect(palco.getByRole("row", { name: /Bruno Lima 2 / })).toBeFocused();
});

for (const largura of [320, 768]) {
  test(`${largura} px: seis ações cabem, e o resto está no menu`, async ({ page }) => {
    await page.setViewportSize({ width: largura, height: 800 });
    const palco = await abrir(page, slug), barra = barraDe(palco);
    const r = await caixa(barra);
    expect(r.x).toBeGreaterThanOrEqual(0);
    expect(r.x + r.width).toBeLessThanOrEqual(largura);
    expect(r.height).toBeLessThanOrEqual(50);
    expect(await barra.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
    const visiveis = await barra.locator("[data-acao]").count();
    await barra.getByRole("button", { name: /^(Mais|Ações)$/ }).click();
    const itens = page.getByRole("menuitem");
    const doMenu = (await itens.allInnerTexts()).filter(texto => !texto.startsWith("Selecionar"));
    expect(visiveis + doMenu.length).toBe(6);
    // Do menu, a ação também pergunta antes, com o foco em "Cancelar".
    if (visiveis < 3) {
      await itens.filter({ hasText: "Excluir" }).click();
      await expect(barra.getByRole("button", { name: "Cancelar" })).toBeFocused();
      const pergunta = await caixa(barra);
      expect(pergunta.x + pergunta.width).toBeLessThanOrEqual(largura);
    }
  });
}

test("executar: as outras esperam e o foco fica; parte falha, repete só ela; a promessa que falha oferece repetir", async ({ page }) => {
  const palco = await abrir(page, slug, 1), barra = barraDe(palco), enviar = barra.getByRole("button", { name: "Enviar" });
  await enviar.focus();
  await page.keyboard.press("Enter");
  await expect(enviar).toHaveAttribute("aria-busy", "true");
  await expect(enviar).toBeFocused();
  for (const nome of ["Mover", "Excluir", "Limpar seleção"]) await expect(barra.getByRole("button", { name: nome })).toHaveAttribute("aria-disabled", "true");
  await expect(barra).toContainText("2 enviados, 1 falhou");
  // A barra muda de largura entre um estado e outro: o clique espera ela parar.
  await parada(page);
  await expect(barra).toBeFocused();
  await barra.getByRole("button", { name: /^2 enviados/ }).click();
  await expect(page.getByRole("group", { name: "Itens que falharam" }).getByRole("listitem")).toHaveText([/Proposta 14\.pdf/]);
  await page.keyboard.press("Escape");
  await barra.getByRole("button", { name: "Tentar de novo (1)" }).click();
  await expect(barra).toContainText("1 arquivo enviado");
  // “Fechar” nasce onde estava “Tentar de novo”: um clique no mesmo ponto só vale depois de dar tempo de ler.
  await page.waitForTimeout(650);
  await barra.getByRole("button", { name: "Fechar" }).click();
  await expect(barra).toContainText("3 arquivos");
  await page.waitForTimeout(650);

  await barra.getByRole("button", { name: "Mover" }).click();
  await expect(barra).toContainText("A pasta está sem espaço.");
  await expect(barra.getByRole("button", { name: "Tentar de novo" })).toBeVisible();
});

test("arquivar, ver o resultado com a seleção vazia e desfazer", async ({ page }) => {
  const palco = await abrir(page, slug), barra = barraDe(palco);
  const situacao = palco.getByRole("row", { name: /Bruno Lima 2 / });
  // O cliente 4 já está arquivado.
  const arquivar = barra.getByRole("button", { name: "Arquivar 2" });
  await arquivar.focus();
  await page.keyboard.press("Shift");
  await expect(palco.locator("[data-preview=in]")).toHaveCount(2);
  await expect(palco.locator("[data-preview=out]")).toHaveCount(1);
  await page.keyboard.press("Enter");
  await expect(barra).toContainText("2 clientes arquivados");
  await expect(situacao).toContainText("Arquivado");
  await expect(palco.locator("[data-preview]")).toHaveCount(0);
  await barra.getByRole("button", { name: "Desfazer" }).click();
  await expect(situacao).toContainText("Ativo");
  await expect(barra).toHaveCount(0);
});

test("fixa na janela: os avisos sobem acima dela e descem quando ela sai", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 700 });
  const palco = await abrir(page, slug, 3), barra = barraDe(palco);
  // As barras dos outros exemplos, quando rolam até o pé da janela, também levantam os avisos: aqui só interessa esta.
  await palco.evaluate(el => { for (const outro of document.querySelectorAll<HTMLElement>("[data-selection-bar], .palco-area")) if (!outro.contains(el) && !el.contains(outro)) outro.style.display = "none"; });
  await palco.getByRole("checkbox").first().check();
  await expect(barra).toBeInViewport({ ratio: 1 });
  await palco.getByRole("button", { name: "Mostrar um aviso" }).click();
  const aviso = page.locator("[data-toast-id]");
  await expect.poll(async () => { const a = await caixa(aviso); return a.y + a.height; }).toBeLessThan((await caixa(barra)).y);
  await barra.getByRole("button", { name: "Limpar seleção" }).click();
  await expect(barra).toHaveCount(0);
  await expect.poll(async () => { const a = await caixa(aviso); return 700 - a.y - a.height; }).toBeLessThan(20);
  expect(await page.evaluate(() => document.documentElement.getAttribute("style") ?? "")).not.toMatch(/bottom-bar/);
});

/** Texto pede 4,5:1. O fundo é o pixel da foto sem o texto. */
const menorContraste = async (page: Page, alvo: Locator) => {
  const textos = await alvo.evaluate(raiz => {
    const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!, lidos: { texto: string; cor: number[]; x: number; y: number; w: number; h: number }[] = [];
    const anda = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
    for (let no; (no = anda.nextNode());) {
      const el = no.parentElement!, texto = no.textContent!.trim();
      if (!texto || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) || el.closest("[aria-disabled=true]")) continue;
      const alcance = document.createRange(); alcance.selectNodeContents(no);
      const r = alcance.getBoundingClientRect();
      ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = getComputedStyle(el).color; ctx.fillRect(0, 0, 1, 1);
      lidos.push({ texto, cor: [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3), x: r.x, y: r.y, w: r.width, h: r.height });
    }
    return lidos;
  });
  await page.addStyleTag({ content: "[role=region],[role=region] *{color:transparent!important;-webkit-text-fill-color:transparent!important}[role=region] svg{visibility:hidden!important}" });
  const foto = (await page.screenshot()).toString("base64");
  return page.evaluate(async ({ foto, textos }) => {
    const img = new Image(); img.src = `data:image/png;base64,${foto}`; await img.decode();
    const tela = document.createElement("canvas"); tela.width = img.width; tela.height = img.height;
    const ctx = tela.getContext("2d", { willReadFrequently: true })!; ctx.drawImage(img, 0, 0);
    const luz = (c: number[]) => { const [r, g, b] = c.map(v => v / 255).map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!; };
    return textos.map(t => {
      let menor = 99;
      for (let i = 0; i <= 8; i++) for (const f of [0.2, 0.5, 0.8]) {
        const fundo = [...ctx.getImageData(Math.round(t.x + (t.w - 1) * i / 8), Math.round(t.y + t.h * f), 1, 1).data].slice(0, 3), [a, b] = [luz(t.cor), luz(fundo)].sort((x, y) => y - x);
        menor = Math.min(menor, (a! + 0.05) / (b! + 0.05));
      }
      return { texto: t.texto, contraste: Number(menor.toFixed(2)) };
    });
  }, { foto, textos });
};
const parede = (cor: string) => { const fora = "*:not([role=region], [role=region] *)"; return `*,*::before,*::after{transition:none!important}${fora},${fora}::before,${fora}::after{background:${cor}!important;color:${cor}!important;border-color:${cor}!important;box-shadow:none!important;outline-color:${cor}!important}`; };

for (const exemplo of [0, 2]) for (const [tema, cor] of [["dark", "#fff"], ["light", "#000"]] as const) {
  test(`exemplo ${exemplo + 1}, ${tema}: 4,5:1 em todo texto da barra, no pior fundo`, async ({ page }) => {
    test.slow();
    for (const i of exemplo ? [0, 1, 3, 4, 5] : [0]) {
      const palco = await abrir(page, slug, exemplo), barra = palco.getByRole("region").nth(i);
      await page.evaluate(t => { document.documentElement.dataset.theme = t; }, tema);
      await expect(barra).toBeVisible();
      await barra.scrollIntoViewIfNeeded();
      expect(await barra.evaluate(el => getComputedStyle(el, "::before").backdropFilter)).toContain("blur");
      await page.addStyleTag({ content: parede(cor) });
      await page.waitForTimeout(600);
      const medidas = await menorContraste(page, barra);
      expect(medidas.length).toBeGreaterThan(1);
      expect(medidas.filter(m => m.contraste < 4.5), `${tema} ${i}`).toEqual([]);
    }
  });
}

test("sólida quando pedido: tema, mais contraste e cores forçadas", async ({ page }) => {
  for (const [nome, midia, consulta] of [["cores forçadas", { forcedColors: "active", contrast: null }, "(forced-colors: active)"], ["mais contraste", { forcedColors: null, contrast: "more" }, "(prefers-contrast: more)"], ["material sólido", { forcedColors: null, contrast: null }, ""]] as const) {
    await page.emulateMedia(midia);
    const palco = await abrir(page, slug);
    if (consulta && !(await page.evaluate(c => matchMedia(c).matches, consulta))) { test.info().annotations.push({ type: "não imitado", description: nome }); continue; }
    if (!consulta) await page.evaluate(() => { document.documentElement.dataset.material = "solid"; });
    expect(await barraDe(palco).evaluate(el => {
      const s = getComputedStyle(el, "::before"), ctx = document.createElement("canvas").getContext("2d")!;
      ctx.fillStyle = s.backgroundColor; ctx.fillRect(0, 0, 1, 1);
      return `${s.backdropFilter} ${ctx.getImageData(0, 0, 1, 1).data[3]}`;
    }), nome).toBe("none 255");
  }
});

test.describe("no toque", () => {
  test.use({ hasTouch: true, viewport: { width: 360, height: 740 } });
  test("56 px de altura, alvos de 44 px, e o toque na contagem abre a lista", async ({ page, browserName }) => {
    const palco = await abrir(page, slug), barra = barraDe(palco);
    if (!(await page.evaluate(() => matchMedia("(pointer: coarse)").matches))) { test.skip(true, `${browserName} não imita toque`); return; }
    expect((await caixa(barra)).height).toBe(56);
    for (const b of await barra.getByRole("button").all()) { const r = await caixa(b); expect(Math.min(r.width, r.height)).toBeGreaterThanOrEqual(43.9); }
    await barra.getByRole("button", { name: /^3 clientes/ }).tap();
    await expect(page.getByRole("group", { name: "Itens selecionados" })).toBeVisible();
  });
});
