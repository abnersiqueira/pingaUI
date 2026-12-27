import { expect, test, type Locator, type Page } from "@playwright/test";

const url = "/telas/atendimento";
const erros: string[] = [];
// Em toda situação, com falha simulada ou não: nenhum erro no console.
test.beforeEach(async ({ page }) => {
  erros.length = 0;
  // Este aviso só adia uma medida para o quadro seguinte. Vem do Button e da lista virtual; dos três motores, só o WebKit o conta como erro da página.
  page.on("pageerror", e => { if (!e.message.startsWith("ResizeObserver loop")) erros.push(e.message); });
  page.on("console", m => { if (m.type() === "error") erros.push(m.text()); });
  await page.setViewportSize({ width: 1440, height: 900 });
});
test.afterEach(() => { expect(erros).toEqual([]); });

const conversa = (page: Page) => page.getByRole("region", { name: /^Conversa com/ });
const mensagens = (page: Page) => conversa(page).getByRole("group", { name: "Mensagens" });
const fila = (page: Page) => page.getByRole("region", { name: "Fila de conversas" });
const campo = (page: Page) => conversa(page).getByRole("textbox", { name: "Mensagem", exact: true }).last();
const escolher = (page: Page, empresa: string) => fila(page).getByRole("link", { name: empresa }).click();
const irPara = (page: Page, area: string) => page.getByRole("navigation", { name: "Áreas" }).getByRole("link", { name: new RegExp(`^${area}`) }).click();
/** Escolhe a situação antes de abrir a conversa, em uma área em que nada está em andamento. */
const comSituacao = async (page: Page, nome: string, hash = "#painel") => {
  await page.goto(url + hash);
  await page.getByRole("button", { name: "Simular" }).click();
  await page.getByRole("radio", { name: new RegExp(`^${nome}`) }).check({ force: true });
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
};
/** O pedido recusa o clique de quem não teve tempo de ver o botão parado: espera como uma pessoa. */
const clicarFirme = async (botao: Locator) => { await botao.scrollIntoViewIfNeeded(); await botao.page().waitForTimeout(600); await botao.click(); };

