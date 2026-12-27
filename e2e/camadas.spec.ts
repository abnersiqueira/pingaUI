import { expect, test, type Locator, type Page } from "@playwright/test";
import { semDesfoque } from "./apoio/desfoque";
import { instante, lento, terminar } from "./apoio/tempo";

test.beforeEach(async ({ page, browserName }) => { if (browserName === "webkit") await semDesfoque(page); });

/** Clique de verdade, no ponto da tela: com a camada saindo, quem está embaixo precisa recebê-lo. */
const clicar = async (page: Page, alvo: Locator) => {
  const caixa = (await alvo.boundingBox())!;
  await page.mouse.click(caixa.x + caixa.width / 2, caixa.y + caixa.height / 2);
};
/** O Radix adia parte do trabalho até depois do clique: conferir antes disto deixaria passar um fechamento indevido. */
const assentar = (page: Page) => page.evaluate(() => new Promise<void>(r => { setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 30))), 30); }));

test.describe("Dialog", () => {
  const caixa = (page: Page) => page.getByRole("dialog").evaluate(el => {
    const { x, y, width } = el.getBoundingClientRect();
    return { x, y, width, opacidade: Number(getComputedStyle(el).opacity) };
  });
  const perto = (a: Awaited<ReturnType<typeof caixa>>, b: Awaited<ReturnType<typeof caixa>>) => {
    for (const lado of ["x", "y", "width"] as const) expect(Math.abs(a[lado] - b[lado]), lado).toBeLessThanOrEqual(2);
    expect(Math.abs(a.opacidade - b.opacidade)).toBeLessThanOrEqual(0.05);
  };
  const dentro = (page: Page) => page.evaluate(() => Boolean(document.activeElement?.closest("[role=dialog]")));

  for (const modo of ["mouse", "teclado"]) {
    test(`fechar no meio da entrada e reabrir no meio da saída, com ${modo}: sem salto, fica aberta e com o foco`, async ({ page }) => {
      await page.goto("/componentes/dialog");
      await lento(page);
      const gatilho = page.getByRole("button", { name: "Abrir janela" }), janela = page.getByRole("dialog", { includeHidden: true });
      await gatilho.click();
      await instante(page, 40);
      expect((await caixa(page)).opacidade).toBeLessThan(0.99);
      await instante(page, 100);
      const entrando = await caixa(page);
      await page.keyboard.press("Escape");
      await expect(janela).toHaveAttribute("data-state", "closed");
      perto(await caixa(page), entrando);
      // Na saída, a página já responde: Enter reabre em vez de repetir o que estava dentro.
      await expect(gatilho).toBeFocused();
      await instante(page, 60);
      const saindo = await caixa(page);
      if (modo === "mouse") await clicar(page, gatilho); else await page.keyboard.press("Enter");
      await assentar(page);
      await expect(janela).toHaveAttribute("data-state", "open");
      perto(await caixa(page), saindo);
      expect(await dentro(page)).toBe(true);
      await terminar(page);
      await page.keyboard.press("Escape");
      await terminar(page);
      await expect(janela).toHaveCount(0);
      await expect(gatilho).toBeFocused();
    });
  }

  test("Enter que salva e fecha não continua no botão que recebe o foco, o que abriria a janela de novo", async ({ page }) => {
    await page.goto("/componentes/dialog");
    await page.getByRole("button", { name: "Renomear" }).click();
    await page.getByLabel("Nome da fila").fill("Suporte");
    await page.keyboard.press("Enter", { delay: 60 });
    await assentar(page);
    await expect(page.getByRole("dialog", { includeHidden: true })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Renomear “Suporte”" })).toBeFocused();
  });

  test("com um contêiner que aceita foco em volta, o foco volta ao botão, também no Safari", async ({ page }) => {
    await page.goto("/componentes/dialog");
    await page.locator("main").evaluate(el => { el.tabIndex = -1; });
    const gatilho = page.getByRole("button", { name: "Abrir janela" });
    await gatilho.click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog", { includeHidden: true })).toHaveCount(0);
    await expect(gatilho).toBeFocused();
  });

  test("duplo clique em fechar não aciona o que está atrás", async ({ page }) => {
    await page.goto("/componentes/dialog");
    await page.getByRole("button", { name: "Abrir janela" }).click();
    await terminar(page);
    await assentar(page);
    await page.evaluate(() => { (window as unknown as { cliques: number }).cliques = 0; document.addEventListener("click", e => { if (!(e.target as Element).closest("[role=dialog]")) (window as unknown as { cliques: number }).cliques++; }); });
    const caixa = (await page.getByRole("dialog").getByRole("button", { name: "Fechar", exact: true }).boundingBox())!;
    await page.mouse.dblclick(caixa.x + 16, caixa.y + 16, { delay: 30 });
    await expect(page.getByRole("dialog", { includeHidden: true })).toHaveCount(0);
    expect(await page.evaluate(() => (window as unknown as { cliques: number }).cliques)).toBe(0);
  });

  test("clicar no fundo fecha; durante a saída, o clique vai para a página e o foco fica onde a pessoa pôs", async ({ page }) => {
    await page.goto("/componentes/dialog");
    await lento(page);
    await page.getByRole("button", { name: "Abrir janela" }).click();
    await terminar(page);
    await assentar(page); // o Radix só ouve cliques fora depois disto
    await page.mouse.click(5, 300);
    const janela = page.getByRole("dialog", { includeHidden: true });
    await expect(janela).toHaveAttribute("data-state", "closed");
    const busca = page.locator('input[type="search"]');
    await clicar(page, busca);
    await expect(busca).toBeFocused();
    await terminar(page);
    await expect(janela).toHaveCount(0);
    await expect(busca).toBeFocused();
  });

  test("movimento reduzido: só esmaece, no lugar", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/componentes/dialog");
    await lento(page, ["spring", "spring-slow"]);
    await page.getByRole("button", { name: "Abrir janela" }).click();
    const janela = page.getByRole("dialog", { includeHidden: true });
    await instante(page, 40);
    const conferir = async () => {
      await expect(janela).toHaveCSS("translate", /^(none|0px( 0px)?)$/);
      await expect(janela).toHaveCSS("scale", /^(none|1)$/);
      expect((await caixa(page)).opacidade).toBeLessThan(0.99);
    };
    await conferir();
    await terminar(page);
    await page.keyboard.press("Escape");
    await instante(page, 40);
    await conferir();
  });

  test("sem gatilho, o foco volta ao botão da linha; se a linha sumiu, fica na tabela", async ({ page }) => {
    await page.goto("/componentes/dialog");
    const excluir = page.getByRole("button", { name: "Excluir Financeiro" });
    await excluir.click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(excluir).toBeFocused();
    await excluir.click();
    await page.getByRole("dialog").getByRole("button", { name: "Excluir etiqueta" }).click();
    await expect(page.getByRole("dialog", { includeHidden: true })).toHaveCount(0);
    await expect(excluir).toHaveCount(0);
    expect(await page.evaluate(() => Boolean(document.activeElement?.closest("main div")))).toBe(true);
  });

  test("quem recebe o foco na saída já aparece para o leitor de tela, e volta a sumir se a janela reabre", async ({ page }) => {
    await page.goto("/componentes/dialog");
    await lento(page);
    const gatilho = page.getByRole("button", { name: "Abrir janela", includeHidden: true }), escondido = () => gatilho.evaluate(el => Boolean(el.closest("[aria-hidden=true]")));
    await gatilho.click();
    expect(await escondido()).toBe(true);
    await page.keyboard.press("Escape");
    await expect(gatilho).toBeFocused();
    expect(await escondido()).toBe(false);
    await page.keyboard.press("Enter");
    await expect.poll(escondido).toBe(true);
    await terminar(page);
    await page.keyboard.press("Escape");
    await terminar(page);
    await expect(page.getByRole("dialog", { includeHidden: true })).toHaveCount(0);
    expect(await escondido()).toBe(false);
  });
});

