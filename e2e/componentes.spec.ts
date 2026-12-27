import { expect, test } from "@playwright/test";
import { readdirSync } from "node:fs";

const paginas = ["/", "/instalacao", "/tema", "/movimento", "/formatos", "/telas/atendimento", ...readdirSync("docs/componentes").map(f => `/componentes/${f.replace(".md", "")}`)];
const partes = 8;

for (let parte = 0; parte < partes; parte++) {
  test(`toda página abre sem erro, cabe em 320 px no tema claro e não pede nada fora do próprio endereço (${parte + 1} de ${partes})`, async ({ context, page }) => {
    test.setTimeout(90_000);
    const erros: string[] = [], fora: string[] = [];
    let atual = "";
    page.on("pageerror", e => erros.push(`${atual}: ${e.message}`));
    page.on("console", m => { if (m.type() === "error") erros.push(`${atual}: ${m.text()}`); });
    // Pelo contexto, para pegar também iframe e trabalhador; o pedido é barrado, e o teste não depende da internet.
    await context.route(url => /^(https?|wss?):$/.test(url.protocol) && url.hostname !== "localhost", rota => { fora.push(`${atual}: ${rota.request().url()}`); return rota.abort(); });
    await page.setViewportSize({ width: 320, height: 800 });
    for (const caminho of paginas.filter((_, i) => i % partes === parte)) {
      atual = caminho;
      await page.goto(caminho);
      await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
      if (caminho.startsWith("/componentes/")) await expect.soft(page.locator(".palco-area > *").first(), caminho).toBeAttached();
      await page.evaluate(() => { document.documentElement.dataset.theme = "light"; });
      // Os exemplos entram só perto da tela: rola a página toda.
      for (let y = 0, fim = 1; y < fim; y += 700) {
        fim = await page.evaluate(topo => { scrollTo(0, topo); return document.documentElement.scrollHeight; }, y);
        await page.waitForTimeout(40);
      }
      await page.waitForTimeout(100);
      expect.soft(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), caminho).toBeLessThanOrEqual(0);
    }
    expect(fora).toEqual([]);
    expect(erros).toEqual([]);
  });
}

test("as variáveis --pinga-* seguem o tema e o destaque, e não usam nomes do sistema", async ({ page }) => {
  await page.goto("/componentes/accordion");
  const ler = () => page.evaluate(() => {
    const s = getComputedStyle(document.documentElement);
    return { fundo: s.getPropertyValue("--pinga-background"), destaque: s.getPropertyValue("--pinga-accent"), esquema: s.colorScheme, solta: s.getPropertyValue("--accent") + s.getPropertyValue("--border") };
  });
  const escuro = await ler();
  expect(escuro.esquema).toBe("dark");
  expect(escuro.solta).toBe("");
  await page.evaluate(() => { document.documentElement.dataset.theme = "light"; document.documentElement.dataset.accent = "coral"; });
  const claro = await ler();
  expect(claro.esquema).toBe("light");
  expect(claro.fundo).not.toBe(escuro.fundo);
  expect(claro.destaque).toBe("#d43f34");
});

test("o reset e o foco de base.css não alcançam o Field", async ({ page }) => {
  await page.goto("/componentes/field");
  await page.locator(".palco input").first().focus();
  expect(await page.locator(".palco input").first().evaluate(e => getComputedStyle(e).outlineStyle)).toBe("solid");
});
