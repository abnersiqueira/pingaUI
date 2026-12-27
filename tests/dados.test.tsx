import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Avatar, AvatarGroup, Badge, EmptyState, MetricCard, Skeleton, formatMoney } from "../src";
import { Numero } from "../src/pecas/Numero";

afterEach(() => { vi.unstubAllGlobals(); });

describe("Badge", () => {
  it("o ícone vence o ponto", () => {
    const { container, rerender } = render(<Badge dot>Aberta</Badge>);
    expect(container.querySelector("[class*=dot]")).not.toBeNull();
    rerender(<Badge dot icon={<svg data-testid="i" />}>Aberta</Badge>);
    expect(container.querySelector("[class*=dot]")).toBeNull();
    expect(screen.getByTestId("i")).toBeInTheDocument();
  });
  it("cortada, mostra o texto inteiro sob o mouse; inteira, não", () => {
    const entrou = vi.fn();
    const { container } = render(<Badge onPointerEnter={entrou}>Aguardando retorno do cliente</Badge>);
    const badge = container.firstElementChild!, texto = screen.getByText("Aguardando retorno do cliente");
    fireEvent.pointerEnter(badge);
    expect(badge).not.toHaveAttribute("title");
    Object.defineProperties(texto, { scrollWidth: { value: 200 }, clientWidth: { value: 80 } });
    fireEvent.pointerEnter(badge);
    expect(badge).toHaveAttribute("title", "Aguardando retorno do cliente");
    expect(entrou).toHaveBeenCalledTimes(2);
  });
  it("muda no lugar: só o texto atual fica para o leitor de tela, e o velho sai", async () => {
    const { container, rerender } = render(<Badge tone="info" dot>Aberta</Badge>);
    rerender(<Badge tone="success" dot>Resolvida</Badge>);
    await waitFor(() => expect(container.textContent).toBe("Resolvida"));
  });
  it("remover diz o que remove, e aceita outro nome", () => {
    const tirar = vi.fn(), { rerender } = render(<Badge onRemove={tirar}>VIP</Badge>);
    fireEvent.click(screen.getByRole("button", { name: "Remover VIP" }));
    expect(tirar).toHaveBeenCalledOnce();
    rerender(<Badge onRemove={tirar} removeLabel="Tirar etiqueta"><b>VIP</b></Badge>);
    expect(screen.getByRole("button", { name: "Tirar etiqueta" })).toBeInTheDocument();
  });
});

describe("Avatar", () => {
  const iniciais = (name: string) => { const { container, unmount } = render(<Avatar name={name} />); const texto = container.textContent, icone = container.querySelector("svg") !== null; unmount(); return [texto, icone]; };
  it.each([["Maria da Silva", "MS"], ["Ana", "A"], ["João Pedro dos Santos e Lima", "JL"], ["érica souza", "ÉS"], ["Da Silva", "DS"], ["e\u0301rica", "É"]])("iniciais de %s", (nome, certo) => { expect(iniciais(nome)).toEqual([certo, false]); });
  it.each(["  ", "+55 11 90000-0000"])("sem letras (%j), mostra a pessoa", nome => { expect(iniciais(nome)).toEqual(["", true]); });

  it("diz o nome e a presença, e quem usa pode trocar", () => {
    const { rerender } = render(<Avatar name="Maria da Silva" status="away" />);
    expect(screen.getByRole("img")).toHaveAccessibleName("Maria da Silva, ausente");
    rerender(<Avatar name="Maria" status="away" labels={{ away: "em pausa" }} />);
    expect(screen.getByRole("img")).toHaveAccessibleName("Maria, em pausa");
    rerender(<Avatar name="Maria" status="online" aria-label="online" />);
    expect(screen.getByRole("img")).toHaveAccessibleName("online");
    rerender(<Avatar name="Maria" src={null} aria-hidden="true" />);
    expect(screen.queryByRole("img")).toBeNull();
  });

  const visivel = (c: HTMLElement) => !c.querySelector("[data-off]");
  it("as iniciais ficam até a foto chegar, e voltam se ela falha", () => {
    const { container, rerender } = render(<Avatar name="Ana Souza" src="/a.png" />);
    const foto = () => container.querySelector("img");
    expect([container.textContent, visivel(container)]).toEqual(["AS", true]);
    fireEvent.load(foto()!);
    expect(visivel(container)).toBe(false);
    rerender(<Avatar name="Ana Souza" src="/b.png" />);
    expect(visivel(container)).toBe(true);
    fireEvent.error(foto()!);
    expect([foto(), visivel(container)]).toEqual([null, true]);
    rerender(<Avatar name="Ana Souza" src="/c.png" />);
    expect(foto()).not.toBeNull();
  });
  it.each([[0, false], [40, true]])("foto que terminou antes de o JavaScript chegar, com %i px", (largura, ficou) => {
    vi.spyOn(HTMLImageElement.prototype, "complete", "get").mockReturnValue(true);
    vi.spyOn(HTMLImageElement.prototype, "naturalWidth", "get").mockReturnValue(largura);
    const { container } = render(<Avatar name="Ana" src="/a.png" />);
    expect([container.querySelector("img") !== null, visivel(container)]).toEqual([ficou, !ficou]);
  });
  it("o grupo aceita ausente e foto nula", () => {
    render(<AvatarGroup members={[{ name: "Ana", src: null, status: "away" }]} />);
    expect(screen.getByRole("img")).toHaveAccessibleName("Ana, ausente");
  });
});