test.describe("Toast", () => {
  const avisos = (page: Page) => page.locator("li[data-toast-id]");
  /** Aciona o botão pelo DOM, sem mexer o mouse. */
  const criar = async (page: Page, ...nomes: string[]) => {
    // Cada exemplo carrega por conta própria.
    for (const nome of new Set(nomes)) await page.locator("main").getByRole("button", { name: nome, exact: true }).first().waitFor({ state: "attached" });
    await page.evaluate(nomes => {
      for (const nome of nomes) [...document.querySelectorAll<HTMLElement>("main button")].find(b => b.textContent === nome)!.click();
    }, nomes);
  };
  const abrir = async (page: Page, height = 800) => {
    await page.setViewportSize({ width: 1000, height });
    await page.goto("/componentes/toast");
    // O exemplo carrega depois da página, e estes testes agem direto no DOM.
    await expect(page.locator("main .palco button").first()).toBeVisible();
    await lento(page);
  };

  test("em volta dos avisos o clique passa para a página, também depois que a pilha volta a caber", async ({ page }) => {
    await abrir(page, 300);
    // No canto da lista, acima dos avisos quando a pilha cabe.
    const naLista = () => page.evaluate(() => Boolean(document.elementFromPoint(innerWidth - 40, 8)?.closest("[data-toast-list]")));
    await criar(page, "Erro");
    await terminar(page);
    expect(await naLista()).toBe(false);
    await criar(page, ...Array<string>(7).fill("Erro"));
    await terminar(page);
    await expect(page.locator("[data-toast-list]")).toHaveCSS("pointer-events", "auto");
    for (let i = 0; i < 7; i++) await avisos(page).last().getByRole("button", { name: "Fechar" }).evaluate(el => { (el as HTMLElement).click(); }).then(() => terminar(page)).then(() => expect(avisos(page)).toHaveCount(7 - i));
    await expect.poll(naLista).toBe(false);
  });

  test("com uma janela aberta, a pilha ainda rola", async ({ page }) => {
    await abrir(page, 300);
    await criar(page, ...Array<string>(8).fill("Erro"));
    await terminar(page);
    await page.getByRole("navigation", { name: "Principal" }).getByRole("link", { name: "Camadas" }).evaluate(el => (el as HTMLElement).click());
    await page.getByRole("navigation", { name: "Principal" }).getByRole("link", { name: "Dialog" }).evaluate(el => (el as HTMLElement).click());
    await page.getByRole("button", { name: "Abrir janela" }).evaluate(el => (el as HTMLElement).click());
    await expect(page.getByRole("dialog")).toBeAttached();
    await avisos(page).last().hover();
    await page.mouse.wheel(0, -120);
    await expect.poll(() => page.locator("[data-toast-list]").evaluate(el => el.scrollHeight - el.clientHeight - el.scrollTop)).toBeGreaterThan(50);
  });

  for (const reducedMotion of ["no-preference", "reduce"] as const) test(`aviso novo sob o mouse parado: o clique não desfaz o registro vizinho (movimento: ${reducedMotion})`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion });
    await page.setViewportSize({ width: 1000, height: 800 });
    await page.goto("/componentes/toast");
    // O exemplo carrega depois da página, e estes testes agem direto no DOM.
    await expect(page.locator("main .palco button").first()).toBeVisible();
    await lento(page, reducedMotion === "reduce" ? ["spring", "spring-slow"] : []);
    await criar(page, "Arquivar conversa", "Arquivar conversa", "Arquivar conversa");
    await terminar(page);
    const caixa = (await avisos(page).nth(1).getByRole("button", { name: "Desfazer" }).boundingBox())!, x = caixa.x + 10, y = caixa.y + 8;
    await page.mouse.move(x, y);
    // Tudo na página, para o clique chegar logo depois da mudança, como na mão de uma pessoa.
    const clique = (criarOutro: boolean) => page.evaluate(async ([x, y, criarOutro]) => {
      const nova = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      const antes = document.elementFromPoint(x as number, y as number)!.closest("li");
      if (criarOutro) [...document.querySelectorAll<HTMLElement>("main button")].find(b => b.textContent === "Arquivar conversa")!.click();
      await nova();
      document.getAnimations().forEach(a => { try { a.finish(); } catch { /* o giro não termina */ } });
      const alvo = document.elementFromPoint(x as number, y as number)!;
      alvo.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1, clientX: x as number, clientY: y as number }));
      await nova();
      return alvo.closest("li") !== antes;
    }, [x, y, criarOutro]);
    expect(await clique(true)).toBe(true);
    await expect(page.getByText("Conversa de volta à fila")).toHaveCount(0);
    // O clique seguinte vale.
    await clique(false);
    await expect(page.locator("li").getByText("Conversa de volta à fila")).toHaveCount(1);
  });

  test("arrasto curto volta de onde o dedo soltou; arrasto longo sai da tela", async ({ page }) => {
    await abrir(page);
    await criar(page, "Erro");
    await terminar(page);
    const aviso = avisos(page).first(), x = () => aviso.evaluate(el => el.getBoundingClientRect().x), inicial = await x(), caixa = (await aviso.boundingBox())!;
    const arrastar = async (px: number) => {
      await page.mouse.move(caixa.x + 60, caixa.y + 10);
      await page.mouse.down();
      await page.mouse.move(caixa.x + 60 + px / 2, caixa.y + 10);
      await page.mouse.move(caixa.x + 60 + px, caixa.y + 10);
      expect(Math.abs(await x() - inicial - px)).toBeLessThanOrEqual(2);
      await page.mouse.up();
      expect(Math.abs(await x() - inicial - px)).toBeLessThanOrEqual(2);
    };
    await arrastar(60);
    await expect(aviso).toHaveAttribute("data-state", "open");
    await terminar(page);
    expect(await x()).toBeCloseTo(inicial, 0);
    await arrastar(100);
    await expect(aviso).toHaveAttribute("data-state", "closed");
    await instante(page, 170);
    expect(await x()).toBeGreaterThan(980);
    await terminar(page);
    await expect(aviso).toHaveCount(0);
  });

  test("arrasto que começa em Desfazer não desfaz", async ({ page }) => {
    await abrir(page);
    await criar(page, "Arquivar conversa");
    await terminar(page);
    const caixa = (await avisos(page).getByRole("button", { name: "Desfazer" }).boundingBox())!;
    await page.mouse.move(caixa.x + 5, caixa.y + 5);
    await page.mouse.down();
    await page.mouse.move(caixa.x + 30, caixa.y + 5);
    await page.mouse.move(caixa.x + 60, caixa.y + 5);
    await page.mouse.up();
    await assentar(page);
    await expect(avisos(page)).toHaveCount(1);
    await expect(avisos(page)).toHaveAttribute("data-state", "open");
  });

  test("duplo clique em fechar um aviso não aciona a página atrás dele", async ({ page }) => {
    await abrir(page);
    await criar(page, "Erro");
    await terminar(page);
    await page.evaluate(() => { (window as unknown as { cliques: number }).cliques = 0; document.addEventListener("click", e => { if (!(e.target as Element).closest("[data-toast-list]")) (window as unknown as { cliques: number }).cliques++; }); });
    const caixa = (await avisos(page).getByRole("button", { name: "Fechar" }).boundingBox())!;
    await page.mouse.dblclick(caixa.x + 12, caixa.y + 12, { delay: 30 });
    await expect(avisos(page)).toHaveAttribute("data-state", "closed");
    expect(await page.evaluate(() => (window as unknown as { cliques: number }).cliques)).toBe(0);
  });

  test("movimento reduzido: entra e sai sem deslocar; a página embaixo da pilha continua clicável", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 1000, height: 800 });
    await page.goto("/componentes/toast");
    // O exemplo carrega depois da página, e estes testes agem direto no DOM.
    await expect(page.locator("main .palco button").first()).toBeVisible();
    await lento(page, ["spring", "spring-slow"]);
    await criar(page, "Erro");
    const aviso = avisos(page).first(), parado = /^(none|matrix\(1, 0, 0, 1, 0, 0\))$/;
    await instante(page, 40);
    await expect(aviso).toHaveCSS("transform", parado);
    expect(Number(await aviso.evaluate(el => getComputedStyle(el).opacity))).toBeLessThan(0.99);
    await terminar(page);
    await criar(page, "Fechar avisos");
    await instante(page, 40);
    await expect(aviso).toHaveCSS("transform", parado);
    expect(await page.evaluate(() => Boolean(document.elementFromPoint(900, 400)?.closest("[data-toast-list]")))).toBe(false);
  });
});