test("percurso: a IA consulta, responde com fontes e pede aprovação; a pessoa ajusta, aprova, assume, anexa e escreve", async ({ page }) => {
  await page.goto(url);
  await expect(page).toHaveURL(/#atendimento\/aurora$/);
  const c = conversa(page), m = mensagens(page);
  await expect(m).toContainText("Acho que a mensalidade de dezembro ficou para trás");
  await expect(m.getByText("Consultou cobranças")).toBeVisible();
  const aprovar = m.getByRole("button", { name: "Enviar lembrete" });
  await expect(aprovar).toBeVisible({ timeout: 15_000 });
  await expect(fila(page).getByRole("listitem").filter({ hasText: "Padaria Aurora" })).toContainText("Espera aprovação");

  await m.getByRole("button", { name: /^2, fonte/ }).first().click();
  await expect(page.getByRole("dialog")).toContainText("vale até 15 dias depois do vencimento");
  await page.keyboard.press("Escape");

  await m.getByRole("textbox", { name: "Mensagem" }).fill("Ana, segue o boleto com desconto.");
  await clicarFirme(aprovar);
  await expect(m.getByText(/^Aprovada por/)).toBeVisible();
  // Nem com o foco no botão dá para desfazer o que já saiu.
  const desfazer = m.getByRole("button", { name: /^Desfazer/ });
  await desfazer.focus();
  await expect(m).toContainText("Lembrete enviado para Ana Souza", { timeout: 10_000 });
  await expect(desfazer).toHaveCount(0);

  await c.getByRole("button", { name: "Assumir conversa" }).click();
  await expect(campo(page)).toBeFocused();
  await expect(m).toContainText("Lia Moraes assumiu a conversa");
  await c.locator("input[type=file]").setInputFiles({ name: "boleto.pdf", mimeType: "application/pdf", buffer: Buffer.alloc(24_000) });
  await expect(c.getByText("1 anexo", { exact: true })).toBeVisible();
  await campo(page).fill("Oi, Ana! Aqui é a Lia.");
  await page.keyboard.press("Enter");
  const enviada = m.getByRole("listitem").filter({ hasText: "Oi, Ana! Aqui é a Lia." });
  await expect(enviada).toContainText("boleto.pdf");
  await expect(campo(page)).toHaveValue("");
  await expect(m).toContainText("Perfeito, muito obrigado!", { timeout: 8000 });

  await c.getByRole("button", { name: "Nota interna", exact: true }).click();
  await c.getByRole("textbox", { name: "Nota interna" }).fill("Cliente boa pagadora.");
  await c.getByRole("button", { name: "Salvar nota" }).click();
  await expect(m.getByRole("listitem").filter({ hasText: "Cliente boa pagadora." })).toContainText("Nota interna");
});

test("desfazer a aprovação antes do prazo não envia o lembrete", async ({ page }) => {
  await page.goto(url);
  const m = mensagens(page), aprovar = m.getByRole("button", { name: "Enviar lembrete" });
  await expect(aprovar).toBeVisible({ timeout: 15_000 });
  await clicarFirme(aprovar);
  await clicarFirme(m.getByRole("button", { name: /^Desfazer/ }));
  await expect(m.getByText(/^Desfeita/)).toBeVisible();
  await page.waitForTimeout(6500);
  await expect(m).not.toContainText("Lembrete enviado");
});

test("só teclado: escolher na fila, ler, aprovar, assumir, escrever e enviar", async ({ page, browserName }) => {
  // No Safari, o Tab só passa por links com Option.
  const tab = browserName === "webkit" ? "Alt+Tab" : "Tab";
  const ate = async (nome: RegExp, limite = 45) => {
    for (let i = 0; i < limite; i++) {
      await page.keyboard.press(tab);
      const atual = await page.evaluate(() => { const el = document.activeElement as HTMLElement; return el.getAttribute("aria-label") ?? el.textContent ?? ""; });
      expect(await page.evaluate(() => document.activeElement === document.body && document.hasFocus()), "o foco não cai na página").toBe(false);
      if (nome.test(atual)) return i + 1;
    }
    throw new Error(`Não cheguei a ${nome} em ${limite} Tabs`);
  };
  await page.goto(`${url}#atendimento/norte`);
  await expect(mensagens(page)).toContainText("Marcos");
  await page.getByRole("searchbox", { name: "Buscar conversa" }).focus();
  await page.keyboard.type("aurora");
  await ate(/^Padaria Aurora$/);
  await page.keyboard.press("Enter");
  // A leitura continua daqui: sem passar pelo resto da fila.
  await expect(page.getByRole("heading", { name: "Ana Souza", exact: true }).first()).toBeFocused();
  const m = mensagens(page), aprovar = m.getByRole("button", { name: "Enviar lembrete" });
  await expect(aprovar).toBeVisible({ timeout: 15_000 });
  await ate(/^Mensagens$/);
  const topo = () => m.evaluate(el => el.scrollTop), fim = await topo();
  await page.keyboard.press("PageUp");
  await expect.poll(topo).toBeLessThan(fim);
  await ate(/^Enviar lembrete$/);
  await page.keyboard.press("Enter");
  await expect(m.getByText(/^Aprovada por/)).toBeVisible();
  await ate(/^Assumir conversa$/);
  await page.keyboard.press("Enter");
  await expect(campo(page)).toBeFocused();
  await page.keyboard.type("Oi, Ana!");
  await page.keyboard.press("Enter");
  await expect(m.getByRole("listitem").filter({ hasText: "Oi, Ana!" }).last()).toBeVisible();
  await expect(campo(page)).toBeFocused();
});

test("parar mantém o texto que chegou, e tentar de novo termina a resposta", async ({ page }) => {
  await page.goto(`${url}#atendimento/bompao`);
  const m = mensagens(page), c = conversa(page);
  await expect(m).toContainText("Que notícia boa", { timeout: 10_000 });
  await c.getByRole("button", { name: "Parar resposta" }).click();
  await expect(m).toContainText("Você interrompeu a resposta.");
  await expect(m).toContainText("Que notícia boa");
  await expect(c.getByRole("button", { name: "Parar resposta" })).toHaveCount(0);
  await m.getByRole("button", { name: "Tentar de novo" }).click();
  await expect(m).toContainText("enquanto a rede toda estiver no contrato.", { timeout: 20_000 });
});

test("trocar de conversa durante a resposta: nada passa para a outra, e a primeira termina sozinha", async ({ page }) => {
  await page.goto(`${url}#atendimento/bompao`);
  await expect(mensagens(page)).toContainText("Que notícia boa", { timeout: 10_000 });
  await escolher(page, "Autopeças Norte");
  const m = mensagens(page);
  await expect(m).toContainText("Consegue me ligar depois das 16h?");
  await campo(page).fill("Rascunho do Marcos");
  for (let i = 0; i < 8; i++) {
    await expect(m).not.toContainText(/notícia boa|Plano Rede|implantação/);
    await expect(conversa(page).getByRole("button", { name: "Parar resposta" })).toHaveCount(0);
    await page.waitForTimeout(250);
  }
  await escolher(page, "Rede Bom Pão");
  await expect(m).toContainText("enquanto a rede toda estiver no contrato.", { timeout: 20_000 });
  await expect(m).not.toContainText("Marcos");
  await conversa(page).getByRole("button", { name: "Assumir conversa" }).click();
  await expect(campo(page)).toHaveValue("");
  await escolher(page, "Autopeças Norte");
  await expect(campo(page)).toHaveValue("Rascunho do Marcos");
});

test("um anúncio só por resposta: a conversa é a única voz", async ({ page }) => {
  await page.addInitScript(() => {
    const falas: string[] = [];
    Object.assign(window, { falas });
    new MutationObserver(mudancas => {
      const regioes = new Set(mudancas.map(m => (m.target instanceof Element ? m.target : m.target.parentElement)?.closest("[role=status], [role=alert], [role=log], [aria-live]:not([aria-live=off])")));
      for (const r of regioes) if (r?.textContent?.trim()) falas.push(r.textContent.trim());
    }).observe(document, { childList: true, subtree: true, characterData: true });
  });
  await page.goto(`${url}#atendimento/aurora`);
  await expect(mensagens(page).getByRole("button", { name: "Enviar lembrete" })).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(600);
  const falas = await page.evaluate(() => (window as unknown as { falas: string[] }).falas);
  expect(falas.filter(f => /Respondendo/.test(f))).toHaveLength(1);
  expect(falas.filter(f => /Esperando sua aprovação|2\.480|Resposta pronta/.test(f))).toHaveLength(1);
  // A pergunta do cliente, o começo da resposta e a resposta. Mais nada.
  expect(falas).toHaveLength(3);
});

test.describe("situações simuladas", () => {
  test("falha ao enviar: a mensagem, a aprovação e o negócio dizem o que houve e não perdem nada", async ({ page }) => {
    await comSituacao(page, "Falha ao enviar");
    await irPara(page, "Atendimento");
    await escolher(page, "Autopeças Norte");
    await campo(page).fill("Ligo às 16h.");
    await page.keyboard.press("Enter");
    const aviso = conversa(page).getByRole("alert");
    await expect(aviso).toContainText("A mensagem não foi enviada");
    await expect(campo(page)).toHaveValue("Ligo às 16h.");
    await aviso.getByRole("button", { name: "Tentar de novo" }).click();
    await expect(mensagens(page)).toContainText("Ligo às 16h.");
    await expect(campo(page)).toHaveValue("");

    await escolher(page, "Clínica Vértice");
    const m = mensagens(page), aprovar = m.getByRole("button", { name: "Aprovar desconto" });
    await expect(aprovar).toBeVisible();
    await clicarFirme(aprovar);
    await expect(m.getByRole("alert")).toBeVisible();
    await expect(m.getByText(/^Aprovada por/)).toHaveCount(0);
    await clicarFirme(aprovar);
    await expect(m.getByText(/^Aprovada por/)).toBeVisible();

    await irPara(page, "Negócios");
    await page.getByRole("button", { name: "Mover para Proposta" }).click();
    await expect(page.getByRole("region", { name: /^Qualificação,/ })).toContainText("Rede Bom Pão");
    await expect(page.getByRole("button", { name: "Tentar de novo" })).toBeVisible();
    await page.getByRole("button", { name: "Tentar de novo" }).click();
    await expect(page.getByRole("region", { name: /^Proposta,/ })).toContainText("Rede Bom Pão");
  });

  test("a conexão cai no meio: o texto fica, e tentar de novo continua de onde parou", async ({ page }) => {
    await comSituacao(page, "Conexão cai na resposta");
    await irPara(page, "Atendimento");
    await escolher(page, "Rede Bom Pão");
    const m = mensagens(page);
    await expect(m).toContainText("A resposta parou no meio.", { timeout: 15_000 });
    await expect(m).toContainText("Que notícia boa");
    await m.getByRole("button", { name: "Tentar de novo" }).click();
    await expect(m).toContainText("Que notícia boa");
    await expect(m).toContainText("enquanto a rede toda estiver no contrato.", { timeout: 15_000 });
    await expect(m.getByText("Consultou a tabela de preços")).toHaveCount(1);
  });

  test("a ferramenta não responde: a etapa diz isso, e a segunda tentativa responde", async ({ page }) => {
    await comSituacao(page, "Ferramenta não responde");
    await irPara(page, "Atendimento");
    await escolher(page, "Padaria Aurora");
    const m = mensagens(page);
    await expect(m.getByText("Consultando cobranças")).toBeVisible();
    await expect(m).toContainText("Sem resposta", { timeout: 12_000 });
    await expect(m).toContainText("A resposta falhou.");
    await m.getByRole("button", { name: "Tentar de novo" }).click();
    await expect(m.getByRole("button", { name: "Enviar lembrete" })).toBeVisible({ timeout: 15_000 });
  });

  test("a aprovação vence: o pedido fecha e não dá mais para aprovar", async ({ page }) => {
    await comSituacao(page, "Aprovação que vence");
    await irPara(page, "Atendimento");
    await escolher(page, "Clínica Vértice");
    const m = mensagens(page);
    await expect(m.getByRole("button", { name: "Aprovar desconto" })).toBeVisible();
    await expect(m).toContainText("O prazo venceu sem decisão", { timeout: 12_000 });
    await expect(m.getByRole("button", { name: "Aprovar desconto" })).toHaveCount(0);
    await expect(fila(page).getByRole("listitem").filter({ hasText: "Clínica Vértice" })).toContainText("Com a IA");
  });
});

test("a fila filtra por situação e por busca, e diz quando o que se procura está em outra situação", async ({ page }) => {
  await page.goto(`${url}#atendimento/norte`);
  const nomes = fila(page).getByRole("link");
  await expect(nomes).toHaveCount(9);
  await fila(page).getByText("Esperam você", { exact: true }).click();
  await expect(nomes).toHaveText(["Colégio Horizonte", "Mercado Boa Praça", "Academia Vento Sul", "Clínica Vértice", "Autopeças Norte"]);
  await page.getByRole("searchbox", { name: "Buscar conversa" }).fill("oticas");
  await expect(nomes).toHaveCount(0);
  await expect(fila(page)).toContainText("Há 1 em outra situação.");
  await fila(page).getByText("Resolvidas", { exact: true }).click();
  await expect(nomes).toHaveText(["Óticas Visão"]);
});

test("negócios: aceitar a sugestão, desfazer, e os mesmos dados na planilha e na ficha do cliente", async ({ page }) => {
  await page.goto(`${url}#negocios`);
  const proposta = page.getByRole("region", { name: /^Proposta,/ }), qualificacao = page.getByRole("region", { name: /^Qualificação,/ });
  await page.getByRole("button", { name: "Mover para Proposta" }).click();
  await expect(proposta).toContainText("Rede Bom Pão");
  await page.getByRole("button", { name: /^Desfazer/ }).click();
  await expect(qualificacao).toContainText("Rede Bom Pão");
  await expect(qualificacao).toContainText("R$ 32.200");

  await page.getByText("Planilha", { exact: true }).click();
  const linha = page.getByRole("row").filter({ hasText: "Rede Bom Pão" });
  await expect(linha).toContainText("Qualificação");
  await linha.getByRole("gridcell", { name: /18\.400/ }).click();
  await page.keyboard.type("20000");
  await page.keyboard.press("Enter");
  await expect(linha).toContainText("20.000");
  await expect(page.getByText("R$ 192.560")).toBeVisible();
  await page.getByText("Quadro", { exact: true }).click();
  await expect(qualificacao).toContainText("R$ 33.800");
  await irPara(page, "Atendimento");
  await escolher(page, "Rede Bom Pão");
  await expect(page.getByRole("region", { name: "Cliente", exact: true })).toContainText("R$ 20.000");
});

test("personalizar muda a marca, a forma e o tema da tela inteira, inclusive do que abre por cima", async ({ page }) => {
  const ler = () => page.evaluate(() => {
    const visiveis = [...document.querySelectorAll<HTMLElement>("body *")].filter(el => el.checkVisibility()).map(el => getComputedStyle(el));
    return { cantos: visiveis.map(s => s.borderTopLeftRadius).filter(c => c !== "0px" && !c.includes("%") && Number.parseFloat(c) >= 4), cores: [...new Set(visiveis.flatMap(s => [s.backgroundColor, s.color, s.fill, s.stroke]))] };
  });
  const azul = "rgb(32, 103, 218)", vinho = "rgb(143, 29, 63)";
  await page.goto(`${url}#atendimento/vertice`);
  await expect(mensagens(page).getByRole("button", { name: "Aprovar desconto" })).toBeVisible();
  expect((await ler()).cores.includes(azul)).toBe(true);
  await page.getByRole("button", { name: "Personalizar" }).click();
  const fundo = () => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--g-bg").trim()), escuro = await fundo();
  await page.getByLabel("Cor da sua marca").fill("#8f1d3f");
  await page.getByRole("dialog").getByText("Reta", { exact: true }).click();
  await page.getByRole("dialog").getByText("Claro", { exact: true }).click();
  await expect.poll(fundo).not.toBe(escuro);
  for (const area of ["Atendimento", "Negócios", "Operação", "Painel"]) {
    await irPara(page, area);
    await page.waitForTimeout(1200);
    const { cantos, cores } = await ler();
    // Sobram só círculos e traços finos.
    expect(cantos, area).toEqual([]);
    expect(cores.includes(azul), area).toBe(false);
    expect(cores.includes(vinho), area).toBe(true);
  }
});

test.describe("360 px", () => {
  const semRolar = (page: Page) => page.evaluate(() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - innerWidth);

  test("uma área por vez, com volta, e nada rola de lado", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto(url);
    await expect(fila(page)).toBeVisible();
    await expect(conversa(page)).toHaveCount(0);
    expect(await semRolar(page)).toBeLessThanOrEqual(0);
    await escolher(page, "Padaria Aurora");
    await expect(fila(page)).toBeHidden();
    await expect(mensagens(page).getByRole("button", { name: "Enviar lembrete" })).toBeVisible({ timeout: 15_000 });
    expect(await semRolar(page)).toBeLessThanOrEqual(0);
    // Nada passa da borda, fora do que rola por conta própria.
    expect(await conversa(page).evaluate(raiz => [...raiz.querySelectorAll<HTMLElement>("button, textarea, p, a")].filter(el => el.checkVisibility() && !el.closest("table, [role=region] table") && el.getBoundingClientRect().right > innerWidth + 1).map(el => el.outerHTML.slice(0, 100)))).toEqual([]);
    await conversa(page).getByRole("button", { name: "Dados do cliente" }).click();
    const cliente = page.getByRole("region", { name: "Cliente", exact: true });
    await expect(cliente.getByRole("heading", { name: "Ana Souza", exact: true })).toBeFocused();
    await expect(conversa(page)).toBeHidden();
    expect(await semRolar(page)).toBeLessThanOrEqual(0);
    await cliente.getByRole("button", { name: "Voltar à conversa" }).click();
    await expect(conversa(page).getByRole("button", { name: "Dados do cliente" })).toBeFocused();
    // A conversa volta no fim, onde estava.
    await expect(mensagens(page).getByRole("button", { name: "Enviar lembrete" })).toBeInViewport();
    await page.goBack();
    await expect(cliente).toBeVisible();
    await page.goForward();
    await conversa(page).getByRole("link", { name: "Voltar à fila" }).click();
    await expect(fila(page)).toBeVisible();
    await expect(fila(page).getByRole("link", { name: "Padaria Aurora" })).toBeFocused();
    for (const area of ["Negócios", "Operação", "Painel"]) {
      await page.getByRole("button", { name: "Abrir menu" }).click();
      await page.getByRole("dialog", { name: "Áreas" }).getByRole("link", { name: area }).click();
      await expect(page.getByRole("heading", { level: 1, name: area })).toBeVisible();
      await page.waitForTimeout(900);
      expect(await semRolar(page), area).toBeLessThanOrEqual(0);
    }
    await expect(page.getByRole("button", { name: "Personalizar" })).toBeVisible();
  });

  test("com o teclado aberto, a conversa cabe no que sobra: a última mensagem e o botão de enviar continuam à vista", async ({ browser, browserName }) => {
    test.skip(browserName === "firefox", "o Firefox do Playwright não imita celular");
    const contexto = await browser.newContext({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true }), page = await contexto.newPage();
    // O teclado de verdade só existe no aparelho: aqui, a área visível encolhe como ele faz.
    await page.addInitScript(() => {
      const v = Object.assign(new EventTarget(), { offsetTop: 0, offsetLeft: 0, height: innerHeight, width: innerWidth, scale: 1 });
      Object.defineProperty(window, "visualViewport", { configurable: true, value: v });
      Object.assign(window, { teclado: (h: number) => { v.height = innerHeight - h; v.dispatchEvent(new Event("resize")); } });
    });
    const teclado = (h: number) => page.evaluate(h => (window as unknown as { teclado: (h: number) => void }).teclado(h), h);
    await page.goto(`${url}#atendimento/norte`);
    await campo(page).tap();
    await teclado(320);
    const enviar = conversa(page).getByRole("button", { name: "Enviar mensagem" }), ultima = mensagens(page).getByText("Consegue me ligar depois das 16h?");
    const fundo = async (l: typeof enviar) => { const c = (await l.boundingBox())!; return c.y + c.height; };
    await expect.poll(() => fundo(enviar)).toBeLessThanOrEqual(420);
    // Colado no teclado, e não flutuando mais acima: as duas correções de altura não se somam.
    await expect.poll(() => fundo(enviar)).toBeGreaterThan(380);
    await expect.poll(async () => (await fundo(ultima)) <= (await campo(page).boundingBox())!.y).toBe(true);
    expect((await ultima.boundingBox())!.y).toBeGreaterThan(50);
    await teclado(0);
    await expect.poll(() => fundo(enviar)).toBeGreaterThan(690);
    await contexto.close();
  });
});

test("a vitrine leva à tela, e a tela volta à vitrine", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("navigation", { name: "Telas" }).getByRole("link", { name: "Tela de atendimento" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Atendimento" })).toBeVisible();
  // O início ainda baixava os exemplos quando a pessoa saiu, e o WebKit conta o download cancelado como erro da página que ficou para trás.
  erros.length = 0;
  await page.getByRole("link", { name: "Voltar à vitrine" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Componentes" })).toBeVisible();
});
