import { expect, test, type Locator, type Page } from "@playwright/test";
import { terminar } from "./apoio/tempo";

/** Peças que flutuam: como abrir, onde está o vidro e se há véu. */
interface Peca { slug: string; vidro: string; veu?: boolean; gatilho?: string; peso: number }
const PECAS: Peca[] = [
  { slug: "dialog", gatilho: "Abrir janela", vidro: "[role=dialog]", veu: true, peso: 32 },
  { slug: "drawer", gatilho: "Abrir gaveta", vidro: "[role=dialog]", veu: true, peso: 32 },
  { slug: "bottom-sheet", gatilho: "Abrir painel", vidro: "[role=dialog]", veu: true, peso: 32 },
  { slug: "card", gatilho: "Plano Equipe", vidro: "[role=dialog]", veu: true, peso: 32 },
  { slug: "command-palette", gatilho: "Buscar comando", vidro: "[role=dialog]", veu: true, peso: 32 },
  { slug: "cookie-consent", vidro: "[data-position] > div", peso: 32 },
  { slug: "toast", gatilho: "Arquivar conversa", vidro: "li[data-toast-id]", peso: 20 },
  { slug: "toast-stack", gatilho: "Arquivar", vidro: "[data-front] > div", peso: 20 },
];
const JANELAS = PECAS.filter(p => p.veu);

const gatilho = (page: Page, p: Peca) => page.getByRole("main").getByRole("button", { name: p.gatilho!, exact: true }).first();
async function abrir(page: Page, p: Peca): Promise<Locator> {
  await page.goto(`/componentes/${p.slug}`);
  if (p.gatilho) await gatilho(page, p).click();
  const vidro = page.locator(p.vidro).first();
  await expect(vidro).toBeVisible();
  await parar(page, vidro);
  return vidro;
}
/** Espera a peça parar: o que anda por quadro fica fora de getAnimations. */
async function parar(page: Page, vidro: Locator) {
  await terminar(page);
  await vidro.evaluate(el => new Promise<void>(fim => {
    let antes = "", iguais = 0;
    const ver = () => {
      const r = el.getBoundingClientRect(), agora = [r.x, r.y, r.width, r.height, getComputedStyle(el).opacity].join();
      iguais = agora === antes ? iguais + 1 : 0; antes = agora;
      if (iguais > 8) fim(); else requestAnimationFrame(ver);
    };
    ver();
  }));
}
const filtro = (vidro: Locator) => vidro.evaluate(el => { const s = getComputedStyle(el); return s.backdropFilter || s.getPropertyValue("-webkit-backdrop-filter") || "none"; });

for (const p of PECAS) {
  for (const tema of ["dark", "light"] as const) test(`${p.slug}, tema ${tema}: texto com 4,5:1 sobre o pior fundo, com véu e sem véu`, async ({ page }) => {
    const vidro = await abrir(page, p);
    await page.evaluate(t => { document.documentElement.dataset.theme = t; }, tema);
    await terminar(page);
    // Cor de cada texto que está direto no vidro, já em RGB.
    const textos = await vidro.evaluate(raiz => {
      const lona = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true })!;
      const rgb = (cor: string) => { lona.clearRect(0, 0, 1, 1); lona.fillStyle = cor; lona.fillRect(0, 0, 1, 1); return [...lona.getImageData(0, 0, 1, 1).data]; };
      return [...raiz.querySelectorAll<HTMLElement>("*")].filter(el => [...el.childNodes].some(n => n.nodeType === 3 && n.textContent!.trim()) && el.checkVisibility() && el.offsetWidth > 2).flatMap(el => {
        for (let pai: HTMLElement | null = el; pai && pai !== raiz; pai = pai.parentElement) if (rgb(getComputedStyle(pai).backgroundColor)[3]! > 0 || getComputedStyle(pai).opacity !== "1") return [];
        return [{ texto: el.textContent!.trim().slice(0, 30), cor: rgb(getComputedStyle(el).color).slice(0, 3) }];
      });
    });
    expect(textos.length).toBeGreaterThan(0);
    await vidro.evaluate((el, janela) => {
      const fundo = document.createElement("div");
      fundo.id = "pior-fundo";
      // Contida no exemplo, a peça fica dentro da caixa dele; as outras, acima da página.
      const contida = janela.includes("data-position");
      fundo.style.cssText = contida ? "position:absolute;inset:0" : "position:fixed;inset:0;z-index:49";
      if (contida) el.parentElement!.before(fundo); else document.body.append(fundo);
      document.head.append(Object.assign(document.createElement("style"), { textContent: `:is(${janela}) > * { visibility: hidden !important }` }));
    }, p.vidro);
    for (const veu of p.veu ? [true, false] : [false]) {
      if (p.veu && !veu) await page.addStyleTag({ content: '[class*="_veu_"] { visibility: hidden !important }' });
      for (const fundo of ["#fff", "#000", "#ffe600", "#ff0040", "#0030ff", "#00d060"]) {
        await page.evaluate(cor => { document.getElementById("pior-fundo")!.style.background = cor; }, fundo);
        const foto = (await vidro.screenshot({ animations: "allow" })).toString("base64");
        const pontos = await page.evaluate(async foto => {
          const imagem = await createImageBitmap(await (await fetch(`data:image/png;base64,${foto}`)).blob());
          const lona = Object.assign(document.createElement("canvas"), { width: imagem.width, height: imagem.height }).getContext("2d")!;
          lona.drawImage(imagem, 0, 0);
          return [.3, .5, .7].map(y => [...lona.getImageData(imagem.width / 2, Math.floor(imagem.height * y), 1, 1).data].slice(0, 3));
        }, foto);
        const luz = (c: number[]) => { const [r, g, b] = c.map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r! + .7152 * g! + .0722 * b!; };
        for (const { texto, cor } of textos) for (const ponto of pontos) {
          const [a, b] = [luz(cor), luz(ponto)].sort((x, y) => y - x);
          expect((a! + .05) / (b! + .05), `“${texto}” ${cor} em ${ponto}, fundo ${fundo}, ${veu ? "com" : "sem"} véu`).toBeGreaterThanOrEqual(4.5);
        }
      }
    }
  });

  for (const [nome, preparar, consulta] of [
    ["forced-colors", (page: Page) => page.emulateMedia({ forcedColors: "active" }), "(forced-colors: active)"],
    ["prefers-contrast: more", (page: Page) => page.emulateMedia({ contrast: "more" }), "(prefers-contrast: more)"],
    ['data-material="solid"', (page: Page) => page.addInitScript(() => document.addEventListener("DOMContentLoaded", () => { document.documentElement.dataset.material = "solid"; })), ""],
  ] as const) if (["dialog", "toast"].includes(p.slug)) test(`${p.slug}: com ${nome}, sai sólido e com borda`, async ({ page }) => {
    await preparar(page);
    const vidro = await abrir(page, p);
    test.skip(Boolean(consulta) && !await page.evaluate(q => matchMedia(q).matches, consulta), "o motor não emula esta condição");
    expect(await filtro(vidro)).toBe("none");
    const [borda, estilo, alfa] = await vidro.evaluate(el => {
      const s = getComputedStyle(el), lona = document.createElement("canvas").getContext("2d")!;
      lona.fillStyle = s.backgroundColor; lona.fillRect(0, 0, 1, 1);
      return [["Top", "Right", "Bottom", "Left"].some(l => parseFloat(s.getPropertyValue(`border-${l.toLowerCase()}-width`)) >= 1), s.borderLeftStyle, lona.getImageData(0, 0, 1, 1).data[3]];
    });
    expect([borda, estilo, alfa]).toEqual([true, "solid", 255]);
  });
}

