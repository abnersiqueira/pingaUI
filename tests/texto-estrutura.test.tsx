import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { Accordion, Breadcrumb, ExpandableCard, ExpandableText, InViewTitle, Kbd, SlotText, TextMorph, TextReveal, TextShimmer, WaveText, type WaveTextHandle } from "../src";

describe("Accordion", () => {
  const items = [{ title: "Um", content: "Primeiro" }, { title: "Dois", content: "Segundo" }];
  it("abre um por vez, e fecha o que está aberto", async () => {
    render(<Accordion items={items} />);
    expect(screen.getByRole("region", { name: "Um" })).toHaveTextContent("Primeiro");
    await userEvent.click(screen.getByRole("button", { name: "Dois" }));
    expect(screen.getByRole("button", { name: "Um" })).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByRole("region", { name: "Dois" })).toHaveTextContent("Segundo");
    await userEvent.keyboard("{Enter}");
    expect(screen.queryByRole("region", { name: "Dois" })).toBeNull();
  });
  it("defaultOpen={-1} começa todo fechado", () => {
    render(<Accordion items={items} defaultOpen={-1} />);
    expect(screen.queryByRole("region")).toBeNull();
  });
});

describe("Breadcrumb", () => {
  it("o último é a página atual, e os outros são link, botão ou texto", async () => {
    const abrir = vi.fn();
    render(<Breadcrumb items={[{ label: "Clientes", href: "/c" }, { label: "Voltar", onClick: abrir }, { label: "Grupo" }, { label: "Ana", href: "/ana" }]} />);
    expect(screen.getByRole("navigation", { name: "Trilha de navegação" })).toBeInTheDocument();
    expect(screen.getAllByRole("link").map(l => l.textContent)).toEqual(["Clientes"]);
    expect(screen.getByText("Ana")).toHaveAttribute("aria-current", "page");
    await userEvent.click(screen.getByRole("button", { name: "Voltar" }));
    expect(abrir).toHaveBeenCalledOnce();
  });
});

describe("ExpandableCard", () => {
  it("abre, e o Esc de dentro fecha, devolve o foco e não vaza para a janela em volta", async () => {
    const fora = vi.fn();
    render(<div onKeyDown={fora}><ExpandableCard title="Pedido" description="3 itens" data-testid="c"><button>Ver</button></ExpandableCard></div>);
    const topo = screen.getByRole("button", { name: /Pedido/ });
    await userEvent.click(topo);
    screen.getByRole("button", { name: "Ver" }).focus();
    fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    expect(topo).toHaveAttribute("aria-expanded", "false");
    expect(topo).toHaveFocus();
    expect(fora).not.toHaveBeenCalled();
    fireEvent.keyDown(topo, { key: "Escape" });
    expect(fora).toHaveBeenCalledOnce();
    expect(screen.getByTestId("c").tagName).toBe("ARTICLE");
  });
});

describe("ExpandableText", () => {
  const altura = (px: number) => { vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(px); vi.spyOn(window, "getComputedStyle").mockReturnValue({ lineHeight: "20px" } as CSSStyleDeclaration); };
  it("o botão só existe quando o texto não cabe", () => {
    altura(40);
    const { container } = render(<ExpandableText lines={2}>Oi</ExpandableText>);
    expect(container.querySelector("button")).toBeNull();
    expect(container.querySelector("[data-cut]")).toBeNull();
  });
  it("abre e fecha; controlado, só avisa", () => {
    altura(100);
    const mudou = vi.fn(), { container, rerender } = render(<ExpandableText lines={2} onExpandedChange={mudou}>Oi</ExpandableText>);
    const botao = container.querySelector("button")!;
    fireEvent.click(botao);
    expect(botao).toHaveTextContent("Mostrar menos");
    expect(mudou).toHaveBeenLastCalledWith(true);
    rerender(<ExpandableText lines={2} expanded={false} onExpandedChange={mudou}>Oi</ExpandableText>);
    fireEvent.click(botao);
    expect(botao).toHaveTextContent("Ler mais");
  });
});

