import { expect, test, type Page } from "@playwright/test";
import { readFileSync, readdirSync } from "node:fs";

const todos = readdirSync("docs/componentes").map(f => f.replace(".md", ""));
// Páginas com documento completo. As outras têm só uso e propriedades, e componentes.spec.ts abre todas.
const grupos = ["Ações", "Campos", "Escolhas", "Datas", "Estrutura", "Camadas", "Retorno", "Dados", "Gráficos", "IA", "Texto", "Blocos"];
const doGrupo = (grupo: string) => todos.filter(s => readFileSync(`docs/componentes/${s}.md`, "utf8").includes(`<!-- grupo: ${grupo} -->`));
const comContagem = grupos.map(g => `${g} ${doGrupo(g).length}`);
const paginasDeCategoria = grupos.map(g => `/categorias/${g.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()}`);
const slugs = todos.filter(s => readFileSync(`docs/componentes/${s}.md`, "utf8").includes("## Quando usar"));

test("todo componente documentado tem página, com exemplo, código e propriedades, sem erros", async ({ page }) => {
  test.setTimeout(90_000); // abre mais de cem páginas
  const erros: string[] = [];
  page.on("pageerror", e => erros.push(e.message));
  page.on("console", m => { if (m.type() === "error") erros.push(m.text()); });
  for (const slug of slugs) {
    await page.goto(`/componentes/${slug}`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Propriedades" })).toBeVisible();
    await page.getByRole("tab", { name: "Código", exact: true }).first().click();
    await expect(page.locator("main pre").first()).toContainText("pingaui");
  }
  expect(erros).toEqual([]);
});

test("a página inicial mostra todos os componentes por categoria e leva a cada um", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("main article")).toHaveCount(todos.length);
  await expect(page.locator("main .categoria > h2")).toHaveText(comContagem);
  await page.locator("main").getByRole("link", { name: "DataTable", exact: true }).click();
  await expect(page).toHaveURL(/\/componentes\/data-table$/);
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
  await page.goBack();
  await expect(page.getByRole("heading", { level: 1, name: "Componentes" })).toBeVisible();
});

test("a tela do início funciona: decidir, desfazer, agir em lote e filtrar", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const tela = page.locator(".tela-viva"), linhas = tela.getByRole("gridcell").getByRole("button");
  await expect(tela.getByRole("region", { name: "Ferragens Aroeira" })).toBeVisible();
  // O que decide está à vista na primeira tela.
  await expect(tela.getByRole("button", { name: "Aprovar", exact: true })).toBeInViewport({ ratio: 1 });
  await tela.getByRole("button", { name: "Aprovar", exact: true }).click();
  await expect(tela.getByRole("region", { name: "Gráfica Três Pontes" })).toBeVisible();
  await expect(tela.getByRole("status").filter({ hasText: "Pedido 4127 aprovado" })).toBeAttached();
  await expect(linhas.filter({ hasText: "Ferragens Aroeira" })).toHaveCount(0);
  // Nada cobre a próxima decisão.
  await tela.getByRole("button", { name: "Aprovar", exact: true }).click({ trial: true });
  const [aprovar, devolver] = await Promise.all(["Aprovar", "Devolver"].map(name => tela.getByRole("button", { name, exact: true }).first().boundingBox()));
  expect(devolver!.y).toBe(aprovar!.y);
  await tela.getByRole("button", { name: "Desfazer 4127" }).click();
  await expect(tela.getByRole("region", { name: "Ferragens Aroeira" })).toBeVisible();
  await expect(tela.getByRole("button", { name: "Aprovar", exact: true })).toBeFocused();
  for (const id of ["4133", "4128"]) await tela.getByRole("checkbox", { name: `Selecionar ${id}` }).check();
  await tela.getByRole("button", { name: /^Devolver 2|^Devolver$/ }).first().click();
  await expect(tela.getByText("2 pedidos devolvidos").first()).toBeVisible();
  await expect(linhas.filter({ hasText: "Café Serrano" })).toHaveCount(0);
  await tela.getByRole("searchbox", { name: "Buscar pedido" }).fill("otica");
  await expect(linhas).toHaveText(["Ótica Lume"]);
});

