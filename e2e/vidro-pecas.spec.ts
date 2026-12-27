import { expect, test, type Page } from "@playwright/test";
import { themeAttributes } from "../src/tema/opcoes";
import { abrir } from "./apoio/condicoes";

const tema = (page: Page, t: string, destaque = "blue") => page.evaluate(([t, d]) => { Object.assign(document.documentElement.dataset, { theme: t, accent: d }); }, [t, destaque]);
/** Contraste entre duas cores calculadas, pintadas uma sobre a outra. */
const contraste = (page: Page, frente: string, fundo: string) => page.evaluate(([a, b]) => {
  const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
  const luz = (...cores: string[]) => { for (const c of cores) { ctx.fillStyle = c; ctx.fillRect(0, 0, 1, 1); } const [r, g, z] = [...ctx.getImageData(0, 0, 1, 1).data].map(v => v / 255).map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r! + 0.7152 * g! + 0.0722 * z!; };
  const [x, y] = [luz(b!, a!), luz(b!)].sort((m, n) => n - m) as [number, number];
  return (x + 0.05) / (y + 0.05);
}, [frente, fundo]);
const cor = (page: Page, nome: string) => page.evaluate(n => { const i = document.body.appendChild(document.createElement("i")); i.style.color = `var(${n})`; const c = getComputedStyle(i).color; i.remove(); return c; }, nome);

test("no claro, o contorno do botão do Slider e do Switch tem 3:1 sobre a superfície", async ({ page }) => {
  let palco = await abrir(page, "slider");
  await tema(page, "light");
  const superficie = await cor(page, "--g-surface"), lerContorno = () => palco.getByRole("slider").evaluate(n => /^(\w+\([^)]+\)) 0px 0px 0px 1px/.exec(getComputedStyle(n).boxShadow)?.[1]);
  // A sombra chega por transição.
  await expect.poll(lerContorno).toBeTruthy();
  const contorno = await lerContorno();
  expect(await contraste(page, contorno!, superficie)).toBeGreaterThanOrEqual(3);
  palco = await abrir(page, "switch");
  await tema(page, "light");
  expect(await contraste(page, await palco.getByRole("switch").nth(1).locator("> span").first().evaluate(n => getComputedStyle(n).borderTopColor), superficie)).toBeGreaterThanOrEqual(3);
});

test("alto contraste: chave, faixa, progresso e uso continuam desenhados", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "só o Chromium emula o alto contraste com as cores do sistema");
  await page.emulateMedia({ forcedColors: "active", colorScheme: "dark" });
  const fundo = "rgb(0, 0, 0)";
  for (const [slug, peca] of [["switch", "[role=switch][data-state=unchecked] > span > span"], ["switch", "[role=switch][data-state=checked] > span"], ["slider", "[role=slider]"], ["progress", "[role=progressbar] > div:last-child > span"], ["badge", "[data-tone=success] [class*=dot]"]] as const) {
    const palco = await abrir(page, slug);
    const cores = await palco.locator(peca).first().evaluate(n => [getComputedStyle(n).backgroundColor, getComputedStyle(n, "::before").backgroundColor]);
    expect(Math.max(...await Promise.all(cores.map(c => contraste(page, c, fundo)))), `${slug} ${cores}`).toBeGreaterThanOrEqual(3);
  }
});

test("com destaque vermelho, o perigo troca o preenchimento por contorno; nos outros, continua cheio", async ({ page }) => {
  await abrir(page, "button");
  const ler = () => page.evaluate(() => {
    const classe = [...document.styleSheets].flatMap(f => [...f.cssRules]).map(r => (r as CSSStyleRule).selectorText).find(s => /^\._danger-solid_\w+$/.test(s ?? ""))!.slice(1);
    const b = document.querySelector("main")!.appendChild(Object.assign(document.createElement("button"), { className: classe, textContent: "Excluir" }));
    b.style.borderWidth = "1px"; b.style.borderStyle = "solid";
    const s = getComputedStyle(b), lido = { fundo: s.backgroundColor, texto: s.color, borda: s.borderTopColor };
    b.remove(); return lido;
  });
  for (const t of ["dark", "light"]) {
    await tema(page, t); const superficie = await cor(page, "--g-surface"), cheio = await ler();
    for (const d of ["neutral", "violet", "green", "amber", "orange", "rose"]) { await tema(page, t, d); expect(await ler(), d).toEqual(cheio); }
    expect(await contraste(page, cheio.fundo, superficie)).toBeGreaterThanOrEqual(3);
    await tema(page, t, "coral");
    const coral = await ler();
    expect(await contraste(page, coral.fundo, superficie)).toBeLessThan(1.02);
    expect(await contraste(page, coral.borda, coral.fundo)).toBeGreaterThanOrEqual(3);
    expect(await contraste(page, coral.texto, coral.fundo)).toBeGreaterThanOrEqual(4.5);
  }
});

