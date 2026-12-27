import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { StrictMode, useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StreamingResponse, type ResponseStatus, type StreamingResponseProps } from "../src";
import { CitacaoContexto } from "../src/ia/citacao";
import { VozContexto } from "../src/ia/voz";
import { criarTexto, maus, pedacos } from "./apoio-markdown";
import { provarContrato } from "./apoio-contrato";

const TUDO = "## Título\n\nTexto com `código` e [link](https://exemplo.com/a) e ![foto](https://cdn.exemplo.com/f.png).\n\n- um\n- [x] dois\n\n> citação\n\n```ts\nconst a = 1;\n```\n\n| A | B |\n|---|---|\n| 1 | 2 |";
const desenhar = (p: Partial<StreamingResponseProps> = {}) => render(<StreamingResponse data-testid="r" content="Olá" {...p} />);
const raiz = () => screen.getByTestId("r");
const voz = () => screen.getByRole("status").textContent;

provarContrato("StreamingResponse", extras => <StreamingResponse content={TUDO} status="interrupted" onRetry={() => {}} imageOrigins={["https://cdn.exemplo.com"]} {...extras} />,
  ["content", "heading", "paragraph", "list", "quote", "code", "table", "link", "image", "notice"]);

describe("o que se lê", () => {
  it("cada parte do markdown vira o elemento certo", () => {
    desenhar({ content: TUDO });
    const r = within(raiz());
    expect(r.getByRole("heading", { name: "Título", level: 4 })).toBeInTheDocument();
    expect(r.getByRole("link", { name: /^link ?\(exemplo.com\)$/ })).toHaveAttribute("href", "https://exemplo.com/a");
    expect(r.getAllByRole("listitem")[1]).toHaveTextContent("Feito: dois");
    expect(r.getAllByRole("columnheader").map(c => c.textContent)).toEqual(["A", "B"]);
    expect(raiz().querySelector("pre")).toHaveTextContent("const a = 1;");
    expect(raiz().querySelector("blockquote")).toHaveTextContent("citação");
    expect(raiz()).not.toHaveAttribute("aria-busy");
  });
  it("o título começa no nível que a página pede", () => {
    desenhar({ content: "# A\n\n###### B", headingLevel: 2 });
    expect(screen.getAllByRole("heading").map(h => h.tagName)).toEqual(["H2", "H6"]);
  });
  it("o domínio aparece ao lado do link, menos quando o texto já é o endereço", () => {
    desenhar({ content: "[https://banco.com.br](https://mal.example/x) https://ok.example/a [ok.example](https://ok.example)" });
    expect(screen.getAllByRole("link").map(a => a.textContent)).toEqual(["https://banco.com.br (mal.example)", "https://ok.example/a", "ok.example"]);
  });
  it("a citação aparece como quem tem as fontes manda; sem fontes, sai o texto", () => {
    const { rerender } = render(<StreamingResponse content="total[1](#fonte-manual)." />);
    expect(screen.getByText("total1.")).toBeInTheDocument();
    rerender(<CitacaoContexto.Provider value={(id, texto) => <button>{`${texto}:${id}`}</button>}><StreamingResponse content="total[1](#fonte-manual)." /></CitacaoContexto.Provider>);
    expect(screen.getByRole("button", { name: "1:manual" })).toBeInTheDocument();
  });
  it("copia o código sem os caracteres invisíveis", async () => {
    const escrever = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", Object.create(navigator, { clipboard: { value: { writeText: escrever } } }));
    desenhar({ content: "```js\nlet a\u202e = 1;\n\tb\n```" });
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: /Copiar código/ })); });
    expect(escrever).toHaveBeenCalledWith("let a = 1;\n\tb");
    vi.unstubAllGlobals();
  });
});

