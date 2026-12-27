import { expect, test, type Locator, type Page } from "@playwright/test";
import { build } from "esbuild";

let codigo: Promise<string> | undefined;
async function abrir(page: Page, campo: string, onde: "pagina" | "janela" | "todos", largura = 1280, tema = "dark") {
  codigo ??= build({ entryPoints: ["e2e/apoio/banca-campos.tsx"], bundle: true, write: false, format: "iife", jsx: "automatic", define: { "process.env.NODE_ENV": '"production"' }, logLevel: "error" }).then(r => r.outputFiles[0]!.text);
  const js = await codigo;
  await page.setViewportSize({ width: largura, height: 640 });
  await page.route("**/banca-campos*", r => r.fulfill(r.request().url().endsWith(".js") ? { contentType: "text/javascript; charset=utf-8", body: js }
    : r.request().url().endsWith(".css") ? { path: "dist/estilos.css" }
    : { contentType: "text/html; charset=utf-8", body: `<!doctype html><html lang="pt-BR" data-theme="${tema}"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="/banca-campos.css"><body style="margin:0;background:var(--g-bg)"><div id="palco"></div><script src="/banca-campos.js"></script>` }));
  await page.goto(`/banca-campos?campo=${campo}&onde=${onde}`);
}

const lista = (page: Page, nome?: string | RegExp) => page.getByRole("listbox", { name: nome });
/** Quem abre, e o painel que se abre. */
const campos: Record<string, { gatilho: (p: Page) => Locator; painel: (p: Page) => Locator; tecla?: string; segueCampo?: boolean }> = {
  "combobox": { gatilho: p => p.getByRole("combobox"), painel: p => lista(p), segueCampo: true },
  "multi-select": { gatilho: p => p.getByRole("combobox"), painel: p => lista(p), segueCampo: true },
  "mention-input": { gatilho: p => p.getByRole("combobox"), painel: p => lista(p), tecla: "@" },
  "time-picker": { gatilho: p => p.getByRole("combobox"), painel: p => lista(p), segueCampo: true },
  "date-picker": { gatilho: p => p.getByRole("button", { name: /Campo/ }), painel: p => p.getByRole("dialog", { name: "Calendário: Campo" }) },
  "date-range-picker": { gatilho: p => p.getByRole("button", { name: /^Campo/ }), painel: p => p.getByRole("dialog", { name: "Campo" }) },
  "morph-select": { gatilho: p => p.getByRole("combobox").first(), painel: p => lista(p) },
  "color-picker": { gatilho: p => p.getByRole("button", { name: /Campo/ }), painel: p => p.getByRole("dialog", { name: "Cor: Campo" }) },
  "filter-toolbar": { gatilho: p => p.getByRole("button", { name: /Adicionar|Filtrar|Filtro/ }).last(), painel: p => p.getByRole("menu") },
  "cascader": { gatilho: p => p.getByRole("button", { name: /Campo/ }), painel: p => lista(p) },
  "phone-input": { gatilho: p => p.getByRole("button", { name: /^País/ }), painel: p => lista(p, "Países") },
  "money-input": { gatilho: p => p.getByRole("button", { name: /^Moeda/ }), painel: p => lista(p, "Moeda") },
};

const mostrar = async (page: Page, nome: string) => {
  const { gatilho, painel, tecla } = campos[nome]!;
  const alca = await gatilho(page).elementHandle(), p = painel(page);
  await alca!.scrollIntoViewIfNeeded();
  // Uma janela foca o primeiro campo ao abrir, e a busca abre com o foco.
  if (!await p.isVisible()) { await alca!.click(); if (tecla) await page.keyboard.type(tecla); }
  await expect(p).toBeVisible();
  await page.waitForTimeout(300);
  await expect.poll(() => page.evaluate(() => document.getAnimations().filter(a => a.playState === "running" && a.effect!.getComputedTiming().iterations !== Infinity).length)).toBe(0);
  return { alca: alca!, p };
};

