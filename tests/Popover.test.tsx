import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode, useEffect, useRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { Dialog, Popover, PopoverContent, PopoverTrigger, type PopoverContentProps } from "../src";

const montou = vi.fn();
function Rascunho() {
  useEffect(() => { montou(); }, []);
  return <input aria-label="Desconto" />;
}
function Calculadora({ nome = "Calcular", open, ...props }: Partial<PopoverContentProps> & { nome?: string; open?: boolean }) {
  return (
    <Popover open={open}>
      <PopoverTrigger>{nome}</PopoverTrigger>
      <PopoverContent pinnable heading={`Painel ${nome}`} {...props}><Rascunho /></PopoverContent>
    </Popover>
  );
}
/** Pelo teclado: no jsdom todo clique cai em 0,0, e a guarda do duplo clique ignoraria o seguinte. */
const acionar = async (botao: HTMLElement) => { act(() => botao.focus()); await userEvent.keyboard("{Enter}"); };
const painel = (nome = "Calcular") => screen.getByRole("dialog", { name: `Painel ${nome}` });
async function fixar(nome = "Calcular") {
  await acionar(screen.getByRole("button", { name: nome }));
  await acionar(await screen.findByRole("button", { name: "Fixar na página" }));
  // O Radix só ouve cliques fora depois de um tempo zero.
  await act(() => new Promise(r => setTimeout(r)));
}