test("no início, nenhum valor sai cortado em 390px", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const grade = page.locator(".tela-viva").getByRole("grid");
  await expect(grade.getByText("R$").first()).toBeVisible();
  expect(await grade.evaluate(g => [...g.querySelectorAll("[role=gridcell], [role=gridcell] *")].filter(c => c.textContent!.startsWith("R$") && c.scrollWidth > c.clientWidth && getComputedStyle(c).display !== "inline").map(c => c.textContent))).toEqual([]);
});

for (const width of [1024, 320]) test(`a tabela do início cabe inteira em ${width}px`, async ({ page }) => {
  await page.setViewportSize({ width, height: 900 });
  await page.goto("/");
  const grade = page.locator(".tela-viva").getByRole("grid");
  await expect(grade).toBeVisible();
  await expect.poll(() => grade.evaluate(g => { const caixa = g.closest(".tela-viva-lista")!.getBoundingClientRect(); return Math.max(...[...g.querySelectorAll("[role=columnheader], [role=gridcell]")].map(c => c.getBoundingClientRect().right)) - caixa.right; })).toBeLessThanOrEqual(1);
});

const colar = (page: Page, texto: string) => page.evaluate(texto => {
  const dados = new DataTransfer();
  dados.setData("text", texto);
  document.body.dispatchEvent(new ClipboardEvent("paste", { clipboardData: dados, bubbles: true, cancelable: true }));
}, texto);
const html = (page: Page) => page.evaluate(() => { const { theme, accent, shape } = document.documentElement.dataset, s = getComputedStyle(document.documentElement), v = (n: string) => s.getPropertyValue(n).trim(); return { theme, accent, shape, fundo: v("--g-bg"), acao: v("--_g-marca"), raio: Math.round(Number(v("--g-round")) * 12) }; });