for (const nome of Object.keys(campos)) {
  test(`${nome}, no fim de uma janela que rola: o painel cabe na tela e o último item aceita o clique`, async ({ page }) => {
    for (const largura of [1280, 390]) {
      await abrir(page, nome, "janela", largura);
      const { alca, p } = await mostrar(page, nome);
      const r = await p.evaluate((painel, { gatilho }) => {
        const pe = [...document.querySelectorAll<HTMLElement>("[role=dialog]")].find(d => d.textContent!.includes("Conteúdo comprido"));
        const rolagem = () => [scrollX, scrollY, pe?.scrollTop ?? 0].map(Math.round).join();
        // A caixa de fora do painel: o maior pai que ainda não é a página.
        let fora = painel as HTMLElement;
        while (fora.parentElement && fora.parentElement !== document.body && !fora.parentElement.contains(gatilho) && getComputedStyle(fora.parentElement).display !== "contents") fora = fora.parentElement;
        const antes = rolagem(), c = fora.getBoundingClientRect();
        const itens = [...painel.querySelectorAll<HTMLElement>("[role=option], [role^=menuitem], button:not(:disabled), input")].filter(i => i.checkVisibility() && !i.closest("[inert]"));
        const alcanca = (i: HTMLElement) => {
          i.scrollIntoView({ block: "nearest" });
          const b = i.getBoundingClientRect(), no = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2);
          return !!no && (i.contains(no) || no.contains(i) && no.parentElement!.closest("[role=option]") === i);
        };
        const primeiro = alcanca(itens[0]!), ultimo = alcanca(itens.at(-1)!);
        itens.at(-1)!.setAttribute("data-ultimo", "");
        return { cabe: c.top >= 0 && c.left >= 0 && c.bottom <= innerHeight && c.right <= innerWidth, caixa: [c.left, c.top, c.right, c.bottom].map(Math.round).join(), primeiro, ultimo, parado: antes === rolagem(), lado: document.documentElement.scrollWidth - innerWidth, largura: c.width };
      }, { gatilho: alca });
      expect(r, `${largura}: ${r.caixa}`).toMatchObject({ cabe: true, primeiro: true, ultimo: true, parado: true, lado: 0 });
      if (campos[nome]!.segueCampo) expect(Math.abs(r.largura - await alca.evaluate(g => {
        let c = g as HTMLElement;
        while (!parseFloat(getComputedStyle(c).borderTopWidth) && c.parentElement) c = c.parentElement;
        return c.offsetWidth;
      }))).toBeLessThanOrEqual(1);
      await page.locator("[data-ultimo]").click();
      await expect(page.getByRole("dialog", { name: "Janela em volta" })).toBeVisible();
    }
  });
}

for (const nome of Object.keys(campos)) test(`${nome}: Esc fecha só o painel, devolve o foco ao campo, e o seguinte fecha a janela`, async ({ page }) => {
  await abrir(page, nome, "janela");
  const { alca, p } = await mostrar(page, nome), janela = page.getByRole("dialog", { name: "Janela em volta" });
  await page.keyboard.press("Escape");
  await expect(p).toBeHidden();
  await expect(janela).toBeVisible();
  // O campo de dinheiro devolve o foco ao botão da moeda; os outros, a quem abriu.
  await expect.poll(() => alca.evaluate(g => document.activeElement === g)).toBe(true);
  await page.keyboard.press("Escape");
  await expect(janela).toBeHidden();
});

test("a roda do mouse rola a lista aberta de dentro de uma janela", async ({ page, isMobile }) => {
  test.skip(isMobile, "sem mouse");
  await abrir(page, "combobox", "janela");
  const { p } = await mostrar(page, "combobox"), caixa = (await p.boundingBox())!;
  await page.mouse.move(caixa.x + 40, caixa.y + 40);
  await page.mouse.wheel(0, 400);
  await expect.poll(() => p.evaluate(e => e.scrollTop)).toBeGreaterThan(100);
});

