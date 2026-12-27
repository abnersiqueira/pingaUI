import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BottomSheet, CommandPalette, Drawer, DrawerContent, DrawerTrigger, ResizablePanel, ResizablePanels, ScrollArea, Tabs, TabsContent, TabsList, TabsTrigger, useDrawerItem } from "../src";

const teclar = (key: string, resto = {}) => fireEvent.keyDown(document.activeElement!, { key, ...resto });
afterEach(() => { vi.restoreAllMocks(); });

describe("Drawer e BottomSheet", () => {
  it("o item continua enquanto a gaveta fecha", () => {
    const Ver = ({ item }: { item: string | null }) => <p>{useDrawerItem(item)}</p>;
    const { container, rerender } = render(<Ver item="Ana" />);
    rerender(<Ver item={null} />);
    expect(container).toHaveTextContent("Ana");
    rerender(<Ver item="Bia" />);
    expect(container).toHaveTextContent("Bia");
  });
  it("a gaveta abre, fecha e aceita ficar numa caixa", async () => {
    const mudou = vi.fn(), caixa = document.body.appendChild(document.createElement("div"));
    render(<Drawer onOpenChange={mudou}><DrawerTrigger>Abrir</DrawerTrigger><DrawerContent title="Filtros" container={caixa}>corpo</DrawerContent></Drawer>);
    fireEvent.click(screen.getByText("Abrir"));
    expect(caixa).toContainElement(screen.getByRole("dialog", { name: "Filtros" }));
    fireEvent.click(screen.getByRole("button", { name: "Fechar gaveta" }));
    expect(mudou.mock.calls).toEqual([[true], [false]]);
    caixa.remove();
  });
  it("as setas na alça andam pelas paradas, sem passar das pontas", () => {
    const parou = vi.fn();
    render(<BottomSheet defaultOpen title="Detalhes" detents={[0.3, 0.6, 0.9]} onDetentChange={parou}>corpo</BottomSheet>);
    expect(screen.getByRole("dialog")).toHaveFocus();
    act(() => screen.getByRole("button", { name: "Expandir painel" }).focus());
    for (const k of ["ArrowDown", "ArrowUp", "ArrowUp", "ArrowUp"]) teclar(k);
    expect(parou.mock.calls).toEqual([[1], [2]]);
    expect(screen.getByRole("button", { name: "Recolher painel" })).toHaveAttribute("aria-expanded", "true");
    teclar("End");
    expect(parou).toHaveBeenLastCalledWith(0);
  });
});

describe("CommandPalette", () => {
  const itens = [{ id: "1", label: "Nova conversa", group: "Criar" }, { id: "2", label: "Ajustes", group: "Ir para", keywords: ["configuração"] }, { id: "3", label: "Novo cliente", group: "Criar" }];
  it("as setas seguem a ordem da tela, e a busca ignora acento", () => {
    const escolheu = vi.fn(), fechou = vi.fn();
    render(<CommandPalette autoFocus items={itens} onSelect={escolheu} onClose={fechou} />);
    const campo = screen.getByRole("combobox"), ativa = () => document.getElementById(campo.getAttribute("aria-activedescendant")!)?.textContent;
    const vistas = ["ArrowDown", "ArrowDown", "ArrowDown", "Home"].map(k => { teclar(k); return ativa(); });
    expect(vistas).toEqual(["Novo cliente", "Ajustes", "Ajustes", "Nova conversa"]);
    fireEvent.change(campo, { target: { value: "configuracao" } });
    expect(screen.getByRole("status")).toHaveTextContent("1 resultado");
    teclar("Enter");
    expect(escolheu).toHaveBeenCalledWith(itens[1]);
    fireEvent.change(campo, { target: { value: "zzz" } });
    expect(campo).not.toHaveAttribute("aria-activedescendant");
    teclar("Escape");
    expect(campo).toHaveValue("");
    expect(fechou).not.toHaveBeenCalled();
    teclar("Escape");
    expect(fechou).toHaveBeenCalledTimes(1);
  });
});