describe("enquanto chega", () => {
  function Chegando({ texto, ...p }: { texto: string } & Partial<StreamingResponseProps>) { return <StreamingResponse data-testid="r" status="running" {...p} content={texto} />; }

  it("sem texto ainda, diz que está preparando", () => {
    desenhar({ content: "", status: "pending" });
    expect(screen.getByText("Preparando a resposta…")).toBeInTheDocument();
    expect(raiz()).toHaveAttribute("aria-busy", "true");
  });
  it("nenhum pedaço mostra marca crua", () => {
    const texto = criarTexto().resposta(500), { rerender } = render(<Chegando texto="" />);
    let t = "";
    for (const p of pedacos(texto)) {
      t += p;
      rerender(<Chegando texto={t} />);
      const copia = raiz().cloneNode(true) as HTMLElement;
      copia.querySelectorAll("pre").forEach(x => x.remove());
      expect(copia.textContent, t.slice(-60)).not.toMatch(/\*\*|~~|`|\]\(|\|/);
    }
  }, 20_000);
  const mudancas = (antes: string, novos: string[], p: Partial<StreamingResponseProps> = {}) => {
    const { rerender } = render(<Chegando texto={antes} {...p} />), alvos = new Set<Node>(), olho = new MutationObserver(() => {});
    olho.observe(raiz(), { subtree: true, childList: true, characterData: true, attributes: true });
    let t = antes;
    for (const n of novos) { t += n; rerender(<Chegando texto={t} {...p} />); }
    for (const m of olho.takeRecords()) alvos.add(m.target);
    return [...alvos].filter(n => n.isConnected);
  };
  it("num parágrafo novo, só ele muda", () => {
    const { resposta } = criarTexto(), alvos = mudancas(`${resposta(2000)}\n\nMais`, [" um", " **pou", "co**", " de texto"]), ultimo = [...raiz().querySelectorAll("p")].at(-1)!;
    expect(ultimo).toHaveTextContent("Mais um pouco de texto");
    expect(alvos.length).toBeGreaterThan(0);
    expect(alvos.every(n => ultimo.contains(n))).toBe(true);
  });
  it("em tabela de 400 linhas, só a última muda", () => {
    const alvos = mudancas(`${criarTexto().tabela(400)}\n| novo | a`, ["berto", " | R$ 1", " | fim"]), ultima = [...raiz().querySelectorAll("tr")].at(-1)!;
    expect(raiz().querySelectorAll("tr")).toHaveLength(402);
    expect(ultima).toHaveTextContent("novoabertoR$ 1fim");
    expect(alvos.every(n => ultima.contains(n))).toBe(true);
  });
  it("em coluna à direita, o valor só aparece inteiro, ou quando a resposta para", () => {
    const content = "| Cliente | Valor |\n|---|--:|\n| Ana | R$ 10 |\n| Bia | R$ 2", ultima = () => [...raiz().querySelectorAll("tr")].at(-1)!;
    const { rerender } = render(<StreamingResponse data-testid="r" status="running" content={content} />);
    expect(ultima()).toHaveTextContent(/^Bia$/);
    rerender(<StreamingResponse data-testid="r" status="running" content={`${content}0 |`} />);
    expect(ultima()).toHaveTextContent("BiaR$ 20");
    rerender(<StreamingResponse data-testid="r" status="interrupted" content={content} />);
    expect(ultima()).toHaveTextContent("BiaR$ 2");
  });
  it("numa resposta longa, um bloco novo não refaz os lotes de antes", () => {
    const alvos = mudancas(Array.from({ length: 65 }, (_, i) => `Parágrafo ${i}.`).join("\n\n"), ["\n\nNovo", " texto"]), ultimo = raiz().querySelector("[data-chegando]")!.lastElementChild!;
    expect(ultimo).toHaveTextContent(/Novo texto$/);
    expect(alvos.length).toBeGreaterThan(0);
    expect(alvos.every(n => ultimo.contains(n))).toBe(true);
  });
  it("em código de 2.000 linhas, só o último pedaço muda", () => {
    const alvos = mudancas(criarTexto().codigo(2000).slice(0, -4), ["\nlet", " x", " = 1"]);
    expect(raiz().querySelector("code")!.textContent).toMatch(/let x = 1$/);
    // O texto que cresce, o pedaço que nasce, o de onde o cursor saiu e quem os segura.
    expect(alvos.length).toBeLessThanOrEqual(4);
  });
  it("classes, textos e origens escritos na hora não redesenham o que já está pronto", () => {
    const renderCode = vi.fn(() => undefined);
    const p = (): Partial<StreamingResponseProps> => ({ renderCode, classNames: { code: "c" }, labels: { copy: "Copiar" }, imageOrigins: ["https://a.b"] });
    const { rerender } = render(<Chegando texto={"```js\na\n```\n\nfim"} {...p()} />);
    const antes = renderCode.mock.calls.length;
    for (let i = 0; i < 5; i++) rerender(<Chegando texto={`${"```js\na\n```\n\nfim"}${" x".repeat(i)}`} {...p()} />);
    expect(renderCode.mock.calls.length).toBe(antes);
  });
});

describe("resposta que não terminou", () => {
  const casos: [ResponseStatus, string, string[]][] = [
    ["interrupted", "A conexão caiu e a resposta ficou incompleta.", ["Continuar", "Tentar de novo"]],
    ["cancelled", "Você interrompeu a resposta.", ["Continuar", "Tentar de novo"]],
    ["truncated", "A resposta atingiu o limite de tamanho.", ["Continuar"]],
    ["error", "Não foi possível concluir a resposta.", ["Tentar de novo"]],
  ];
  it.each(casos)("%s: mantém o parcial, sem marca crua, e mostra a ação certa", (status, texto, botoes) => {
    desenhar({ content: "Começo **do te", status, onRetry: () => {}, onResume: () => {} });
    expect(raiz().querySelector("strong")).toHaveTextContent("do te");
    expect(screen.getByText(texto)).toBeInTheDocument();
    expect(screen.getAllByRole("button").map(b => b.textContent)).toEqual(botoes);
    expect(raiz()).not.toHaveAttribute("aria-busy");
  });
  it("sem o evento, não há botão; truncada sem continuar oferece repetir; o motivo e uma ação a mais aparecem", () => {
    const { rerender } = desenhar({ status: "truncated" });
    expect(screen.queryByRole("button")).toBeNull();
    rerender(<StreamingResponse content="a" status="truncated" onRetry={() => {}} actions={<button>Falar com a equipe</button>} />);
    expect(screen.getAllByRole("button").map(b => b.textContent)).toEqual(["Tentar de novo", "Falar com a equipe"]);
    rerender(<StreamingResponse content="a" status="error" error="O serviço está fora do ar." />);
    expect(screen.getByText("O serviço está fora do ar.")).toBeInTheDocument();
  });
  it("ao tentar de novo, o botão some e o foco fica na resposta", () => {
    function Tela() { const [s, setS] = useState<ResponseStatus>("interrupted"); return <StreamingResponse data-testid="r" content="a" status={s} onResume={() => setS("running")} />; }
    render(<Tela />);
    const botao = screen.getByRole("button", { name: "Continuar" });
    act(() => botao.focus());
    fireEvent.click(botao);
    expect(screen.queryByRole("button")).toBeNull();
    expect(raiz()).toHaveFocus();
  });
});

describe("conteúdo hostil", () => {
  it.each(maus)("%s: não cria elemento perigoso nem busca nada", (_, texto) => {
    for (const status of ["success", "running"] as const) {
      const { container, unmount } = render(<StreamingResponse content={texto} status={status} />);
      expect(container.querySelector("img, script, style, iframe, form, meta, input, object, svg image, a a")).toBeNull();
      for (const el of container.querySelectorAll("*")) for (const a of el.attributes) expect(a.name.startsWith("on") || /^\s*(?:javascript|vbscript|data|blob|file|ms-msdt):|url\(/i.test(a.value), `${a.name}=${a.value}`).toBe(false);
      container.querySelectorAll("a").forEach(a => expect(a).toHaveAttribute("rel", "noopener noreferrer nofollow"));
      unmount();
    }
  });
  it("a imagem só carrega sozinha da origem liberada, letra por letra", () => {
    const content = "![a](https://cdn.exemplo.com/a.png) ![b](https://cdn.exemplo.com.mal.example/b.png) ![c](http://cdn.exemplo.com/c.png)";
    desenhar({ content, imageOrigins: ["https://cdn.exemplo.com"] });
    expect(screen.getAllByRole("img").map(i => i.getAttribute("src"))).toEqual(["https://cdn.exemplo.com/a.png"]);
    expect(screen.getAllByRole("link").map(a => a.textContent)).toEqual(["b (cdn.exemplo.com.mal.example)", "c (cdn.exemplo.com)"]);
  });
  it("com remoteImages=\"ask\", a imagem só vem depois do clique, e o foco não se perde", () => {
    desenhar({ content: "![mapa](https://a.example/m.png)", remoteImages: "ask" });
    expect(document.querySelector("img")).toBeNull();
    const botao = screen.getByRole("button", { name: "Mostrar imagem: mapa (a.example)" });
    act(() => botao.focus());
    fireEvent.click(botao);
    expect(screen.getByRole("img", { name: "mapa" })).toHaveAttribute("referrerpolicy", "no-referrer");
    expect(document.body).not.toHaveFocus();
  });
});

describe("personalizar", () => {
  it("cada tipo de bloco pode ser desenhado por quem usa; undefined mantém o nosso", () => {
    desenhar({
      content: `${TUDO}\n\n\`\`\`mermaid\ngraph\n\`\`\`\n\n[mau](javascript:1)`,
      renderCode: c => c.language === "mermaid" ? <i data-testid="diagrama">{c.code}</i> : undefined,
      renderLink: l => <a data-testid="meu" href={`/sair?para=${l.host}`}>{l.children}</a>,
      renderTable: t => <div data-testid="tabela">{t.header.join()}:{t.rows.join()}{t.children}</div>,
      renderImage: i => <b data-testid="imagem">{i.alt} {i.src}</b>,
    });
    expect(screen.getByTestId("diagrama")).toHaveTextContent("graph");
    expect(raiz().querySelectorAll("pre")).toHaveLength(1);
    expect(screen.getAllByTestId("meu")).toHaveLength(1);
    expect(screen.getByTestId("tabela")).toHaveTextContent("A,B:1,2");
    expect(screen.getByTestId("tabela").querySelector("table")).not.toBeNull();
    expect(screen.getByTestId("imagem")).toHaveTextContent("foto https://cdn.exemplo.com/f.png");
  });
  it("a aparência padrão não tem caixa", () => {
    desenhar();
    expect(raiz().dataset.appearance).toBe("none");
  });
});

