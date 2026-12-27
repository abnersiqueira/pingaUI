import { act, render, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StickyBar } from "../src";
import { provarContrato } from "./apoio-contrato";

provarContrato("StickyBar", extras => <StickyBar title="Pedidos" collapse start="a" end="b" status={{ tone: "busy" }} {...extras} />, ["start", "title", "status", "end", "line", "heading"]);

/** jsdom não tem IntersectionObserver: este guarda os pedidos, e o teste decide o que aparece. */
class Olho {
  static todos: Olho[] = [];
  alvo?: Element;
  constructor(readonly avisar: (vistos: { intersectionRatio: number }[]) => void, readonly opcoes: IntersectionObserverInit) { Olho.todos.push(this); }
  observe(alvo: Element) { this.alvo = alvo; }
  disconnect() { Olho.todos = Olho.todos.filter(o => o !== this); }
}
const ver = (i: number, razao: number) => act(() => Olho.todos[i]!.avisar([{ intersectionRatio: razao }]));
const barra = () => screen.getByTestId("barra");

describe("StickyBar", () => {
  beforeEach(() => { Olho.todos = []; vi.stubGlobal("IntersectionObserver", Olho); });
  afterEach(() => vi.unstubAllGlobals());

  it("sem nada por baixo não tem material, e desenhar de novo não o traz de volta nem o tira", () => {
    const tela = (n: number) => <StickyBar data-testid="barra" title={`Pedidos ${n}`} />;
    const { rerender } = render(tela(1));
    expect(barra()).toHaveAttribute("data-livre");
    ver(0, 0);
    expect(barra()).not.toHaveAttribute("data-livre");
    rerender(tela(2));
    expect(barra()).not.toHaveAttribute("data-livre");
    ver(0, 1);
    expect(barra()).toHaveAttribute("data-livre");
  });

  it("observa a página ou a caixa que rola, avisa a altura a ela e limpa ao sair", () => {
    const { unmount } = render(<StrictMode><StickyBar title="Página" /><div data-testid="caixa" style={{ overflowY: "auto" }}><div><StickyBar title="Caixa" side="bottom" style={{ bottom: 12 }} /></div></div></StrictMode>);
    const caixa = screen.getByTestId("caixa"), pagina = document.documentElement;
    expect(Olho.todos.map(o => o.opcoes.root)).toEqual([document, caixa]);
    expect(caixa.style.getPropertyValue("--g-sticky-bottom")).toBe("12px");
    expect(caixa).toHaveAttribute("data-g-sticky");
    expect(pagina).toHaveAttribute("data-g-sticky");
    unmount();
    expect(Olho.todos).toEqual([]);
    expect(pagina).not.toHaveAttribute("data-g-sticky");
    expect(pagina.style.getPropertyValue("--g-sticky-top")).toBe("");
  });

  it("collapse: um título só para o leitor de tela, e a barra recebe o texto quando o grande sai", () => {
    render(<StickyBar data-testid="barra" title="Pedidos" collapse />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading").closest("[data-testid]")).toBeNull();
    ver(1, 0);
    expect(barra()).toHaveAttribute("data-titled");
    expect(screen.getAllByRole("heading")).toHaveLength(1);
  });

  it("collapse não vale embaixo nem com conteúdo próprio", () => {
    render(<><StickyBar side="bottom" title="a" collapse /><StickyBar title="b" collapse>oi</StickyBar></>);
    expect(screen.queryByRole("heading")).toBeNull();
  });

  it("status: a região existe antes do texto e é sempre a mesma; o texto pode ser trocado", () => {
    const { rerender } = render(<StickyBar title="t" />);
    const regiao = screen.getByRole("status");
    expect(regiao).toBeEmptyDOMElement();
    rerender(<StickyBar title="t" status={{ tone: "busy" }} />);
    expect(screen.getByRole("status")).toBe(regiao);
    expect(regiao).toHaveTextContent("Salvando…");
    rerender(<StickyBar title="t" status={{ tone: "danger" }} labels={{ danger: "Offline" }} />);
    expect(regiao).toHaveTextContent("Offline");
    rerender(<StickyBar title="t" status={{ tone: "danger", label: "Caiu" }} labels={{ danger: "Offline" }} />);
    expect(regiao).toHaveTextContent("Caiu");
    rerender(<StickyBar title="t" status={null} />);
    expect(screen.getByRole("status")).toBe(regiao);
  });

  it("sem IntersectionObserver, fica com o material", () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    render(<StickyBar data-testid="barra" title="t" />);
    expect(barra()).not.toHaveAttribute("data-livre");
  });
});
