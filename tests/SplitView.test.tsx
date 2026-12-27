import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef, StrictMode, useEffect, useRef, useState, type RefObject } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Dialog, SplitView, type SplitViewControls, type SplitViewProps } from "../src";
import { provarContrato } from "./apoio-contrato";

// Para o jsdom, todos os cliques caem no mesmo ponto, e a guarda do clique duplo comeria o segundo. Ela é provada no navegador.
vi.mock("../src/pecas/duploClique", () => ({ guardarDuploClique: () => {} }));

/** O jsdom não mede nada: aqui o teste diz a largura do contêiner. */
let largura = 1200;
class Regua {
  static todas = new Set<Regua>();
  constructor(readonly avisar: () => void) {}
  observe() { Regua.todas.add(this); }
  unobserve() {}
  disconnect() { Regua.todas.delete(this); }
}
const redimensionar = (px: number) => { largura = px; act(() => Regua.todas.forEach(r => r.avisar())); };

const montagens = vi.fn();
const Ficha = () => { useEffect(() => { montagens(); }, []); return <input aria-label="Nome" />; };
const pedidos = ["1040", "1041", "1042"];

function Tela({ sujo = false, controles, ...props }: Partial<SplitViewProps> & { sujo?: boolean; controles?: RefObject<SplitViewControls | null> }) {
  const [id, setId] = useState<string | null>(null), proprio = useRef<SplitViewControls>(null), c = controles ?? proprio;
  return (
    <>
      <button onClick={() => setId("novo")}>Novo</button>
      <SplitView data-testid="raiz" controls={c} open={id !== null} onOpenChange={aberta => { if (!aberta) setId(null); }} unsaved={sujo}
        inspectorLabel={`Pedido ${id}`} inspector={id && <Ficha key={id} />} {...props}>
        <input aria-label="Filtrar" />
        {pedidos.map(p => <button key={p} onClick={async () => { if (await c.current!.confirmLeave()) setId(p); }}>{`Abrir ${p}`}</button>)}
      </SplitView>
    </>
  );
}
const raiz = () => screen.getByTestId("raiz");
const painel = () => screen.queryByRole("region");
const abrir = async (n = "1041") => { await userEvent.click(screen.getByRole("button", { name: `Abrir ${n}` })); };