describe("leitor de tela", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());
  const ouvir = (passos: [string, ResponseStatus][], embrulho = (x: React.ReactNode) => x) => {
    const ouvidos: string[] = [], tela = ([content, status]: [string, ResponseStatus]) => <StrictMode>{embrulho(<StreamingResponse content={content} status={status} />)}</StrictMode>;
    const { rerender } = render(tela(passos[0]!));
    const anotar = () => { const v = voz(); if (v && ouvidos.at(-1) !== v) ouvidos.push(v); };
    anotar();
    for (const p of passos.slice(1)) { rerender(tela(p)); anotar(); }
    act(() => { vi.runAllTimers(); });
    // O texto falado não fica sobrando na página.
    expect(voz()).toBe("");
    return ouvidos;
  };
  it("ouve que começou e a resposta pronta: dois avisos, por mais pedaços que venham", () => {
    expect(ouvir([["", "pending"], ["O", "running"], ["O **total", "running"], ["O **total** é 5.", "running"], ["O **total** é 5.", "success"]])).toEqual(["Respondendo", "O total é 5."]);
  });
  it("de uma resposta longa, ouve o primeiro parágrafo", () => {
    const longa = `Resumo **curto**.\n\n${"palavra ".repeat(80)}`;
    expect(ouvir([["", "running"], [longa, "success"]])).toEqual(["Respondendo", "Resumo curto. Resposta pronta"]);
  });
  it("não ouve o número das citações no meio da frase", () => {
    expect(ouvir([["", "running"], ["Faltam R$ 5 [1](#fonte-a)[2](#fonte-b). **Hoje [3](#fonte-c)**", "success"]])).toEqual(["Respondendo", "Faltam R$ 5. Hoje"]);
  });
  it("ouve quando a conexão cai", () => expect(ouvir([["a", "running"], ["a", "interrupted"]])).toEqual(["Respondendo", "A conexão caiu e a resposta ficou incompleta."]));
  it("resposta que já aparece pronta não fala", () => expect(ouvir([["a", "success"], ["a b", "success"]])).toEqual([]));
  it("na conversa, o cursor de entre dois blocos some: ali fica o aviso de resposta", () => {
    const solto = render(<StreamingResponse content={"Um parágrafo.\n\n"} status="running" />), pontas = (c: HTMLElement) => c.querySelectorAll("[data-ponta]").length;
    expect(pontas(solto.container)).toBe(1);
    const dentro = (texto: string) => <VozContexto.Provider value><StreamingResponse content={texto} status="running" /></VozContexto.Provider>, conversa = render(dentro("Um parágrafo.\n\n"));
    expect(pontas(conversa.container)).toBe(0);
    conversa.rerender(dentro("Um parágrafo.\n\nOutro"));
    expect(pontas(conversa.container)).toBe(1);
  });
  it("sob quem já anuncia, fica calada", () => expect(ouvir([["a", "running"], ["a", "success"]], x => <VozContexto.Provider value>{x}</VozContexto.Provider>)).toEqual([]));
});

