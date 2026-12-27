import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { Toolbar, ToolbarButton, ToolbarGroup, ToolbarPanel, ToolbarSeparator, type ToolbarProps } from "../src/componentes/toolbar/Toolbar";
import { ToggleGroup, ToggleGroupItem } from "../src/componentes/toggle-group/toggle-group";
import { DropdownMenu } from "../src/componentes/dropdown-menu/dropdown-menu";
import { Dialog } from "../src/componentes/dialog/Dialog";
import { provarContrato } from "./apoio-contrato";

const nada = () => {};
const Barra = ({ desfazer = nada, semDesfazer, ...props }: Partial<ToolbarProps> & { desfazer?: () => void; semDesfazer?: boolean }) => (
  <>
    <button>antes</button>
    <Toolbar label="Ferramentas" {...props}>
      <ToolbarGroup label="Histórico">
        <ToolbarButton label="Desfazer" icon={<svg />} shortcut="Ctrl+Z" disabled={semDesfazer} onClick={desfazer} />
        <ToolbarButton label="Refazer" icon={<svg />} />
      </ToolbarGroup>
      <ToolbarSeparator />
      <ToggleGroup type="multiple" label="Estilo">
        <ToggleGroupItem value="n" label="Negrito">N</ToggleGroupItem>
        <ToggleGroupItem value="i" label="Itálico">I</ToggleGroupItem>
      </ToggleGroup>
      <DropdownMenu label="Título" items={[{ label: "Título 1" }]} />
      <ToolbarPanel value="buscar" label="Buscar" icon={<svg />}>
        <input aria-label="Buscar no texto" />
        <ToolbarButton label="Próximo" icon={<svg />} />
        <ToolbarPanel value="opcoes" label="Opções da busca" icon={<svg />}><ToolbarButton label="Palavra inteira" icon={<svg />} pressed={false} /></ToolbarPanel>
      </ToolbarPanel>
    </Toolbar>
    <button>depois</button>
  </>
);
const b = (name: string) => screen.getByRole("button", { name });
const parada = () => [...screen.getByRole("toolbar").querySelectorAll<HTMLElement>("button, input")].filter(el => el.tabIndex === 0 && !el.closest("[inert], [data-fora]"));
/** Sem ponto na tela: para o jsdom, todos os cliques de ponteiro caem no mesmo lugar, e a barra ignora o segundo. */
const clicar = (el: HTMLElement) => fireEvent.click(el);