describe("SplitView", () => {
  beforeEach(() => {
    largura = 1200; Regua.todas.clear(); montagens.mockClear();
    vi.stubGlobal("ResizeObserver", Regua);
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockImplementation(() => largura);
  });
  afterEach(() => vi.unstubAllGlobals());

  provarContrato("SplitView", extras => (
    <SplitView open onOpenChange={() => {}} inspectorLabel="Pedido" inspector="ficha" actions="a" footer="f" {...extras}>lista</SplitView>
  ), ["list", "inspector", "header", "title", "body", "footer"]);

  it("a largura do contêiner escolhe o modo, nas fronteiras certas", () => {
    render(<Tela />);
    for (const [px, modo] of [[960, "column"], [959, "drawer"], [600, "drawer"], [599, "full"], [390, "full"], [800, "drawer"], [1200, "column"]] as const) {
      redimensionar(px);
      expect(raiz(), String(px)).toHaveAttribute("data-mode", modo);
    }
  });

  it("breakpoints muda as fronteiras", () => {
    largura = 720;
    render(<Tela breakpoints={{ column: 700, drawer: 400 }} />);
    expect(raiz()).toHaveAttribute("data-mode", "column");
    redimensionar(399);
    expect(raiz()).toHaveAttribute("data-mode", "full");
  });

  it("não pisca: a barra de rolagem que some por causa da troca não desfaz a troca", () => {
    render(<Tela />);
    redimensionar(958);
    redimensionar(975);
    expect(raiz()).toHaveAttribute("data-mode", "drawer");
    redimensionar(990);
    expect(raiz()).toHaveAttribute("data-mode", "column");
  });

  it("escondido, com largura zero, o modo fica", () => {
    render(<Tela />);
    redimensionar(700);
    redimensionar(0);
    expect(raiz()).toHaveAttribute("data-mode", "drawer");
  });

  it("mudar de modo não remonta o inspetor: texto, foco e nó continuam", async () => {
    render(<StrictMode><Tela /></StrictMode>);
    await abrir();
    const campo = screen.getByLabelText("Nome");
    await userEvent.type(campo, "rascunho");
    montagens.mockClear();
    for (const px of [800, 390, 800, 1200, 390, 1200]) {
      redimensionar(px);
      expect(screen.getByLabelText("Nome")).toBe(campo);
      expect(campo).toHaveValue("rascunho");
      expect(campo).toHaveFocus();
    }
    expect(montagens).not.toHaveBeenCalled();
  });

  it("o botão de fechar é o mesmo que o de voltar: o foco nele sobrevive à troca de modo", async () => {
    render(<Tela />);
    await abrir();
    const fechar = screen.getByRole("button", { name: "Fechar" });
    fechar.focus();
    redimensionar(390);
    expect(screen.getByRole("button", { name: "Voltar" })).toBe(fechar);
    expect(fechar).toHaveFocus();
  });

  it("coluna e gaveta: o foco fica na lista, e o leitor de tela sabe o que abriu", async () => {
    render(<Tela />);
    const aviso = screen.getByRole("status");
    expect(aviso).toBeEmptyDOMElement();
    await abrir();
    expect(screen.getByRole("button", { name: "Abrir 1041" })).toHaveFocus();
    expect(painel()).toHaveAccessibleName("Pedido 1041");
    expect(screen.getByRole("status")).toBe(aviso);
    expect(aviso).toHaveTextContent("Pedido 1041 aberto ao lado");
  });

  it("gaveta não prende o foco: Tab entra e sai dela, e a lista continua viva", async () => {
    largura = 800;
    render(<><Tela /><button>depois</button></>);
    await abrir("1042");
    expect(screen.getByRole("group", { name: "Lista" })).not.toHaveAttribute("inert");
    await userEvent.tab();
    expect(screen.getByRole("button", { name: "Fechar" })).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByLabelText("Nome")).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole("button", { name: "depois" })).toHaveFocus();
  });

  it("tela cheia: a lista sai do caminho, o foco entra e volta à linha de origem", async () => {
    largura = 390;
    render(<Tela />);
    await abrir();
    expect(painel()).toHaveFocus();
    expect(screen.getByRole("group", { name: "Lista", hidden: true })).toHaveAttribute("inert");
    await userEvent.click(screen.getByRole("button", { name: "Voltar" }));
    expect(screen.getByRole("button", { name: "Abrir 1041" })).toHaveFocus();
    expect(painel()).toBeNull();
  });

  it("estreitar até a tela cheia com o foco na lista leva o foco para dentro", async () => {
    render(<Tela />);
    await abrir();
    redimensionar(390);
    expect(painel()).toHaveFocus();
  });

  it("a linha de origem sumiu: o foco vai para a lista, nunca para o body", async () => {
    const Some = () => {
      const [id, setId] = useState<number | null>(null), [tem, setTem] = useState(true);
      return (
        <SplitView open={id !== null} onOpenChange={() => setId(null)} inspectorLabel="Pedido" inspector={<button onClick={() => { setTem(false); setId(null); }}>Excluir</button>}>
          {tem ? <button onClick={() => setId(1)}>linha</button> : null}
        </SplitView>
      );
    };
    render(<Some />);
    await userEvent.click(screen.getByRole("button", { name: "linha" }));
    await userEvent.click(screen.getByRole("button", { name: "Excluir" }));
    expect(screen.getByRole("group", { name: "Lista" })).toHaveFocus();
  });

  it("aberto por um botão de fora, o foco volta a ele", async () => {
    render(<Tela />);
    await userEvent.click(screen.getByRole("button", { name: "Novo" }));
    await userEvent.click(screen.getByLabelText("Nome"));
    await userEvent.click(screen.getByRole("button", { name: "Fechar" }));
    expect(screen.getByRole("button", { name: "Novo" })).toHaveFocus();
  });

  it("F6 alterna as áreas e lembra o último controle de cada uma", async () => {
    render(<Tela />);
    await abrir();
    await userEvent.keyboard("{F6}");
    expect(painel()).toHaveFocus();
    await userEvent.click(screen.getByLabelText("Nome"));
    await userEvent.keyboard("{F6}");
    expect(screen.getByRole("button", { name: "Abrir 1041" })).toHaveFocus();
    await userEvent.keyboard("{F6}");
    expect(screen.getByLabelText("Nome")).toHaveFocus();
  });

  it("Esc fecha a gaveta e a tela cheia, nunca a coluna nem de dentro de um campo da lista", async () => {
    render(<Tela />);
    await abrir();
    await userEvent.keyboard("{Escape}");
    expect(painel()).not.toBeNull();
    redimensionar(800);
    screen.getByLabelText("Filtrar").focus();
    await userEvent.keyboard("{Escape}");
    expect(painel()).not.toBeNull();
    screen.getByLabelText("Nome").focus();
    await userEvent.keyboard("{Escape}");
    expect(painel()).toBeNull();
    expect(screen.getByRole("button", { name: "Abrir 1041" })).toHaveFocus();
  });

  it("Esc de uma janela aberta de dentro do inspetor fecha só a janela", async () => {
    largura = 800;
    const ComJanela = () => { const [j, setJ] = useState(false); return <><button onClick={() => setJ(true)}>Ver nota</button><Dialog open={j} onOpenChange={setJ} title="Nota">oi</Dialog></>; };
    render(<Tela inspector={<ComJanela />} />);
    await abrir();
    await userEvent.click(screen.getByRole("button", { name: "Ver nota" }));
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    expect(raiz().querySelector("section")).not.toBeNull();
    expect(raiz().querySelector("section")).toHaveAttribute("data-state", "open");
  });

  it("não salvo: fechar pergunta, com o foco em continuar; Esc desiste; descartar fecha", async () => {
    render(<Tela sujo />);
    await abrir();
    screen.getByLabelText("Nome").focus();
    await userEvent.click(screen.getByRole("button", { name: "Fechar" }));
    const pergunta = screen.getByRole("group", { name: "Descartar as alterações?" });
    expect(within(pergunta).getByRole("button", { name: "Continuar editando" })).toHaveFocus();
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("group", { name: "Descartar as alterações?" })).toBeNull();
    expect(screen.getByRole("button", { name: "Fechar" })).toHaveFocus();
    await userEvent.click(screen.getByRole("button", { name: "Fechar" }));
    await userEvent.click(screen.getByRole("button", { name: "Descartar" }));
    expect(painel()).toBeNull();
    expect(screen.getByRole("button", { name: "Abrir 1041" })).toHaveFocus();
  });

  it("não salvo: trocar de item espera a resposta, e a segunda troca cancela a primeira", async () => {
    render(<Tela sujo />);
    await abrir("1040");
    await abrir("1041");
    expect(painel()).toHaveAccessibleName("Pedido 1040");
    await abrir("1042");
    await userEvent.click(screen.getByRole("button", { name: "Descartar" }));
    expect(painel()).toHaveAccessibleName("Pedido 1042");
    expect(screen.getByRole("button", { name: "Abrir 1042" })).toHaveFocus();
  });

  it("salvar com a pergunta aberta tira a pergunta e segue para onde a pessoa ia", async () => {
    const controles = createRef<SplitViewControls>();
    const { rerender } = render(<Tela sujo controles={controles} />);
    await abrir();
    let resposta: boolean | undefined;
    act(() => { void controles.current!.confirmLeave().then(r => { resposta = r; }); });
    expect(screen.getByRole("button", { name: "Descartar" })).toBeInTheDocument();
    rerender(<Tela controles={controles} />);
    await act(async () => {});
    expect(screen.queryByRole("button", { name: "Descartar" })).toBeNull();
    expect(resposta).toBe(true);
    expect(document.body).not.toHaveFocus();
  });

  it("fechar por fora com a pergunta aberta responde não", async () => {
    const controles = createRef<SplitViewControls>(), ver = (open: boolean) => <SplitView controls={controles} unsaved open={open} onOpenChange={() => {}} inspectorLabel="Pedido" inspector="ficha">lista</SplitView>;
    const { rerender } = render(ver(true));
    let resposta: boolean | undefined;
    act(() => { void controles.current!.confirmLeave().then(r => { resposta = r; }); });
    rerender(ver(false));
    await act(async () => {});
    expect(resposta).toBe(false);
  });

  it("já aberta em tela cheia ao carregar: não toma o foco de quem está lendo a página", () => {
    largura = 390;
    render(<SplitView open onOpenChange={() => {}} inspectorLabel="Pedido" inspector="ficha">lista</SplitView>);
    expect(document.body).toHaveFocus();
    redimensionar(1200);
    redimensionar(390);
    expect(document.body).toHaveFocus();
  });

  it("divisor: o limite anunciado é o que cabe em 60% do contêiner", async () => {
    largura = 700;
    const mudou = vi.fn();
    render(<SplitView open onOpenChange={() => {}} inspectorLabel="Pedido" inspector="ficha" breakpoints={{ column: 600, drawer: 400 }} onWidthChange={mudou}>lista</SplitView>);
    const divisor = screen.getByRole("separator");
    expect(divisor).toHaveAttribute("aria-valuemax", "420");
    divisor.focus();
    await userEvent.keyboard("{End}");
    expect(mudou).toHaveBeenLastCalledWith(420);
    expect(divisor).toHaveAttribute("aria-valuenow", "420");
    redimensionar(620);
    expect(divisor).toHaveAttribute("aria-valuenow", "372");
  });

  it("confirmLeave sem alterações, ou fechado, responde sim na hora", async () => {
    const controles = createRef<SplitViewControls>();
    render(<Tela sujo controles={controles} />);
    await expect(controles.current!.confirmLeave()).resolves.toBe(true);
  });

  it("controls.focus leva a cada área", async () => {
    const controles = createRef<SplitViewControls>();
    render(<Tela controles={controles} />);
    await abrir();
    act(() => controles.current!.focus("inspector"));
    expect(painel()).toHaveFocus();
    act(() => controles.current!.focus("list"));
    expect(screen.getByRole("button", { name: "Abrir 1041" })).toHaveFocus();
  });

  it("nada escolhido: o lugar fica na coluna, e some na gaveta e na tela cheia", () => {
    render(<Tela placeholder="Escolha um pedido" />);
    expect(screen.getByText("Escolha um pedido")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Fechar" })).toBeNull();
    redimensionar(800);
    expect(screen.queryByText("Escolha um pedido")).toBeNull();
    redimensionar(1200);
    expect(screen.getByText("Escolha um pedido")).toBeInTheDocument();
  });

  it("divisor: setas, Shift, Home, End e duplo clique, dentro dos limites; avisa no fim", async () => {
    const mudou = vi.fn();
    largura = 0;
    render(<SplitView open onOpenChange={() => {}} inspectorLabel="Pedido" inspector="ficha" onWidthChange={mudou}>lista</SplitView>);
    const divisor = screen.getByRole("separator");
    expect(divisor).toHaveAttribute("aria-valuenow", "360");
    expect(divisor).toHaveAttribute("aria-controls", painel()!.id);
    divisor.focus();
    await userEvent.keyboard("{ArrowLeft}");
    expect(mudou).toHaveBeenLastCalledWith(376);
    await userEvent.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(mudou).toHaveBeenLastCalledWith(312);
    await userEvent.keyboard("{Home}");
    expect(divisor).toHaveAttribute("aria-valuenow", "280");
    await userEvent.keyboard("{End}");
    expect(divisor).toHaveAttribute("aria-valuenow", "480");
    fireEvent.doubleClick(divisor);
    expect(mudou).toHaveBeenLastCalledWith(360);
  });

  it("largura controlada só muda por fora", async () => {
    render(<SplitView open onOpenChange={() => {}} inspectorLabel="Pedido" inspector="ficha" width={300}>lista</SplitView>);
    screen.getByRole("separator").focus();
    await userEvent.keyboard("{ArrowLeft}");
    expect(screen.getByRole("separator")).toHaveAttribute("aria-valuenow", "300");
  });

  it("textos trocáveis, e no servidor o inspetor aberto já vai no HTML", () => {
    const tela = <SplitView open onOpenChange={() => {}} inspectorLabel="Order" inspector="ficha" labels={{ list: "Orders", close: "Close", opened: n => `${n} open` }}>lista</SplitView>;
    expect(renderToString(tela)).toContain("ficha");
    render(tela);
    expect(screen.getByRole("group", { name: "Orders" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Close" })).toBeInTheDocument();
  });
});
