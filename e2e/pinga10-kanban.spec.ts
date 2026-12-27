import { expect, test, type Locator, type Page } from "@playwright/test";
import { abrir as abrirPagina, provarCondicoes } from "./apoio/condicoes";

// O da outra marca fica de fora: tem cor e forma próprias, e não segue as da página.
provarCondicoes("kanban", { exemplo: 3 });

const NEGOCIOS = 3, ESTADOS = 5, MIL = 6;
const coluna = (palco: Locator, nome: string) => palco.getByRole("region", { name: new RegExp(`^${nome},`) });
const nomes = (c: Locator) => c.locator("[data-cartao] [data-alca]").evaluateAll(els => els.map(e => e.getAttribute("aria-label")!.replace("Mover ", "")));
const meio = async (l: Locator) => { const r = (await l.boundingBox())!; return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; };
const semCopia = (page: Page) => expect(page.locator("[class*=copia]")).toHaveCount(0);
const alca = (palco: Locator, nome: string) => palco.getByRole("button", { name: `Mover ${nome}`, exact: true });

/** Enquanto espera, o Playwright lê a página inteira, e no Firefox os 1.000 cartões do último exemplo levam segundos: quem não os usa os tira. */
const abrir = async (page: Page, slug: string, exemplo: number) => {
  const palco = await abrirPagina(page, slug, exemplo);
  if (exemplo !== MIL) { await page.locator(".palco-area").nth(MIL).evaluate(e => { e.style.display = "none"; }); await palco.scrollIntoViewIfNeeded(); }
  return palco;
};

/** Em tela cheia, as quatro colunas cabem, e a borda não rola o quadro no meio do arraste. */
const abrirLargo = async (page: Page, exemplo: number) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const palco = await abrir(page, "kanban", exemplo);
  await page.locator(".previa").nth(exemplo).getByRole("button", { name: "Tela cheia" }).click();
  await expect.poll(async () => (await palco.boundingBox())!.width).toBeGreaterThan(1200);
  return palco;
};

test("arrastar: o cartão se inclina, o lugar abre, os vizinhos deslizam e o resumo acompanha; soltar pousa no lugar", async ({ page }) => {
  const palco = await abrirLargo(page, NEGOCIOS), proposta = coluna(palco, "Proposta"), negociacao = coluna(palco, "Negociação");
  const de = await meio(proposta.locator("[data-cartao='5']")), para = await meio(negociacao.locator("[data-cartao='7']"));
  await page.mouse.move(de.x, de.y);
  await page.mouse.down();
  await page.mouse.move(de.x + 30, de.y, { steps: 3 });
  const copia = page.locator("[class*=copia]");
  await expect(copia).toHaveCount(1);
  await expect.poll(() => copia.evaluate(e => Math.abs(Number.parseFloat(getComputedStyle(e).rotate)))).toBeGreaterThan(0.3);
  await page.mouse.move(para.x, para.y - 30, { steps: 15 });
  await expect.poll(() => nomes(negociacao)).toEqual(["Hotel Maré Alta", "Transportes Lima", "Óticas Visão"]);
  await expect(negociacao.locator("[data-vaga]")).toHaveCount(1);
  await expect(negociacao.locator("[data-texto]")).toHaveText(/53\.500/);
  await page.mouse.up();
  await semCopia(page);
  await expect(palco.getByText("Transportes Lima foi para Negociação")).toBeVisible();
  // A faixa não prende: Ctrl+Z desfaz, e o resumo volta.
  await alca(palco, "Hotel Maré Alta").focus();
  await page.keyboard.press("ControlOrMeta+z");
  await expect.poll(() => nomes(proposta)).toEqual(["Colégio Horizonte", "Transportes Lima"]);
  await expect(alca(palco, "Transportes Lima")).toBeFocused();
  await semCopia(page);
});

test("o sistema falha: o cartão volta com aviso, e tentar de novo está à mão", async ({ page }) => {
  const palco = await abrir(page, "kanban", ESTADOS), quadro = palco.getByRole("group", { name: "Estados" });
  await alca(quadro, "Este não consegue salvar").focus();
  for (const tecla of ["Enter", "ArrowRight", "Enter"]) await page.keyboard.press(tecla);
  await expect(coluna(quadro, "Aceito").locator("[aria-busy]")).toHaveCount(1);
  await expect(quadro.getByRole("button", { name: "Tentar de novo" })).toBeVisible();
  expect((await nomes(coluna(quadro, "Novo")))[0]).toBe("Este não consegue salvar");
  await expect(alca(quadro, "Este não consegue salvar")).toBeFocused();
});

test("360 px: uma coluna por vez, com encaixe, e a faixa move sem arrastar", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  // Na rolagem suave da vitrine, a página ainda andaria depois do clique do Playwright.
  await page.addInitScript(() => addEventListener("DOMContentLoaded", () => document.documentElement.style.setProperty("scroll-behavior", "auto", "important")));
  const palco = await abrir(page, "kanban", NEGOCIOS), quadro = palco.getByRole("group", { name: "Negócios" }), trilho = quadro.locator("> div").first();
  const largura = await trilho.evaluate(e => e.clientWidth), col = (await coluna(palco, "Qualificação").boundingBox())!.width;
  expect(col / largura).toBeGreaterThan(0.7);
  await trilho.evaluate(e => { e.scrollLeft = e.querySelector("section")!.clientWidth * 0.8; });
  // Encaixa no começo da segunda coluna.
  await expect.poll(async () => Math.round((await coluna(palco, "Proposta").boundingBox())!.x - (await trilho.boundingBox())!.x)).toBe(16);
  await alca(palco, "Colégio Horizonte").click();
  const faixa = palco.getByRole("group", { name: "Mover Colégio Horizonte para" });
  await expect(faixa).toBeVisible();
  await expect(faixa).toBeInViewport();
  await faixa.getByRole("button", { name: "Negociação" }).click();
  await expect.poll(() => nomes(coluna(palco, "Negociação"))).toEqual(["Hotel Maré Alta", "Óticas Visão", "Colégio Horizonte"]);
  await expect(alca(palco, "Colégio Horizonte")).toBeFocused();
  await semCopia(page);
  await expect(alca(palco, "Colégio Horizonte")).toBeInViewport();
  await expect.poll(async () => Math.round((await coluna(palco, "Negociação").boundingBox())!.x - (await trilho.boundingBox())!.x)).toBe(16);
});

test("no toque, todo controle do quadro tem 44 px", async ({ browser, browserName }) => {
  test.skip(browserName === "firefox", "o Firefox do Playwright não simula toque");
  const contexto = await browser.newContext({ viewport: { width: 360, height: 780 }, hasTouch: true, isMobile: true }), page = await contexto.newPage();
  const palco = await abrir(page, "kanban", ESTADOS);
  await alca(palco, "Ocupa o limite").tap();
  const baixos = await palco.locator("button:visible").evaluateAll(els => els.map(e => ({ nome: e.getAttribute("aria-label") ?? e.textContent, r: e.getBoundingClientRect() })).filter(({ r }) => r.height < 43.5 || r.width < 43.5).map(b => b.nome));
  expect(baixos).toEqual([]);
  // Encostar em outra coluna para rolar não solta; tocar solta.
  await palco.getByRole("group", { name: "Mover Ocupa o limite para" }).getByRole("button", { name: "Cancelar" }).tap();
  await expect(alca(palco, "Ocupa o limite")).toHaveAttribute("aria-pressed", "false");
  await contexto.close();
});