describe("Toolbar", () => {
  provarContrato("Toolbar", extras => (
    <Toolbar label="Barra" {...extras} defaultActivePanel="cor">
      <ToolbarPanel value="cor" label="Cor" icon={<svg />}><ToolbarButton label="Azul" icon={<svg />} /></ToolbarPanel>
    </Toolbar>
  ), ["bar", "more"]);

  it("as partes do painel aceitam classe", async () => {
    render(<Barra defaultActivePanel="buscar" classNames={{ panel: "p", back: "v" }} />);
    expect(await screen.findByRole("group", { name: "Buscar" })).toHaveClass("p");
    expect(b("Voltar")).toHaveClass("v");
  });

  it("um Tab entra, outro sai, também com ToggleGroup e menu dentro; e lembra o último", async () => {
    const pessoa = userEvent.setup();
    render(<Barra />);
    b("antes").focus();
    await pessoa.tab();
    expect(b("Desfazer")).toHaveFocus();
    await pessoa.keyboard("{ArrowRight}{ArrowRight}{ArrowRight}");
    expect(b("Itálico")).toHaveFocus();
    expect(parada()).toEqual([b("Itálico")]);
    await pessoa.tab();
    expect(b("depois")).toHaveFocus();
    await pessoa.tab({ shift: true });
    expect(b("Itálico")).toHaveFocus();
  });

  it("setas dão a volta; Home e End vão às pontas; o menu entra na fila", async () => {
    const pessoa = userEvent.setup();
    render(<Barra />);
    b("Desfazer").focus();
    await pessoa.keyboard("{ArrowLeft}");
    expect(b("Buscar")).toHaveFocus();
    await pessoa.keyboard("{ArrowLeft}");
    expect(b("Título")).toHaveFocus();
    await pessoa.keyboard("{Home}");
    expect(b("Desfazer")).toHaveFocus();
    await pessoa.keyboard("{End}");
    expect(b("Buscar")).toHaveFocus();
  });

  it("na vertical, andam as setas para cima e para baixo, sem abrir o menu", async () => {
    const pessoa = userEvent.setup();
    render(<Barra orientation="vertical" />);
    expect(screen.getByRole("toolbar")).toHaveAttribute("aria-orientation", "vertical");
    b("Itálico").focus();
    await pessoa.keyboard("{ArrowDown}{ArrowDown}");
    expect(b("Buscar")).toHaveFocus();
    expect(screen.queryByRole("menu")).toBeNull();
    await pessoa.keyboard("{ArrowRight}");
    expect(b("Buscar")).toHaveFocus();
  });

  it("presa a um lado, a orientação vem do lado", () => {
    render(<Barra floating placement="left" />);
    expect(screen.getByRole("toolbar")).toHaveAttribute("aria-orientation", "vertical");
  });

  it("ação desligada segue alcançável e não age", async () => {
    const desfazer = vi.fn(), pessoa = userEvent.setup();
    render(<Barra desfazer={desfazer} semDesfazer />);
    b("Desfazer").focus();
    expect(b("Desfazer")).toHaveFocus();
    await pessoa.keyboard("{Enter}");
    await pessoa.click(b("Desfazer"));
    expect(desfazer).not.toHaveBeenCalled();
    expect(b("Desfazer")).toHaveAttribute("aria-disabled", "true");
  });

  it("a ferramenta abre no lugar, com foco no campo; Esc volta um nível por vez e devolve o foco", async () => {
    const mudou = vi.fn(), pessoa = userEvent.setup();
    render(<StrictMode><Barra onActivePanelChange={mudou} /></StrictMode>);
    const abre = b("Buscar");
    clicar(abre);
    expect(mudou).toHaveBeenLastCalledWith("buscar");
    expect(screen.getByRole("textbox")).toHaveFocus();
    expect(abre.closest("[inert]")).not.toBeNull();
    expect(parada()).toEqual([screen.getByRole("textbox")]);
    clicar(b("Opções da busca"));
    expect(mudou).toHaveBeenLastCalledWith("buscar/opcoes");
    expect(b("Palavra inteira")).toHaveFocus();
    await pessoa.keyboard("{Escape}");
    expect(mudou).toHaveBeenLastCalledWith("buscar");
    expect(b("Opções da busca")).toHaveFocus();
    await pessoa.keyboard("{Escape}");
    expect(mudou).toHaveBeenLastCalledWith(null);
    expect(abre).toHaveFocus();
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("dentro de uma janela, Esc fecha uma camada por vez: menu, ferramenta, dica e janela", async () => {
    const fechar = vi.fn(), pessoa = userEvent.setup();
    render(<Dialog open onOpenChange={fechar} title="Editar"><Toolbar label="B"><ToolbarPanel value="t" label="Texto" icon={<svg />}><DropdownMenu label="Fonte" items={[{ label: "Inter" }]} /></ToolbarPanel></Toolbar></Dialog>);
    clicar(b("Texto"));
    await waitFor(() => expect(b("Fonte")).toHaveFocus());
    await pessoa.keyboard("{Enter}");
    expect(await screen.findByRole("menu")).toBeInTheDocument();
    await pessoa.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    expect(b("Voltar").closest("[inert]")).toBeNull();
    await pessoa.keyboard("{Escape}");
    await waitFor(() => expect(b("Texto")).toHaveFocus());
    expect(fechar).not.toHaveBeenCalled();
    // A dica do botão em foco também é uma camada, e sai antes da janela.
    expect(await screen.findByRole("tooltip")).toHaveTextContent("Texto");
    await pessoa.keyboard("{Escape}");
    expect(fechar).not.toHaveBeenCalled();
    await pessoa.keyboard("{Escape}");
    expect(fechar).toHaveBeenCalledWith(false);
  });

  it("Esc fora da barra não é dela", async () => {
    const pessoa = userEvent.setup();
    render(<Barra defaultActivePanel="buscar" />);
    await screen.findByRole("textbox");
    b("depois").focus();
    await pessoa.keyboard("{Escape}");
    expect(screen.getByRole("textbox")).toBeInTheDocument();
  });

  it("o campo não perde as setas: só na ponta do texto o foco anda", async () => {
    const pessoa = userEvent.setup();
    render(<Barra />);
    clicar(b("Buscar"));
    await pessoa.keyboard("oi{ArrowLeft}");
    const campo = screen.getByRole<HTMLInputElement>("textbox");
    expect(campo).toHaveFocus();
    expect(campo.selectionStart).toBe(1);
    await pessoa.keyboard("{Home}");
    expect(campo).toHaveFocus();
    await pessoa.keyboard("{End}{ArrowRight}");
    expect(b("Próximo")).toHaveFocus();
    await pessoa.keyboard("{ArrowLeft}{Home}{ArrowLeft}");
    expect(b("Voltar")).toHaveFocus();
  });

  it("campo que usa todas as setas deixa o Tab ir ao vizinho", async () => {
    const pessoa = userEvent.setup();
    render(<Toolbar label="Zoom"><ToolbarButton label="Menos" icon={<svg />} /><input type="number" aria-label="Zoom" /><ToolbarButton label="Mais zoom" icon={<svg />} /></Toolbar>);
    await pessoa.tab();
    await pessoa.keyboard("{ArrowRight}");
    expect(screen.getByRole("spinbutton")).toHaveFocus();
    await pessoa.keyboard("{ArrowRight}");
    expect(screen.getByRole("spinbutton")).toHaveFocus();
    await pessoa.tab();
    expect(b("Mais zoom")).toHaveFocus();
    expect(parada()).toEqual([b("Mais zoom")]);
  });

  it("o segundo clique de um clique duplo não cai na ação nova que ficou no mesmo ponto", async () => {
    render(<Barra />);
    const ponto = { clientX: 40, clientY: 40, detail: 1 };
    fireEvent.click(b("Buscar"), ponto);
    const voltar = b("Voltar");
    fireEvent.pointerDown(voltar, ponto);
    fireEvent.click(voltar, { ...ponto, detail: 2 });
    expect(screen.getByRole("textbox")).toBeInTheDocument();
  });

  it("Enter segurado abre a ferramenta e não dispara a primeira ação dela", async () => {
    render(<Toolbar label="B"><ToolbarPanel value="a" label="Abrir" icon={<svg />}><ToolbarButton label="Apagar" icon={<svg />} /></ToolbarPanel></Toolbar>);
    fireEvent.click(b("Abrir"));
    await waitFor(() => expect(b("Apagar")).toHaveFocus());
    expect(fireEvent.keyDown(b("Apagar"), { key: "Enter", repeat: true })).toBe(false);
    expect(fireEvent.keyDown(b("Apagar"), { key: "Enter" })).toBe(true);
  });

  it("controlada de fora: abre sem puxar o foco de quem está em outro lugar", async () => {
    function Tela() {
      const [painel, setPainel] = useState<string | null>(null);
      return <><button onClick={() => setPainel("buscar")}>atalho</button><Barra activePanel={painel} onActivePanelChange={setPainel} /></>;
    }
    render(<Tela />);
    b("atalho").focus();
    fireEvent.click(b("atalho"));
    expect(screen.getByRole("textbox")).toBeInTheDocument();
    expect(b("atalho")).toHaveFocus();
  });

  it("se a ferramenta aberta deixa de existir, a barra volta em vez de ficar vazia", async () => {
    const mudou = vi.fn();
    const Tela = ({ tem }: { tem: boolean }) => <Toolbar label="B" onActivePanelChange={mudou}><ToolbarButton label="Mover" icon={<svg />} />{tem ? <ToolbarPanel value="t" label="Texto" icon={<svg />}><ToolbarButton label="Maior" icon={<svg />} /></ToolbarPanel> : null}</Toolbar>;
    const { rerender } = render(<Tela tem />);
    fireEvent.click(b("Texto"));
    rerender(<Tela tem={false} />);
    await waitFor(() => expect(mudou).toHaveBeenLastCalledWith(null));
    expect(b("Mover").closest("[inert]")).toBeNull();
  });

  it("os botões que chegam depois entram na mesma fila", async () => {
    const Tela = ({ n }: { n: number }) => <Toolbar label="B">{Array.from({ length: n }, (_, i) => <ToolbarButton key={i} label={`Ação ${i}`} icon={<svg />} />)}</Toolbar>;
    const { rerender } = render(<Tela n={1} />);
    rerender(<Tela n={3} />);
    await waitFor(() => expect(parada()).toHaveLength(1));
  });
});

describe("Mais", () => {
  /** jsdom não mede: cada grupo tem 100, a área tem `area`. */
  const medir = (area: number) => vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    const width = this.className.includes("regua") ? area : this.dataset.prioridade !== undefined ? 100 : 30;
    return { width, height: 36, top: 0, left: 0, right: width, bottom: 36, x: 0, y: 0, toJSON: nada };
  });
  const Tela = ({ acao = nada }) => (
    <Toolbar label="Editor">
      <ToolbarGroup label="A" priority={2}><ToolbarButton label="Primeira" icon={<svg data-de="primeira" />} /></ToolbarGroup>
      <ToolbarSeparator />
      <ToolbarGroup label="B" priority={0}><ToolbarButton label="Negrito" icon={<svg data-de="negrito" />} pressed onClick={acao} /><ToolbarButton label="Itálico" disabled icon={<svg />} /></ToolbarGroup>
      <ToolbarGroup label="C" priority={1}><ToolbarPanel value="buscar" label="Buscar" icon={<svg />}><input aria-label="Termo" /></ToolbarPanel></ToolbarGroup>
    </Toolbar>
  );
  const fora = () => [...document.querySelectorAll<HTMLElement>("[data-prioridade][data-fora]")].map(g => g.getAttribute("aria-label"));

  it("saem primeiro os de menor prioridade, e o separador que sobraria sozinho", () => {
    medir(500); const { unmount } = render(<Tela />);
    expect(fora()).toEqual([]);
    expect(screen.queryByRole("button", { name: "Mais" })).toBeNull();
    unmount(); medir(270); const segunda = render(<Tela />);
    expect(fora()).toEqual(["B"]);
    segunda.unmount(); medir(160); render(<Tela />);
    expect(fora()).toEqual(["B", "C"]);
    expect(screen.queryByRole("separator")).toBeNull();
  });

  it("o menu traz nome, ícone, situação e o que está desligado, e aciona o botão de verdade", async () => {
    medir(160); const acao = vi.fn(), pessoa = userEvent.setup();
    render(<Tela acao={acao} />);
    await pessoa.click(b("Mais"));
    const menu = await screen.findByRole("menu");
    const negrito = within(menu).getByRole("menuitemcheckbox", { name: "Negrito" });
    expect(negrito).toBeChecked();
    expect(negrito.querySelector("[data-de=negrito]")).not.toBeNull();
    expect(within(menu).getByRole("menuitem", { name: "Itálico" })).toHaveAttribute("aria-disabled", "true");
    await pessoa.click(negrito);
    expect(acao).toHaveBeenCalledOnce();
    await waitFor(() => expect(b("Mais")).toHaveFocus());
  });

  it("ferramenta aberta pelo menu recebe o foco, e Esc o devolve ao Mais", async () => {
    medir(160); const pessoa = userEvent.setup();
    render(<Tela />);
    await pessoa.click(b("Mais"));
    await pessoa.click(await screen.findByRole("menuitem", { name: "Buscar" }));
    await waitFor(() => expect(screen.getByRole("textbox")).toHaveFocus());
    await act(() => pessoa.keyboard("{Escape}"));
    await waitFor(() => expect(b("Mais")).toHaveFocus());
  });
});
