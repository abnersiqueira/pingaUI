import { expect, test, type Locator, type Page } from "@playwright/test";
import { semDesfoque } from "./apoio/desfoque";

const url = "/telas/atendimento";
const erros: string[] = [];
test.beforeEach(async ({ page, browserName }) => {
  erros.length = 0;
  page.on("pageerror", e => { if (!e.message.startsWith("ResizeObserver loop")) erros.push(e.message); });
  page.on("console", m => { if (m.type() === "error") erros.push(m.text()); });
  if (browserName === "webkit") await semDesfoque(page);
  await page.setViewportSize({ width: 1440, height: 900 });
});
test.afterEach(() => { expect(erros).toEqual([]); });

const fila = (page: Page) => page.getByRole("region", { name: "Fila de conversas" });
const linha = (page: Page, empresa: string) => fila(page).getByRole("listitem").filter({ hasText: empresa });
const conversa = (page: Page) => page.getByRole("region", { name: /^Conversa com/ });
const mensagens = (page: Page) => conversa(page).getByRole("group", { name: "Mensagens" });
const campo = (page: Page) => conversa(page).getByRole("textbox", { name: "Mensagem", exact: true }).last();
const modo = (page: Page) => page.getByRole("region", { name: "Modo decisão" });
const atual = (page: Page) => modo(page).getByRole("heading", { level: 3 });
const decidir = (page: Page) => fila(page).getByRole("button", { name: /^Decidir \d/ });
const simular = async (page: Page, nome: string) => {
  await page.getByRole("button", { name: "Simular" }).click();
  await page.getByRole("radio", { name: new RegExp(`^${nome}`) }).check({ force: true });
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
};
/** O tempo de ler o pedido: tecla logo depois da troca ainda era para o anterior. */
const ler = (page: Page) => page.waitForTimeout(650);
const tecla = async (page: Page, t: string) => { await ler(page); await page.keyboard.press(t); };
const clicar = async (botao: Locator) => { await expect(botao).toBeVisible(); await botao.page().waitForTimeout(600); await botao.click(); };
const semRolar = (page: Page) => page.evaluate(() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - innerWidth);

const [estorno, visita, desconto] = ["Estornar R$ 1.560 para Rita Campos", "Remarcar a instalação para quinta, 14h", "Dar 10% de desconto na renovação"].map(t => new RegExp(t.replaceAll("$", "\\$").replaceAll(" ", "\\s")));

test.describe("a fila", () => {
  for (const [largura, altura] of [[1440, 900], [390, 844]] as const) {
    test(`${largura}: quem espera a pessoa vem primeiro, a maior espera no topo, com o motivo escrito, em linhas de 64 px`, async ({ page }) => {
      await page.setViewportSize({ width: largura, height: altura });
      await page.goto(`${url}#atendimento`);
      await expect(fila(page).getByRole("link")).toHaveText(["Colégio Horizonte", "Mercado Boa Praça", "Academia Vento Sul", "Clínica Vértice", "Autopeças Norte", "Rede Bom Pão", "Padaria Aurora", "Grupo Serra Azul", "Hotel Maré Alta"]);
      const motivos: [string, RegExp][] = [["Colégio Horizonte", /Sem ninguém.*há 18 min, 2 mensagens novas/], ["Mercado Boa Praça", /Espera aprovação.*estorno de R\$\s1\.560.*há 14 min/], ["Academia Vento Sul", /Espera aprovação.*visita na quinta, 14h/], ["Clínica Vértice", /Espera aprovação.*10% de desconto/]];
      for (const [empresa, motivo] of motivos) await expect(linha(page, empresa)).toHaveText(motivo);
      const linhas = await page.locator("[data-row-id]").evaluateAll(els => els.map(el => ({ altura: el.getBoundingClientRect().height, cortado: [...el.querySelectorAll("b")].some(b => b.getBoundingClientRect().right > el.getBoundingClientRect().right) })));
      expect(linhas.every(l => l.altura === 64 && !l.cortado), JSON.stringify(linhas)).toBe(true);
      // O motivo do pedido aparece inteiro: é por ele que se escolhe.
      for (const empresa of ["Mercado Boa Praça", "Academia Vento Sul", "Clínica Vértice"]) expect(await linha(page, empresa).locator("[class*=porque]").evaluate(el => { const l = el.parentElement!; return Math.max(l.scrollWidth - l.clientWidth, el.scrollWidth - el.clientWidth); }), empresa).toBeLessThanOrEqual(0);
      expect(await semRolar(page)).toBeLessThanOrEqual(0);
    });
  }

  test("uma parada só do Tab: as setas andam, e espiar não marca como lida", async ({ page }) => {
    await page.goto(`${url}#atendimento/norte`);
    await fila(page).getByRole("link", { name: "Colégio Horizonte" }).focus();
    await page.keyboard.press("ArrowDown");
    await expect(fila(page).getByRole("link", { name: "Mercado Boa Praça" })).toBeFocused();
    expect(await fila(page).locator("[data-row-id] a[tabindex='0']").count()).toBe(1);
    await page.keyboard.press("Space");
    const espiada = page.getByRole("region", { name: "Mercado Boa Praça" });
    await expect(espiada).toContainText("cobraram duas vezes este mês");
    await page.keyboard.press("Escape");
    await expect(espiada).toHaveCount(0);
    await expect(linha(page, "Mercado Boa Praça")).toContainText("1 mensagem nova");
    await expect(page).toHaveURL(/norte$/);
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/praca$/);
    await expect(linha(page, "Mercado Boa Praça")).not.toContainText("mensagem nova");
  });

  test("Alt e as setas passam de conversa em conversa, e o rascunho de cada uma fica", async ({ page }) => {
    await page.goto(`${url}#atendimento/norte`);
    await campo(page).fill("Ligo às 16h.");
    await page.keyboard.press("Alt+ArrowUp");
    await expect(page).toHaveURL(/vertice$/);
    await page.keyboard.press("Alt+ArrowDown");
    await expect(page).toHaveURL(/norte$/);
    await expect(campo(page)).toHaveValue("Ligo às 16h.");
  });
});