test("colar o CSS, uma imagem da tela ou uma cor veste a página inteira, e Padrão desfaz", async ({ page }) => {
  const pedidos: string[] = [];
  await page.goto("/");
  const marca = page.locator(".vestir"), aviso = marca.getByRole("status"), codigo = page.locator(".viva-tema pre");
  await expect(codigo).toHaveText('applyTheme({ theme: "dark", accent: "blue" });');
  await page.waitForLoadState("networkidle");
  page.on("request", r => { if (!r.url().startsWith("blob:")) pedidos.push(r.url()); });

  await colar(page, ":root { --background: 0 0% 98%; --primary: #0f5c4a; --radius: 0.5rem } .dark { --primary: #ffffff }");
  await expect.poll(() => html(page)).toEqual({ theme: "light", accent: "custom", shape: "custom", fundo: "#fafafa", acao: "#0f5c4a", raio: 8 });
  await expect(aviso).toContainText("Lido do CSS: fundo #fafafa; marca #0f5c4a");
  await expect(codigo).toContainText('accent: "#0f5c4a"');
  // Do outro lado do tema, as superfícies também mudam: um fundo claro com texto claro não se leria.
  await page.getByRole("button", { name: /tema escuro|Usar tema|escuro/i }).first().click();
  await expect.poll(async () => (await html(page)).fundo).not.toBe("#fafafa");
  await expect(page.locator(".tela-viva h2")).toHaveCSS("color", /rgb\(2[34]\d, 2[34]\d, 2[34]\d\)/);

  await page.evaluate(async () => {
    const tela = document.createElement("canvas"), c = tela.getContext("2d")!;
    tela.width = 1200; tela.height = 700;
    for (const [cor, ...onde] of [["#eef0f2", 0, 0, 1200, 700], ["#ffffff", 200, 90, 960, 560], ["#7a2e1d", 0, 0, 160, 700], ["#1c7c54", 900, 120, 160, 60]] as [string, number, number, number, number][]) { c.fillStyle = cor; c.fillRect(...onde); }
    const dados = new DataTransfer();
    dados.items.add(new File([await new Promise<Blob>(r => tela.toBlob(b => r(b!)))], "tela.png", { type: "image/png" }));
    document.body.dispatchEvent(new ClipboardEvent("paste", { clipboardData: dados, bubbles: true, cancelable: true }));
  });
  await expect(aviso).toContainText("Lido da imagem: fundo #eef0f2; marca #7a2e1d");
  await marca.getByRole("button", { name: "Usar #1c7c54 como marca" }).click();
  await expect.poll(async () => (await html(page)).acao).toBe("#1c7c54");

  const campo = marca.getByRole("textbox", { name: "Veja com a sua marca" });
  await campo.fill("bom dia");
  await campo.press("Enter");
  await expect(aviso).toContainText("Não achei cor nesse texto");
  await campo.fill("#ff5a00");
  await expect.poll(async () => (await html(page)).acao).toBe("#ff5a00");
  await marca.getByRole("button", { name: "Padrão" }).click();
  await expect(codigo).toHaveText('applyTheme({ theme: "dark", accent: "blue" });');
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(13, 14, 17)");
  expect(pedidos.filter(u => !/\/assets\//.test(u))).toEqual([]);
});

test("o catálogo filtra pelo guia e pelo texto, e o Voltar devolve o filtro", async ({ page }) => {
  await page.goto("/");
  const filtros = page.getByRole("group", { name: "Filtros do catálogo" }), conta = page.locator(".catalogo-conta").getByRole("status"), cartoes = page.locator("main article");
  await filtros.getByRole("button", { name: "Guia completo" }).click();
  await expect(cartoes).toHaveCount(slugs.length);
  await expect(conta).toHaveText(`${slugs.length} de ${todos.length} componentes`);
  await filtros.getByRole("searchbox", { name: "Filtrar o catálogo" }).fill("tabela");
  await filtros.getByRole("button", { name: "Lista" }).click();
  await expect(page.locator(".miniatura")).toHaveCount(0);
  await expect(cartoes.filter({ hasText: "DataTable" }).first()).toContainText("Guia completo");
  await page.locator("main").getByRole("link", { name: "DataTable", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "DataTable" })).toBeVisible();
  await page.goBack();
  await expect(filtros.getByRole("searchbox")).toHaveValue("tabela");
  await expect(page.getByRole("button", { name: "Lista" })).toHaveAttribute("aria-pressed", "true");
  await filtros.getByRole("searchbox").fill("xyz");
  await page.getByRole("button", { name: "Limpar filtros" }).click();
  await expect(cartoes).toHaveCount(todos.length);
});

test("a busca filtra o menu pelo teclado e avisa quando não acha", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".tela-viva").getByRole("grid")).toBeVisible();
  await page.keyboard.press("ControlOrMeta+k");
  const busca = page.getByRole("searchbox", { name: "Buscar componente" }), menu = page.getByRole("navigation", { name: "Principal" });
  await expect(busca).toBeFocused();
  await busca.fill("botao de acao");
  await expect(menu.getByRole("link")).toHaveText(["Ações 1", "ActionButton"]);
  await busca.fill("tabela");
  await expect(menu.getByRole("group", { name: "Dados" }).getByRole("link", { name: "DataTable", exact: true })).toBeVisible();
  await expect(menu.getByRole("group", { name: "Ações" })).toHaveCount(0);
  await busca.fill("gráficos");
  await expect(menu.getByRole("link", { name: "LineChart" })).toBeVisible();
  await busca.fill("data table");
  await expect(menu.getByRole("status")).toHaveText("2 resultados");
  await busca.fill("instalacao");
  await expect(menu.getByRole("link")).toHaveText(["Instalação"]);
  await busca.fill("xyz");
  await expect(menu.getByText("Nenhum resultado")).toBeVisible();
});

test("a página da categoria mostra todos os exemplos funcionando, sem erros", async ({ page }) => {
  const erros: string[] = [];
  page.on("pageerror", e => erros.push(e.message));
  page.on("console", m => { if (m.type() === "error") erros.push(m.text()); });
  for (const [i, path] of paginasDeCategoria.entries()) {
    await page.goto(path);
    const exemplos = doGrupo(grupos[i]!).flatMap(s => readdirSync(`vitrine/src/exemplos/${s}`));
    await expect(page.locator(".quadro")).toHaveCount(exemplos.length);
    // Os de cima crescem ao carregar e empurram o último para longe: rola de novo, como a pessoa faria.
    await expect(async () => {
      await page.locator(".quadro").last().scrollIntoViewIfNeeded();
      await expect(page.locator(".quadro").last().locator(".palco-area > *").first()).toBeAttached({ timeout: 500 });
    }).toPass({ timeout: 10_000 });
  }
  expect(erros).toEqual([]);
});