describe("Tabs", () => {
  it("troca pelo teclado, avisa e aceita valor de fora", () => {
    const mudou = vi.fn();
    const abas = (valor?: string) => <Tabs {...(valor ? { value: valor } : { defaultValue: "a" })} onValueChange={mudou}><TabsList><TabsTrigger value="a">A</TabsTrigger><TabsTrigger value="b">B</TabsTrigger></TabsList><TabsContent value="a">Um</TabsContent><TabsContent value="b">Dois</TabsContent></Tabs>;
    const { unmount } = render(abas());
    act(() => screen.getByRole("tab", { name: "A" }).focus());
    // O Radix leva o foco num setTimeout; clicar basta para ver a troca.
    fireEvent.mouseDown(screen.getByRole("tab", { name: "B" }));
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Dois");
    unmount();
    render(abas("a"));
    fireEvent.mouseDown(screen.getByRole("tab", { name: "B" }));
    expect(mudou.mock.calls).toEqual([["b"], ["b"]]);
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Um");
  });
});

describe("ScrollArea", () => {
  it("diz para que lados ainda há conteúdo, só quando muda, e só entra no Tab se rola", () => {
    vi.spyOn(Element.prototype, "scrollHeight", "get").mockReturnValue(680); // A caixa tem 480: tests/setup.ts.
    const bordas = vi.fn();
    render(<ScrollArea label="Clientes" onEdgeChange={bordas}><p>oi</p></ScrollArea>);
    const tela = screen.getByRole("region", { name: "Clientes" });
    expect(tela).toHaveAttribute("tabindex", "0");
    for (const onde of [50, 60, 200]) { tela.scrollTop = onde; fireEvent.scroll(tela); }
    const lados = { left: false, right: false };
    expect(bordas.mock.calls).toEqual([[{ top: false, bottom: true, ...lados }], [{ top: true, bottom: true, ...lados }], [{ top: true, bottom: false, ...lados }]]);
  });
  it("sem sobra, não é uma parada do Tab", () => {
    render(<ScrollArea label="Clientes">oi</ScrollArea>);
    expect(screen.getByRole("region")).not.toHaveAttribute("tabindex");
  });
});

describe("ResizablePanels", () => {
  const montar = () => {
    // 1000 px divididos pelo flex-grow de cada painel.
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockImplementation(function (this: HTMLElement) { return parseFloat(this.style.flexGrow || "0") * 10; });
    const mudou = vi.fn();
    render(<ResizablePanels label="At" onLayoutChange={mudou}><ResizablePanel id="a" label="Conversas" defaultSize={30} minSize={200} collapsible>A</ResizablePanel><ResizablePanel id="b" label="Mensagens" defaultSize={50} minSize={300}>B</ResizablePanel><ResizablePanel id="c" label="Ficha" defaultSize={20}>C</ResizablePanel></ResizablePanels>);
    const [primeira] = screen.getAllByRole("separator");
    act(() => primeira!.focus());
    return { mudou, primeira: primeira! };
  };
  it("anda dentro dos limites e só mexe nos dois vizinhos", () => {
    const { mudou, primeira } = montar();
    for (const [k, resto] of [["ArrowRight", {}], ["ArrowLeft", { shiftKey: true }], ["Home", {}], ["End", {}]] as const) teclar(k, resto);
    expect(mudou.mock.calls.map(c => c[0])).toEqual([[31.6, 48.4, 20], [25.2, 54.8, 20], [20, 60, 20], [50, 30, 20]]);
    expect(primeira).toHaveAttribute("aria-valuetext", "50%");
    fireEvent.doubleClick(primeira);
    expect(mudou).toHaveBeenLastCalledWith([30, 50, 20]);
  });
  it("Enter fecha, dá o espaço ao vizinho e devolve o tamanho de antes", () => {
    const { mudou, primeira } = montar();
    teclar("ArrowRight");
    teclar("Enter");
    expect(mudou).toHaveBeenLastCalledWith([0, 80, 20]);
    expect(primeira).toHaveAttribute("aria-valuetext", "Conversas oculto, pressione Enter para mostrar");
    expect(document.getElementById("a")).toHaveAttribute("inert");
    teclar("Enter");
    expect(mudou).toHaveBeenLastCalledWith([31.6, 48.4, 20]);
  });
});