it("servidor e hidratação saem iguais, sem aviso", async () => {
  const erro = vi.spyOn(console, "error").mockImplementation(() => {});
  for (const [content, status] of [[TUDO, "success"], [criarTexto().resposta(300), "running"], ["", "pending"], ["a **b", "interrupted"], ...maus.map(([, t]) => [t, "success"])] as [string, ResponseStatus][]) {
    const tela = <StreamingResponse content={content} status={status} onRetry={() => {}} />, no = document.createElement("div");
    no.innerHTML = renderToString(tela);
    const antes = no.innerHTML;
    document.body.append(no);
    const r = hydrateRoot(no, tela, { onRecoverableError: e => { throw e; } });
    await act(async () => {});
    if (status !== "running" && status !== "pending") expect(no.innerHTML).toBe(antes);
    act(() => r.unmount());
    no.remove();
  }
  expect(erro).not.toHaveBeenCalled();
});

it("tabela de duas colunas de texto cabe no celular; a de muitas colunas rola", () => {
  const minimo = (md: string) => { const { container, unmount } = render(<StreamingResponse content={md} />), v = container.querySelector("table")!.style.minWidth; unmount(); return Number(v.match(/\((\d+)ch/)![1]); };
  expect(minimo("| Situação do cliente hoje | O que fazer agora com ele |\n|---|---|\n| Mensalidade vencida há doze dias | Ligar antes de mandar outra mensagem |")).toBeLessThanOrEqual(24);
  expect(minimo(`|${" Coluna |".repeat(12)}\n|${"---|".repeat(12)}\n|${" valor |".repeat(12)}`)).toBeGreaterThan(70);
});