test.describe("a composição", () => {
});

test.describe("modo decisão", () => {
  test("só teclado: aprovar, recusar com motivo, pular e desfazer, sem abrir nenhuma conversa", async ({ page }) => {
    await page.goto(`${url}#atendimento/norte`);
    await expect(mensagens(page)).toContainText("Marcos");
    await page.keyboard.press("Alt+a");
    await expect(modo(page)).toBeFocused();
    await expect(atual(page)).toHaveText(estorno!);
    // O mínimo para decidir está à vista, sem abrir a conversa.
    await expect(modo(page)).toContainText("Oi, cobraram duas vezes este mês.");
    await expect(modo(page)).toContainText("Dois pagamentos de R$ 1.560,00 para a mesma fatura, nos dias 5 e 6.");
    await expect(modo(page)).toContainText("O dinheiro sai logo depois.");

    // Risco alto: a tecla só leva ao botão.
    await tecla(page, "a");
    const estornar = modo(page).getByRole("button", { name: /^Estornar/ });
    await expect(estornar).toBeFocused();
    await expect(linha(page, "Mercado Boa Praça")).toContainText("Espera aprovação");
    await tecla(page, "Enter");
    await expect(atual(page)).toHaveText(visita!);
    await expect(linha(page, "Mercado Boa Praça")).toContainText("Com a IA");
    await expect(modo(page).getByText(/^Aprovado: Estornar/).last()).toBeVisible();

    await tecla(page, "r");
    const motivo = modo(page).getByRole("textbox", { name: /Motivo/ });
    await expect(motivo).toBeFocused();
    await page.keyboard.type("Para a paz, prefere sexta");
    await expect(atual(page)).toHaveText(visita!);
    await page.keyboard.press("Control+Enter");
    await expect(atual(page)).toHaveText(desconto!);
    expect(await page.evaluate(() => document.activeElement === document.body)).toBe(false);

    await tecla(page, "z");
    await expect(atual(page)).toHaveText(visita!);
    await expect(linha(page, "Academia Vento Sul")).toContainText("Espera aprovação");
    await tecla(page, "p");
    await expect(atual(page)).toHaveText(desconto!);
    await tecla(page, "a");
    await expect(atual(page)).toHaveText("1 pedido ainda espera");
    await expect(modo(page)).toBeFocused();
    await expect(modo(page).getByRole("listitem").filter({ hasText: "Remarcar" })).toContainText("Ficou para depois");
    await page.keyboard.press("Escape");
    await expect(modo(page)).toHaveCount(0);
    await expect(page).toHaveURL(/norte$/);
    await expect(conversa(page).getByRole("heading", { name: "Marcos Lima" })).toBeFocused();
    // Ninguém abriu a conversa: ela continua como não lida.
    await expect(linha(page, "Mercado Boa Praça")).toContainText("mensagem nova");
  });

  test("entra e sai sem perder o rascunho, o lugar na leitura nem o foco", async ({ page }) => {
    await page.goto(`${url}#atendimento/serra`);
    const m = mensagens(page), topo = () => m.evaluate(el => Math.round(el.scrollTop));
    await expect(m.getByRole("listitem").last()).toBeVisible();
    await expect.poll(topo).toBeGreaterThan(1000);
    await m.focus();
    const fim = await topo();
    // Uma página por vez: com a máquina cheia, o WebKit entrega a rolagem bem depois da tecla.
    await expect.poll(async () => { await page.keyboard.press("PageUp"); await page.waitForTimeout(400); return fim - (await topo()); }).toBeGreaterThan(600);
    let antes = -1, iguais = 0;
    await expect.poll(async () => { const a = antes; antes = await topo(); iguais = a === antes ? iguais + 1 : 0; return iguais; }, { intervals: [200] }).toBeGreaterThan(3);
    // O que a pessoa lia, e não o número da rolagem: as alturas de cima ainda podem estar sendo medidas.
    const lendo = () => m.evaluate(el => { const c = el.getBoundingClientRect(), i = [...el.querySelectorAll("[role=listitem]")].find(li => li.getBoundingClientRect().bottom > c.top + 80)!; return `${Math.round(i.getBoundingClientRect().top - c.top)} ${i.textContent!.slice(0, 60)}`; });
    const lia = await lendo();
    await decidir(page).click();
    await expect(atual(page)).toHaveText(estorno!);
    await expect(m).toBeHidden();
    await tecla(page, "p");
    await expect(atual(page)).toHaveText(visita!);
    await modo(page).getByRole("button", { name: "Sair do modo decisão" }).click();
    await expect(m).toBeVisible();
    expect(await lendo()).toBe(lia);
    await expect(decidir(page)).toBeFocused();

    await page.goto(`${url}#atendimento/norte`);
    await campo(page).fill("Ligo às 16h para o balcão.");
    await campo(page).evaluate((el: HTMLTextAreaElement) => el.setSelectionRange(5, 8));
    await page.keyboard.press("Alt+a");
    await expect(modo(page)).toBeFocused();
    await page.keyboard.press("Alt+a");
    await expect(campo(page)).toBeFocused();
    await expect(campo(page)).toHaveValue("Ligo às 16h para o balcão.");
    expect(await campo(page).evaluate((el: HTMLTextAreaElement) => [el.selectionStart, el.selectionEnd])).toEqual([5, 8]);
  });

  test("tecla repetida ou apressada não decide o pedido seguinte", async ({ page }) => {
    await page.goto(`${url}#atendimento`);
    await decidir(page).click();
    await expect(atual(page)).toHaveText(estorno!);
    await tecla(page, "p");
    await expect(atual(page)).toHaveText(visita!);
    await page.keyboard.press("p");
    await expect(atual(page)).toHaveText(visita!);
    await ler(page);
    // Presa no teclado: só a primeira vale, e o próximo pedido fica como está.
    await page.keyboard.down("a");
    for (let i = 0; i < 12; i++) { await page.waitForTimeout(100); await page.keyboard.down("a"); }
    await page.keyboard.up("a");
    await expect(atual(page)).toHaveText(desconto!);
    await expect(linha(page, "Clínica Vértice")).toContainText("Espera aprovação");
  });

  test("o servidor não responde: o pedido fica na tela, diz o que houve, e a segunda vez vale", async ({ page }) => {
    await page.goto(`${url}#atendimento`);
    await simular(page, "Falha ao enviar");
    await decidir(page).click();
    await expect(atual(page)).toHaveText(estorno!);
    await tecla(page, "p");
    await expect(atual(page)).toHaveText(visita!);
    await tecla(page, "a");
    await expect(modo(page).getByRole("alert")).toBeVisible();
    await expect(atual(page)).toHaveText(visita!);
    await expect(linha(page, "Academia Vento Sul")).toContainText("Espera aprovação");
    await clicar(modo(page).getByRole("button", { name: "Remarcar" }));
    await expect(atual(page)).toHaveText(desconto!);
  });

  test("o prazo vence com o pedido na tela: ele diz isso e não some sozinho", async ({ page }) => {
    await page.goto(`${url}#atendimento`);
    await simular(page, "Aprovação que vence");
    await decidir(page).click();
    await expect(atual(page)).toHaveText(estorno!);
    await expect(modo(page)).toContainText("O prazo venceu sem decisão", { timeout: 12_000 });
    await expect(modo(page).getByRole("button", { name: /^Estornar/ })).toHaveCount(0);
    await clicar(modo(page).getByRole("button", { name: "Ver o próximo" }));
    await expect(atual(page)).toHaveText("Nada mais espera decisão");
  });

  test("o Voltar do navegador sai do modo, e o endereço leva direto a ele", async ({ page }) => {
    await page.goto(`${url}#atendimento/norte`);
    await expect(mensagens(page)).toContainText("Marcos");
    await decidir(page).click();
    await expect(modo(page)).toBeVisible();
    await page.goBack();
    await expect(modo(page)).toHaveCount(0);
    await expect(mensagens(page)).toContainText("Marcos");
    await page.goto(`${url}#atendimento/norte/decidir`);
    await page.reload();
    await expect(atual(page)).toHaveText(estorno!);
    await modo(page).getByRole("button", { name: "Sair do modo decisão" }).click();
    await expect(page).toHaveURL(/norte$/);
  });

  test("390: decide com o polegar; botões de 44 px, à vista, e o risco antes de rolar", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${url}#atendimento`);
    await decidir(page).click();
    await expect(atual(page)).toHaveText(estorno!);
    const aprovar = modo(page).getByRole("button", { name: /^Estornar/ });
    for (const b of [aprovar, modo(page).getByRole("button", { name: "Recusar" }), modo(page).getByRole("button", { name: "Pular" })]) {
      await expect(b).toBeInViewport({ ratio: 1 });
      expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    }
    const barra = (await aprovar.boundingBox())!.y, risco = (await modo(page).getByText("Risco alto", { exact: true }).boundingBox())!;
    expect(risco.y + risco.height).toBeLessThan(barra);
    expect(await semRolar(page)).toBeLessThanOrEqual(0);
    await clicar(aprovar);
    await expect(atual(page)).toHaveText(visita!);
    // De um pedido para o outro, os botões não saem do lugar do polegar, e o de desfazer não aparece embaixo dele.
    const desfazer = modo(page).getByRole("button", { name: /^Desfazer/ });
    await expect.poll(async () => Math.abs((await modo(page).getByRole("button", { name: "Remarcar" }).boundingBox())!.y - barra)).toBeLessThanOrEqual(1);
    const volta = (await desfazer.boundingBox())!;
    expect(volta.height).toBeGreaterThanOrEqual(44);
    expect(volta.y + volta.height).toBeLessThan(barra);
    await clicar(desfazer);
    await expect(atual(page)).toHaveText(estorno!);
    // No menor celular, os botões da recusa cabem em uma linha.
    await page.setViewportSize({ width: 360, height: 740 });
    for (const nome of [null, "Recusar"]) {
      if (nome) await clicar(modo(page).getByRole("button", { name: nome }));
      if (nome) await expect(modo(page).getByRole("textbox", { name: /Motivo/ })).toBeFocused();
      const botoes = await modo(page).locator("[class*=acoes] button:visible").evaluateAll(els => els.map(el => { const r = el.getBoundingClientRect(); return { nome: el.textContent, cabe: r.right <= innerWidth && el.scrollWidth <= el.clientWidth && r.height < 50 }; }));
      expect(botoes.filter(b => !b.cabe)).toEqual([]);
      expect(await semRolar(page)).toBeLessThanOrEqual(0);
    }
  });
});