describe("Skeleton", () => {
  it("espera sem anunciar, e troca pelo conteúdo", async () => {
    const tela = (loading: boolean) => <Skeleton loading={loading}><button>Abrir</button></Skeleton>;
    const { container, rerender } = render(tela(true));
    expect(screen.queryByRole("status")).toBeNull();
    expect(container.firstElementChild).toHaveAttribute("aria-busy", "true");
    expect(screen.getByText("Carregando…")).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
    rerender(tela(false));
    expect(screen.getByRole("button")).toBeInTheDocument();
    expect(container.firstElementChild).not.toHaveAttribute("aria-busy", "true");
    await waitFor(() => expect(screen.queryByText("Carregando…")).toBeNull());
  });
  it("o foco do conteúdo que sai vai para o contêiner, e o de fora fica onde está", () => {
    const tela = (loading: boolean) => <><input aria-label="busca" /><div data-testid="c"><Skeleton loading={loading}><button>Abrir</button></Skeleton></div></>;
    const { rerender } = render(tela(false));
    act(() => screen.getByRole("button").focus());
    rerender(tela(true));
    expect(screen.getByTestId("c").firstElementChild).toHaveFocus();
    rerender(tela(false));
    act(() => screen.getByRole("button").focus());
    act(() => screen.getByLabelText("busca").focus());
    rerender(tela(true));
    expect(screen.getByLabelText("busca")).toHaveFocus();
  });
  it("sem conteúdo: de 1 a 6 linhas enquanto carrega, e nada depois", () => {
    const { container, rerender } = render(<Skeleton lines={9} />);
    const contar = () => container.querySelectorAll("[class*=_line_]").length;
    expect(contar()).toBe(6);
    rerender(<Skeleton lines={0} />);
    expect(contar()).toBe(1);
    rerender(<Skeleton loading={false} />);
    expect(container).toBeEmptyDOMElement();
  });
  it("carga que vai e volta termina só com o conteúdo", async () => {
    const tela = (loading: boolean) => <Skeleton loading={loading}><button>Abrir</button></Skeleton>;
    const { rerender } = render(tela(true));
    for (const l of [false, true, false, true, false]) rerender(tela(l));
    await waitFor(() => expect(screen.queryByText("Carregando…")).toBeNull());
    expect(screen.getAllByRole("button")).toHaveLength(1);
  });
});