for (const p of JANELAS) {
  test(`${p.slug}: abre pelo teclado, Esc fecha e o foco volta ao gatilho`, async ({ page }) => {
    await page.goto(`/componentes/${p.slug}`);
    await gatilho(page, p).focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect.poll(() => page.evaluate(() => Boolean(document.activeElement?.closest("[role=dialog]")))).toBe(true);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog", { includeHidden: true })).toHaveCount(0);
    await expect(gatilho(page, p)).toBeFocused();
  });
}

test("Dialog: o botão de fechar não vira remendo no vidro, e fica legível quando o conteúdo passa por baixo", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 420 });
  const janela = await abrir(page, PECAS[0]!), fechar = janela.getByRole("button", { name: "Fechar", exact: true });
  await expect(fechar).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await janela.getByRole("heading").evaluate(el => { el.textContent = "Encerrar conversa ".repeat(60); });
  await janela.evaluate(el => { el.scrollTop = 200; });
  await expect.poll(() => fechar.evaluate(el => {
    const lona = document.createElement("canvas").getContext("2d")!;
    lona.fillStyle = getComputedStyle(el).backgroundColor; lona.fillRect(0, 0, 1, 1);
    return lona.getImageData(0, 0, 1, 1).data[3];
  })).toBe(255);
});

test("um aviso anterior à janela fica acima dela", async ({ page }) => {
  await page.setViewportSize({ width: 420, height: 300 });
  await page.goto("/componentes/toast");
  await page.getByRole("button", { name: "Erro", exact: true }).click();
  const ir = (nome: string) => page.getByRole("navigation", { name: "Principal", includeHidden: true }).getByRole("link", { name: nome, includeHidden: true }).evaluate(el => { (el as HTMLElement).click(); });
  await ir("Camadas");
  await ir("Dialog");
  await page.getByRole("button", { name: "Abrir janela" }).click();
  const aviso = page.locator("li[data-toast-id]"), janela = page.getByRole("dialog");
  await parar(page, janela);
  await parar(page, aviso);
  const a = (await aviso.boundingBox())!, j = (await janela.boundingBox())!;
  expect(j.y + j.height, "os dois se cruzam nesta tela").toBeGreaterThan(a.y);
  expect(await page.evaluate(([x, y]) => Boolean(document.elementFromPoint(x!, y!)?.closest("li[data-toast-id]")), [a.x + a.width / 2, a.y + 4])).toBe(true);
});

test("CommandPalette em janela: nada anima, Esc limpa a busca e depois fecha, e escolher fecha", async ({ page }) => {
  await page.goto("/componentes/command-palette");
  const botao = page.getByRole("button", { name: "Buscar comando", exact: true });
  // O outro exemplo da página também ouve ⌘K e puxa o foco; por isso o foco de volta é conferido pelo botão.
  await botao.focus();
  await page.keyboard.press("Enter");
  const janela = page.getByRole("dialog"), busca = janela.getByRole("combobox");
  await expect(busca).toBeFocused();
  expect(await janela.evaluate(el => [el, document.querySelector('[class*="_veu_"]')!].flatMap(e => e.getAnimations()).length)).toBe(0);
  await expect(janela).toHaveCSS("opacity", "1");
  await page.keyboard.type("ajustes");
  await expect(janela.getByRole("option")).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(busca).toHaveValue("");
  await expect(janela).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(janela).toHaveCount(0);
  await expect(botao).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(busca).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(janela).toHaveCount(0);
  await expect(botao).toBeFocused();
  await expect(page.locator("li[data-toast-id]")).toHaveCount(1);
  await page.keyboard.press("ControlOrMeta+k");
  await expect(janela).toBeVisible();
});