test("endereço desconhecido oferece a volta", async ({ page }) => {
  await page.goto("/componentes/nao-existe");
  await page.locator("main").getByRole("link", { name: "Ver todos os componentes" }).click();
  await expect(page).toHaveURL(/\/$/);
});

for (const width of [768, 1440]) {
  test(`nenhuma página rola na horizontal em ${width}px`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width, height: 800 });
    for (const path of ["/", "/instalacao", "/tema", "/movimento", "/formatos", ...paginasDeCategoria, ...slugs.map(s => `/componentes/${s}`)]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), path).toBeLessThanOrEqual(0);
    }
  });
}

test("página Tema: trocar o destaque muda os valores, o topo e o texto que se copia", async ({ page }) => {
  await page.goto("/tema");
  const valor = page.locator(".amostras li").filter({ hasText: "fundo do botão principal" }).locator("code").last();
  await expect(valor).toHaveText("#2067da");
  await page.getByRole("radio", { name: "Coral" }).check();
  await expect(valor).toHaveText("#d43f34");
  await expect(page.locator("#experimentar pre")).toHaveText('<html data-theme="dark" data-accent="coral" data-density="comfortable">');
  await expect(page.getByRole("combobox", { name: "Cor de destaque" })).toHaveValue("coral");
  await page.getByRole("combobox", { name: "Cor de destaque" }).selectOption("Verde");
  await expect(page.getByRole("radio", { name: "Verde" })).toBeChecked();
});

test("no celular o menu abre, navega e fecha", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto("/");
  const menu = page.getByRole("navigation", { name: "Principal" });
  await expect(menu).toBeHidden();
  await page.getByRole("button", { name: "Menu" }).click();
  await expect(page.locator("main")).toBeHidden();
  await menu.getByRole("link", { name: "Campos" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Campos" })).toBeVisible();
  await expect(menu).toBeHidden();
  await page.getByRole("link", { name: "Field", exact: true }).first().click();
  await expect(page.getByRole("heading", { level: 1, name: "Field" })).toBeVisible();
  await expect(menu).toBeHidden();
  await expect(page.getByRole("button", { name: "Tela cheia" }).first()).toBeVisible();
  await expect(page.getByRole("group", { name: "Largura do exemplo" })).toHaveCount(0);
});

test("o índice marca a seção clicada", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/componentes/button");
  const indice = page.getByRole("navigation", { name: "Nesta página" });
  for (const link of await indice.getByRole("link").all()) {
    await link.click();
    await expect(indice.locator("[aria-current]")).toHaveText(await link.innerText());
  }
});

test("endereço com seção abre na seção, e rolar atualiza o índice", async ({ page }) => {
  // Sem rolagem suave, que continuaria depois do gesto e levaria a página de volta à seção.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/componentes/data-table#teclado");
  await expect(page.getByRole("heading", { name: "Teclado" })).toBeInViewport();
  const atual = page.getByRole("navigation", { name: "Nesta página" }).locator("[aria-current]");
  await expect(atual).toHaveText("Teclado");
  await page.getByRole("navigation", { name: "Nesta página" }).getByRole("link", { name: "Uso" }).click();
  await expect(atual).toHaveText("Uso");
  await page.goBack();
  await expect(atual).toHaveText("Teclado");
  await page.mouse.move(700, 450);
  await page.mouse.wheel(0, -20_000);
  await expect(atual).toHaveCount(0);
});

test("na tela cheia o resto da página sai do caminho, e o Esc fecha uma camada por vez", async ({ page }) => {
  await page.goto("/componentes/dialog");
  await page.getByRole("button", { name: "Tela cheia" }).first().click();
  const sair = page.getByRole("button", { name: "Sair da tela cheia" });
  await expect(sair).toBeFocused();
  // Em janela estreita, a busca abriria o menu escondido e deixaria a tela vazia.
  await page.setViewportSize({ width: 800, height: 700 });
  await page.keyboard.press("ControlOrMeta+k");
  await expect(sair).toBeFocused();
  await expect(page.locator("h1")).toBeHidden();
  const caixa = await page.locator("[data-tela-cheia]").boundingBox();
  expect(caixa).toEqual({ x: 0, y: 0, ...page.viewportSize()! });
  await page.locator("[data-tela-cheia] .palco button").first().click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(sair).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("h1")).toBeVisible();
});