test("UsageMeter: nenhuma legenda cortada em tela estreita", async ({ page }) => {
  for (const largura of [390, 320]) for (const exemplo of [0, 1]) {
    await page.setViewportSize({ width: largura, height: 800 });
    const palco = await abrir(page, "usage-meter", exemplo);
    await palco.getByRole("button").first().waitFor();
    expect(await palco.evaluate(n => [...n.querySelectorAll<HTMLElement>("[class*=_rotulo_]")].filter(t => t.scrollWidth > t.clientWidth + 1).map(t => t.textContent)), `${largura} px`).toEqual([]);
  }
});

test("UsageMeter: o fim do uso se acha com 3:1 sobre o trilho, em qualquer destaque", async ({ page }) => {
  const palco = await abrir(page, "usage-meter"), fim = palco.locator("[class*=_end_]").first(), trilho = palco.locator("[class*=_track_]").first();
  for (const t of ["dark", "light"]) for (const d of ["blue", "neutral", "amber", "coral"]) {
    await tema(page, t, d);
    const fundo = await trilho.evaluate(n => getComputedStyle(n).backgroundColor);
    expect(await contraste(page, await fim.evaluate(n => getComputedStyle(n).backgroundColor), fundo), `${t} ${d}`).toBeGreaterThanOrEqual(3);
  }
  // Encosta na ponta do último trecho.
  await expect.poll(() => palco.evaluate(n => { const [f, s] = [n.querySelector("[class*=_end_]")!, [...n.querySelector("[class*=_track_]")!.querySelectorAll("[class*=_segment_]")].at(-1)!].map(e => e.getBoundingClientRect()); return Math.abs(f!.left - s!.right); })).toBeLessThan(1);
});

test("o distintivo se lê na linha escolhida, mesmo com marca bem clara", async ({ page }) => {
  await abrir(page, "badge");
  for (const theme of ["dark", "light"] as const) for (const accent of ["#ffe9a8", "#ffffff", "#ffe600", "#22d3ee", "#ff5a00", "#7a48f0"] as const) {
    const { style, ...dados } = themeAttributes({ theme, accent });
    const lidos = await page.evaluate(([dados, vars]) => {
      const html = document.documentElement;
      for (const [n, v] of Object.entries(dados)) html.setAttribute(n, v);
      for (const [n, v] of Object.entries(vars)) html.style.setProperty(n, v);
      const linha = document.querySelector("main")!.appendChild(document.createElement("div"));
      linha.style.background = "var(--g-selected)";
      const cores = ["danger", "warning", "success", "info"].map(tom => {
        const b = linha.appendChild(document.querySelector(".palco-area [class*=_badge_]")!.cloneNode(true) as HTMLElement);
        b.dataset.tone = tom; b.style.transition = "none";
        return [getComputedStyle(b).color, getComputedStyle(b).backgroundColor];
      });
      const fundo = getComputedStyle(linha).backgroundColor; linha.remove();
      const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
      const luz = (...pilha: string[]) => { for (const c of pilha) { ctx.fillStyle = c; ctx.fillRect(0, 0, 1, 1); } const [r, g, z] = [...ctx.getImageData(0, 0, 1, 1).data].map(v => v / 255).map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r! + 0.7152 * g! + 0.0722 * z!; };
      return cores.map(([texto, papel]) => { const [x, y] = [luz(fundo, papel!), luz(fundo, papel!, texto!)].sort((m, n) => n - m) as [number, number]; return (x + 0.05) / (y + 0.05); });
    }, [dados, style as Record<string, string>] as const);
    expect(Math.min(...lidos), `${theme} ${accent} ${lidos.map(n => n.toFixed(2))}`).toBeGreaterThanOrEqual(4.5);
  }
});