test.describe("o que foi aprovado fora da vista", () => {
  test("sai na hora certa, e dá para desfazer de outra conversa", async ({ page }) => {
    await page.goto(`${url}#atendimento/vertice`);
    await clicar(mensagens(page).getByRole("button", { name: "Aprovar desconto" }));
    await expect(mensagens(page).getByText(/^Aprovada por/)).toBeVisible();
    await fila(page).getByRole("link", { name: "Autopeças Norte" }).click();
    const atividade = page.locator("[data-placement=bottom-start]");
    await expect(atividade).toContainText("Dar 10% de desconto");
    await atividade.getByRole("button").first().click();
    await atividade.getByRole("button", { name: /^Desfazer/ }).click();
    await expect(linha(page, "Clínica Vértice")).toContainText("Espera aprovação");
    await expect(atividade).not.toContainText("Dar 10% de desconto");
  });

  test("a que falha continua à vista até alguém tentar de novo", async ({ page }) => {
    await page.goto(`${url}#atendimento/vertice`);
    await simular(page, "Ação aprovada que falha");
    await clicar(mensagens(page).getByRole("button", { name: "Aprovar desconto" }));
    await expect(mensagens(page).getByText(/^Aprovada por/)).toBeVisible();
    await fila(page).getByRole("link", { name: "Autopeças Norte" }).click();
    const atividade = page.locator("[data-placement=bottom-start]");
    await expect(atividade).toContainText("Não saiu", { timeout: 12_000 });
    const tentar = atividade.getByRole("button", { name: /^Tentar de novo/ });
    if (!(await tentar.isVisible())) await atividade.getByRole("button").first().click();
    await clicar(tentar);
    await fila(page).getByRole("link", { name: "Clínica Vértice" }).click();
    await expect(mensagens(page)).toContainText("Desconto de 10% aplicado", { timeout: 8000 });
  });
});