describe("Popover sem pinnable", () => {
  it("continua igual: sem cabeçalho, de vidro, e Esc fecha com o foco em qualquer lugar", async () => {
    render(<><input aria-label="Página" /><Popover><PopoverTrigger>Abrir</PopoverTrigger><PopoverContent aria-label="Resumo"><p>Texto</p></PopoverContent></Popover></>);
    await userEvent.click(screen.getByText("Abrir"));
    const caixa = screen.getByRole("dialog", { name: "Resumo" });
    expect(caixa.innerHTML).toBe("<p>Texto</p>");
    expect(caixa).toHaveAttribute("data-weight", "regular");
    fireEvent.keyDown(document.body, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(screen.getByText("Abrir")).toHaveFocus();
  });
});

describe("Popover pinnable", () => {
  it("o foco entra no primeiro campo, e não no cabeçalho", async () => {
    render(<Calculadora />);
    await acionar(screen.getByText("Calcular"));
    expect(screen.getByLabelText("Desconto")).toHaveFocus();
  });

  it("fixar não remonta o conteúdo, tira o vidro e leva o foco para a alça", async () => {
    const onPinnedChange = vi.fn();
    render(<Calculadora onPinnedChange={onPinnedChange} />);
    await acionar(screen.getByText("Calcular"));
    const botao = await screen.findByRole("button", { name: "Fixar na página" }), caixa = painel(), campo = screen.getByLabelText("Desconto");
    await userEvent.type(campo, "12");
    montou.mockClear();
    await acionar(botao);
    expect(painel()).toBe(caixa);
    expect(screen.getByLabelText("Desconto")).toBe(campo);
    expect(campo).toHaveValue("12");
    expect(montou).not.toHaveBeenCalled();
    expect(caixa.parentElement).toHaveAttribute("data-material", "solid");
    expect(onPinnedChange.mock.calls).toEqual([[true]]);
    expect(screen.queryByRole("button", { name: "Fixar na página" })).toBeNull();
    expect(screen.getByRole("button", { name: "Mover com as setas" })).toHaveFocus();
  });

  it("fixado, clicar e focar fora não fecham", async () => {
    render(<><button>Página</button><Calculadora /></>);
    await fixar();
    await userEvent.click(screen.getByText("Página"));
    expect(screen.getByText("Página")).toHaveFocus();
    expect(painel()).toHaveAttribute("data-state", "open");
  });

  it("Esc na página não fecha o painel nem se gasta nele; com o foco dentro, fecha e devolve o foco", async () => {
    const ouvir = vi.fn((e: KeyboardEvent) => e.defaultPrevented);
    document.addEventListener("keydown", ouvir);
    render(<><button>Página</button><Calculadora /></>);
    await fixar();
    await userEvent.click(screen.getByText("Página"));
    for (let i = 0; i < 2; i++) await userEvent.keyboard("{Escape}");
    expect(painel()).toHaveAttribute("data-state", "open");
    expect(ouvir.mock.calls.map(([e], i) => [e.key, ouvir.mock.results[i]!.value]).filter(([tecla]) => tecla === "Escape")).toEqual([["Escape", false], ["Escape", false]]);
    document.removeEventListener("keydown", ouvir);
    screen.getByLabelText("Desconto").focus();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(screen.getByText("Calcular")).toHaveFocus());
  });

  it("Esc que um campo de dentro já usou não fecha", async () => {
    render(<Popover><PopoverTrigger>Abrir</PopoverTrigger><PopoverContent pinnable heading="Busca"><input aria-label="Busca" onKeyDown={e => { if (e.key === "Escape") e.preventDefault(); }} /></PopoverContent></Popover>);
    await fixar("Abrir");
    screen.getByRole("textbox").focus();
    await userEvent.keyboard("{Escape}");
    expect(screen.getByRole("dialog")).toHaveAttribute("data-state", "open");
  });

  it("dentro de uma janela, Esc no resto dela fecha a janela, e não o painel", async () => {
    const onOpenChange = vi.fn();
    render(<Dialog open title="Editar" onOpenChange={onOpenChange}><input aria-label="nome" /><Calculadora /></Dialog>);
    await fixar();
    screen.getByLabelText("nome").focus();
    await userEvent.keyboard("{Escape}");
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(painel()).toHaveAttribute("data-state", "open");
  });

  it("fechar pelo x devolve o foco sem puxá-lo de quem já está em outro lugar", async () => {
    render(<><input aria-label="Página" /><Calculadora /></>);
    await fixar();
    await acionar(screen.getByRole("button", { name: "Fechar" }));
    await waitFor(() => expect(screen.getByText("Calcular")).toHaveFocus());
    await fixar();
    fireEvent.click(screen.getByRole("button", { name: "Fechar" }));
    screen.getByLabelText("Página").focus();
    await act(() => new Promise(r => setTimeout(r, 20)));
    expect(screen.getByLabelText("Página")).toHaveFocus();
  });

  it("se o botão que abriu saiu da página, o foco vai para o contêiner mais próximo", async () => {
    function Tela() {
      const [some, setSome] = useState(false);
      return <div tabIndex={-1} data-testid="lista"><Popover>{some ? null : <p><PopoverTrigger>Abrir</PopoverTrigger></p>}<PopoverContent pinnable heading="Nota"><button onClick={() => setSome(true)}>Sumir</button></PopoverContent></Popover></div>;
    }
    render(<Tela />);
    await fixar("Abrir");
    await acionar(screen.getByText("Sumir"));
    await acionar(screen.getByRole("button", { name: "Fechar" }));
    await waitFor(() => expect(screen.getByTestId("lista")).toHaveFocus());
  });

  it("o botão que abriu leva ao painel fixado, em vez de jogar fora o que está nele", async () => {
    render(<Calculadora />);
    await fixar();
    await userEvent.type(screen.getByLabelText("Desconto"), "7");
    screen.getByText("Calcular").focus();
    await userEvent.keyboard("{Enter}");
    expect(painel()).toHaveFocus();
    expect(screen.getByLabelText("Desconto")).toHaveValue("7");
  });

  it("Tab sai do painel fixado, em vez de dar a volta", async () => {
    render(<><Calculadora /><button>Depois</button></>);
    await fixar();
    // No jsdom nada tem caixa.
    vi.spyOn(Element.prototype, "getClientRects").mockReturnValue([{}] as unknown as DOMRectList);
    screen.getByRole("button", { name: "Fechar" }).focus();
    await userEvent.tab();
    expect(screen.getByText("Depois")).toHaveFocus();
    screen.getByLabelText("Desconto").focus();
    await userEvent.tab({ shift: true });
    expect(screen.getByText("Calcular")).toHaveFocus();
    vi.restoreAllMocks();
  });

  it("um por vez em cada contêiner, sem mexer no foco", async () => {
    function Tela() {
      const a = useRef<HTMLDivElement>(null), b = useRef<HTMLDivElement>(null);
      return <><div ref={a}><Calculadora nome="Um" pinContainer={a} /><Calculadora nome="Dois" pinContainer={a} /></div><div ref={b}><Calculadora nome="Três" pinContainer={b} /></div></>;
    }
    render(<Tela />);
    await fixar("Um");
    await fixar("Três");
    await fixar("Dois");
    await waitFor(() => expect(screen.getAllByRole("dialog")).toHaveLength(2));
    expect(painel("Dois")).toContainElement(document.activeElement as HTMLElement);
    expect(painel("Três")).toBeInTheDocument();
  });

  it("fechado, abre de novo preso ao botão", async () => {
    const onPinnedChange = vi.fn();
    render(<Calculadora onPinnedChange={onPinnedChange} />);
    await fixar();
    await acionar(screen.getByRole("button", { name: "Fechar" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(onPinnedChange.mock.calls).toEqual([[true], [false]]);
    await acionar(screen.getByText("Calcular"));
    expect(painel().parentElement).not.toHaveAttribute("data-material");
    expect(await screen.findByRole("button", { name: "Fixar na página" })).toBeInTheDocument();
  });

  it("controlado de fora: abre já fixado, e só muda quando quem usa muda", async () => {
    const onPinnedChange = vi.fn();
    const { rerender } = render(<StrictMode><Calculadora open pinned onPinnedChange={onPinnedChange} /></StrictMode>);
    expect(await screen.findByRole("dialog", { name: "Painel Calcular" })).toBeInTheDocument();
    expect(painel().parentElement).toHaveAttribute("data-material", "solid");
    expect(onPinnedChange).not.toHaveBeenCalled();
    rerender(<StrictMode><Calculadora open pinned={false} onPinnedChange={onPinnedChange} /></StrictMode>);
    expect(painel().parentElement).not.toHaveAttribute("data-material");
    await acionar(await screen.findByRole("button", { name: "Fixar na página" }));
    expect(onPinnedChange.mock.calls).toEqual([[true]]);
    expect(painel().parentElement).not.toHaveAttribute("data-material");
  });

  it("fixar outro fecha até o que já abriu fixado", async () => {
    render(<><Popover defaultOpen><PopoverTrigger>Um</PopoverTrigger><PopoverContent pinnable pinned heading="Painel um">Um</PopoverContent></Popover><Calculadora nome="Dois" /></>);
    await screen.findByRole("button", { name: "Mover com as setas" });
    await acionar(screen.getByText("Dois"));
    await acionar(await screen.findByRole("button", { name: "Fixar na página" }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Painel um" })).toBeNull());
    expect(screen.getByRole("dialog", { name: "Painel Dois" })).toBeInTheDocument();
  });

  it("aceita ref, classe, estilo, atributos, uma classe por parte e outros textos", async () => {
    const ref = vi.fn();
    render(
      <Popover open>
        <PopoverContent pinnable ref={ref} heading="Título" className="de-fora" style={{ maxWidth: 321 }} data-testid="raiz" classNames={{ header: "parte-h", heading: "parte-t", body: "parte-b" }} labels={{ pin: "Prender", pinHint: "Prender aqui", close: "Sair" }}>oi</PopoverContent>
      </Popover>,
    );
    await screen.findByRole("button", { name: "Sair" });
    const raiz = screen.getByTestId("raiz");
    expect(ref).toHaveBeenCalledWith(raiz);
    expect(raiz).toHaveClass("de-fora");
    expect(raiz).toHaveStyle({ maxWidth: "321px" });
    for (const parte of ["h", "t", "b"]) expect(raiz.querySelector(`.parte-${parte}`), parte).not.toBeNull();
    expect(screen.getByRole("button", { name: "Prender aqui" })).toHaveTextContent("Prender");
    expect(screen.getByRole("button", { name: "Sair" })).toBeInTheDocument();
  });

  it("desenha no servidor", () => {
    expect(renderToString(<Calculadora open pinned />)).toContain("Calcular");
  });
});