describe("Kbd", () => {
  it("mod é ⌘ no Mac e Ctrl nos outros, com nome para o leitor de tela", () => {
    const { container, rerender } = render(<Kbd keys="mod+k" platform="mac" />);
    expect([...container.querySelectorAll("[aria-hidden]")].map(e => e.textContent)).toEqual(["⌘", "K"]);
    expect(container.querySelector("kbd kbd")).toHaveTextContent("Command");
    rerender(<Kbd keys={["mod", "k"]} platform="pc" />);
    expect([...container.querySelectorAll("[aria-hidden]")].map(e => e.textContent)).toEqual(["Ctrl", "K"]);
  });
  it("listen: só a combinação exata aciona, uma vez, e a tecla solta quando o teclado solta", () => {
    const acionou = vi.fn(), { container } = render(<><Kbd keys="mod+k" platform="pc" listen onTrigger={acionou} /><input /></>);
    fireEvent.keyDown(window, { key: "k" });
    fireEvent.keyDown(window, { key: "k", ctrlKey: true, shiftKey: true });
    expect(acionou).not.toHaveBeenCalled();
    fireEvent.keyDown(container.querySelector("input")!, { key: "k", ctrlKey: true });
    fireEvent.keyDown(window, { key: "k", ctrlKey: true, repeat: true });
    expect(acionou).toHaveBeenCalledOnce();
    expect(container.querySelectorAll("[data-pressed]")).toHaveLength(2);
    fireEvent.keyUp(window, { key: "Control" });
    expect(container.querySelectorAll("[data-pressed]")).toHaveLength(0);
  });
  it("letra sozinha não aciona enquanto a pessoa digita; '?' não cobra o Shift", () => {
    const n = vi.fn(), ajuda = vi.fn(), { container } = render(<><Kbd keys="n" listen onTrigger={n} /><Kbd keys="?" listen onTrigger={ajuda} /><input /></>);
    fireEvent.keyDown(container.querySelector("input")!, { key: "n" });
    expect(n).not.toHaveBeenCalled();
    fireEvent.keyDown(document.body, { key: "n" });
    fireEvent.keyDown(document.body, { key: "?", shiftKey: true });
    expect(n).toHaveBeenCalledOnce();
    expect(ajuda).toHaveBeenCalledOnce();
  });
});

describe("textos animados", () => {
  it("o leitor de tela recebe o texto inteiro, uma vez, e não letra por letra", () => {
    for (const peca of [<TextReveal key={1} text="Oi, Ana" />, <InViewTitle key={2} text="Oi, Ana" />, <WaveText key={3} text="Oi, Ana" as="h2" />, <TextMorph key={4} as="h2">Oi, Ana</TextMorph>]) {
      const { container, unmount } = render(peca);
      expect(screen.getByRole("heading", { level: 2, name: "Oi, Ana" })).toBeInTheDocument();
      expect(container.querySelectorAll("[aria-hidden='true']")).toHaveLength(1);
      unmount();
    }
  });
  it("sem JavaScript, o título já está à vista, e emoji composto não se parte", () => {
    expect(renderToString(<InViewTitle text="Oi" />)).toContain('data-phase="pronto"');
    const { container } = render(<WaveText text="a👩‍💻" />);
    expect(container.querySelector("[aria-hidden]")!.children).toHaveLength(2);
  });
  it("sem animação no navegador, play não quebra e a troca é seca", () => {
    const onda = createRef<WaveTextHandle>();
    render(<WaveText ref={onda} text="oi" trigger="manual" />);
    expect(() => onda.current!.play(1)).not.toThrow();
    const { container, rerender } = render(<SlotText value={12480} announce />);
    expect(container.querySelector("[aria-live]")).toHaveTextContent("12.480");
    rerender(<SlotText value={1.5} format={v => `${v}x`} announce />);
    expect(container.querySelector("[aria-live]")).toHaveTextContent("1.5x");
    rerender(<SlotText value="ABC" />);
    expect(container.querySelector("[aria-live]")).toBeNull();
  });
  it("TextShimmer desligado é texto comum", () => {
    render(<TextShimmer active={false} as="h3">Pronto</TextShimmer>);
    expect(screen.getByRole("heading", { name: "Pronto" })).not.toHaveAttribute("data-active");
  });
});