for (const nome of ["date-picker", "date-range-picker", "color-picker", "money-input", "phone-input", "morph-select"]) test(`${nome}: sair do painel com Tab segue a ordem da página, e Shift+Tab volta ao campo`, async ({ page, browserName }) => {
  await abrir(page, nome, "pagina");
  await page.evaluate(() => { const b = document.createElement("input"); b.id = "depois"; document.querySelector("#palco")!.append(b); });
  const { alca, p } = await mostrar(page, nome);
  // Do último item do painel.
  await p.evaluate(painel => {
    const fora = painel.closest<HTMLElement>("[data-radix-popper-content-wrapper]")!;
    [...fora.querySelectorAll<HTMLElement>("button, input, [tabindex]")].filter(e => e.tabIndex >= 0 && !e.matches(":disabled")).at(-1)?.focus();
  });
  // O Tab do Safari pula botões; com Alt, passa por todos.
  await page.keyboard.press(browserName === "webkit" ? "Alt+Tab" : "Tab");
  await expect(p).toBeHidden();
  // O campo de telefone e o de dinheiro ainda têm partes suas depois do botão.
  await expect.poll(() => page.evaluate(() => document.activeElement?.id === "depois" || !!document.activeElement?.closest("#palco div, #palco span"))).toBe(true);
  expect(await alca.evaluate(g => document.activeElement === g)).toBe(false);
  await page.keyboard.press("Escape");
  await alca.click();
  await expect(p).toBeVisible();
  await page.waitForTimeout(300);
  await p.evaluate(painel => { [...painel.closest("[data-radix-popper-content-wrapper]")!.querySelectorAll<HTMLElement>("button, input, [tabindex]")].filter(e => e.tabIndex >= 0 && !e.matches(":disabled"))[0]?.focus(); });
  await page.keyboard.press("Shift+Tab");
  await expect(p).toBeHidden();
  await expect.poll(() => alca.evaluate(g => document.activeElement === g)).toBe(true);
});

const semLinha = ["color-picker", "filter-toolbar"];
for (const tema of ["dark", "light"]) test(`tema ${tema}: em repouso, o contorno de todo campo tem 3:1, e a altura e o raio são os mesmos`, async ({ page }) => {
  await abrir(page, "input", "todos", 1280, tema);
  const medidas = await page.locator("[data-campo]").evaluateAll((caixas, semLinha) => {
    const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
    const luz = (...cores: string[]) => {
      for (const c of cores) { ctx.fillStyle = c; ctx.fillRect(0, 0, 1, 1); }
      const [r, g, b] = [...ctx.getImageData(0, 0, 1, 1).data].map(v => v / 255).map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
    };
    const fundo = getComputedStyle(document.body).backgroundColor;
    return caixas.filter(c => !semLinha.includes((c as HTMLElement).dataset.campo!)).map(caixa => {
      for (const el of caixa.querySelectorAll<HTMLElement>("*")) for (const pseudo of [null, "::before", "::after"]) {
        const s = getComputedStyle(el, pseudo), b = el.getBoundingClientRect();
        if (!(parseFloat(s.borderTopWidth) >= 1) || s.borderTopStyle === "none" || s.content === "none" && pseudo || b.width < 70 || b.height < 24) continue;
        const [a, c] = [luz(fundo, s.borderTopColor), luz(fundo)].sort((x, y) => y - x) as [number, number];
        return { campo: (caixa as HTMLElement).dataset.campo!, contraste: Math.round((a + 0.05) / (c + 0.05) * 100) / 100, altura: b.height, raio: s.borderTopLeftRadius };
      }
      return { campo: (caixa as HTMLElement).dataset.campo!, contraste: 0, altura: 0, raio: "" };
    });
  }, semLinha);
  expect(medidas.filter(m => m.contraste < 3)).toEqual([]);
  // Menção e dinheiro são áreas maiores que uma linha.
  expect(medidas.filter(m => !["mention-input", "money-input"].includes(m.campo) && (Math.abs(m.altura - 40) > 0.5 || m.raio !== "12px"))).toEqual([]);
});