describe("EmptyState", () => {
  it("nível do título, descrição livre e atributos", () => {
    const { container, rerender } = render(<EmptyState title="Nenhum cliente" headingLevel={2} />);
    expect(screen.getByRole("heading", { level: 2, name: "Nenhum cliente" })).toBeInTheDocument();
    expect(container.querySelector("p")).toBeNull();
    rerender(<EmptyState title="x" description={<a href="/a">Importar</a>} id="v" data-x="1" label="Clientes" />);
    expect(screen.getByRole("link", { name: "Importar" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 3 })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Clientes" })).toHaveAttribute("id", "v");
  });
  it("na troca, só o texto atual é lido", () => {
    const { rerender } = render(<EmptyState title="Nada encontrado" description="Mude o filtro" />);
    rerender(<EmptyState title="Nenhum cliente ainda" description="Cadastre o primeiro" />);
    expect(screen.getByRole("heading")).toHaveAccessibleName("Nenhum cliente ainda");
  });
  it("se a ação em foco some, o foco vai para a região", () => {
    const { container, rerender } = render(<EmptyState title="x" action={<button>Limpar</button>} />);
    act(() => screen.getByRole("button").focus());
    rerender(<EmptyState title="x" />);
    expect(container.firstElementChild).toHaveFocus();
  });
  it("o segundo clique de um duplo clique não aciona a ação nova; o do teclado, sim", () => {
    const apagar = vi.fn();
    function Tela() {
      const [limpo, setLimpo] = useState(false);
      return <EmptyState title="x" action={limpo ? <button key="b" onClick={apagar}>Apagar tudo</button> : <button key="a" onClick={() => setLimpo(true)}>Limpar</button>} />;
    }
    render(<Tela />);
    const clicar = (detail: number) => { const b = screen.getByRole("button"), p = { clientX: 5, clientY: 5, detail }; if (detail) fireEvent.pointerDown(b, p); fireEvent.click(b, p); };
    clicar(1);
    clicar(2);
    expect(apagar).not.toHaveBeenCalled();
    clicar(0);
    expect(apagar).toHaveBeenCalledOnce();
  });
});

describe("Numero", () => {
  type Falsa = { onfinish?: () => void; cancel: () => void };
  const animar = () => {
    const feitas: Falsa[] = [];
    Element.prototype.animate = function () { const a: Falsa = { cancel() {} }; feitas.push(a); return a as unknown as Animation; };
    vi.spyOn(window, "getComputedStyle").mockImplementation(() => ({ getPropertyValue: (n: string) => (n.startsWith("--g-ease") ? "linear" : "360ms"), width: "40px", translate: "none", opacity: "1" }) as unknown as CSSStyleDeclaration);
    return feitas;
  };
  afterEach(() => { delete (Element.prototype as Partial<Element>).animate; });
  const lido = (c: HTMLElement) => { const copia = c.cloneNode(true) as HTMLElement; copia.querySelectorAll("[aria-hidden]").forEach(n => n.remove()); return copia.textContent; };

  it("parado, é texto comum; na troca, o texto lido já é o novo, e a camada sai no fim", () => {
    const feitas = animar();
    const { container, rerender } = render(<Numero texto="950" valor={950} />);
    expect([container.textContent, container.querySelector("[aria-hidden]"), feitas.length]).toEqual(["950", null, 0]);
    rerender(<Numero texto="1.950" valor={1950} />);
    expect(lido(container)).toBe("1.950");
    expect(container.querySelectorAll("[aria-hidden]")).toHaveLength(1);
    act(() => feitas.forEach(a => a.onfinish?.()));
    expect([container.textContent, container.querySelector("[aria-hidden]")]).toEqual(["1.950", null]);
  });
  it("só os dígitos diferentes se movem, contados da direita", () => {
    animar();
    const { container, rerender } = render(<Numero texto="1.284" valor={1284} />);
    rerender(<Numero texto="1.294" valor={1294} />);
    expect([...container.querySelectorAll("[data-sai]")].map(n => n.textContent)).toEqual(["8"]);
  });
  it("de 950 para 1.950, nenhum dígito gira: só o milhar aparece", () => {
    animar();
    const { container, rerender } = render(<Numero texto="950" valor={950} />);
    rerender(<Numero texto="1.950" valor={1950} />);
    expect(container.querySelectorAll("[data-sai]")).toHaveLength(0);
  });
  it("três mudanças seguidas, até de formato, terminam no último texto", () => {
    const feitas = animar();
    const { container, rerender } = render(<Numero texto="950" valor={950} />);
    for (const [t, v] of [["1.950", 1950], ["7", 7], ["R$ 1,2 mil", 1200]] as const) rerender(<Numero texto={t} valor={v} />);
    expect(container.querySelectorAll("[aria-hidden]")).toHaveLength(1);
    act(() => feitas.forEach(a => a.onfinish?.()));
    expect(container.textContent).toBe("R$ 1,2 mil");
  });
  it("sem animação no navegador, troca na hora", () => {
    const { container, rerender } = render(<Numero texto="1" valor={1} />);
    rerender(<Numero texto="2" valor={2} />);
    expect(container.innerHTML).not.toContain("aria-hidden");
    expect(container.textContent).toBe("2");
  });
});

describe("MetricCard", () => {
  const cartao = () => screen.getByRole("group");
  it("número, variação neutra e formato", () => {
    const { rerender } = render(<MetricCard label="Conversas" value={1284} change="+12%" />);
    expect(cartao()).toHaveAccessibleName("Conversas");
    expect(cartao()).toHaveTextContent("1.284");
    expect(screen.getAllByText("+12%")[0]!.closest("[data-tone]")).toHaveAttribute("data-tone", "neutral");
    expect(cartao().querySelector("p")).toBeNull();
    rerender(<MetricCard label="Vendas" value={10} format={formatMoney} suffix=" /mês" key="v" />);
    expect(cartao().textContent).toContain("R$\u00a010,00 /mês");
    rerender(<MetricCard label="x" value={0} key="z" />);
    expect(screen.getByText("0")).toBeInTheDocument();
  });
  it.each([null, undefined, NaN])("sem valor (%s), mostra o traço e diz que não há dados", value => {
    render(<MetricCard label="x" value={value} />);
    expect(screen.getByText("–")).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByText("Sem dados")).toBeInTheDocument();
  });
  it("a seta segue o sinal da variação; o tom só pinta e diz se é bom", () => {
    const seta = () => cartao().querySelector("svg")?.getAttribute("class")?.match(/arrow-(up|down)/)?.[1];
    const { rerender } = render(<MetricCard label="Reclamações" value={3} change="+3" changeTone="danger" />);
    expect(seta()).toBe("up");
    rerender(<MetricCard label="Reclamações" value={3} change="−3" changeTone="success" />);
    expect(seta()).toBe("down");
    expect(cartao()).toHaveTextContent("melhora");
    rerender(<MetricCard label="Reclamações" value={3} change="igual" changeTone="danger" />);
    expect(seta()).toBeUndefined();
  });
  it("o tom vem de quem usa, com ícone e texto", () => {
    const { rerender } = render(<MetricCard label="Cancelamentos" value={3} change="+12%" changeTone="danger" />);
    expect(screen.getByText("piora")).toBeInTheDocument();
    expect(screen.getAllByText("+12%")[0]!.closest("[data-tone]")).toHaveAttribute("data-tone", "danger");
    rerender(<MetricCard label="Vendas" value={3} change="+12%" changeTone="success" />);
    expect(screen.getByText("melhora")).toBeInTheDocument();
  });
  it("carga, atualização e falhas", () => {
    const { rerender } = render(<MetricCard label="x" value={undefined} loading />);
    const regiao = screen.getByRole("status");
    expect(cartao()).toHaveAttribute("aria-busy", "true");
    expect(cartao()).toHaveTextContent("Carregando…");
    rerender(<MetricCard label="x" value={5} loading context="hoje" />);
    expect(cartao()).toHaveAttribute("data-state", "refreshing");
    expect(screen.getByText("5")).toBeInTheDocument();
    rerender(<MetricCard label="x" value={undefined} error="e" onRetry={() => {}} />);
    expect(screen.getByRole("button")).toHaveAccessibleName("Tentar de novo: x");
    expect(regiao).toHaveTextContent("x: Não foi possível carregar.");
    rerender(<MetricCard label="x" value={undefined} error="e" />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(regiao).toHaveTextContent("x: Não foi possível carregar. Tente de novo em instantes.");
    rerender(<MetricCard label="x" value={5} error="e" context="hoje" onRetry={() => {}} />);
    expect(screen.getByText("5")).toBeInTheDocument();
    expect(screen.queryByText("hoje")).toBeNull();
    expect(regiao).toHaveTextContent("x: Não foi possível atualizar.");
    expect(screen.getByRole("status")).toBe(regiao);
    rerender(<MetricCard label="x" value={5} />);
    expect(regiao).toBeEmptyDOMElement();
  });
  it.each([undefined, 5])("tentar de novo com valor %s: o botão some e o foco fica no cartão", valor => {
    function Tela() { const [falhou, setFalhou] = useState(true); return <MetricCard label="x" value={valor} error={falhou ? "e" : undefined} loading={!falhou} onRetry={() => setFalhou(false)} />; }
    render(<Tela />);
    act(() => screen.getByRole("button").focus());
    fireEvent.click(screen.getByRole("button"));
    expect(cartao()).toHaveFocus();
  });
});
