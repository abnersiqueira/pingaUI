import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CardStack, Carousel, ChatThread, FilterToolbar, formatBytes, ImageCompare, JsonViewer, ReorderableList, SortableDataTable, Timeline, TreeTable, TreeView, type FilterChip, type ReorderableItem } from "../src";

const p = userEvent.setup();
afterEach(() => { vi.useRealTimers(); });
const foco = () => document.activeElement as HTMLElement;

describe("ReorderableList", () => {
  it("as setas movem, avisam a cada passo e levam o foco junto", async () => {
    const mudou = vi.fn();
    const Tela = () => { const [itens, setItens] = useState<ReorderableItem[]>([{ id: "a", title: "Um" }, { id: "b", title: "Dois" }, { id: "c", title: "Três" }]); return <ReorderableList items={itens} onReorder={n => { mudou(n.map(i => i.id).join("")); setItens(n); }} />; };
    render(<Tela />);
    screen.getByRole("button", { name: /^Reordenar Um/ }).focus();
    await p.keyboard("{ArrowUp}{ArrowDown}{ArrowDown}{ArrowDown}");
    expect(mudou.mock.calls).toEqual([["bac"], ["bca"]]);
    expect(foco()).toHaveAccessibleName("Reordenar Um. Posição 3 de 3. Use as setas.");
    expect(screen.getByRole("status")).toHaveTextContent("Um: posição 3 de 3");
  });
});

describe("TreeView", () => {
  it("abre, entra, volta ao pai e acha pela letra", async () => {
    const escolheu = vi.fn();
    render(<TreeView nodes={[{ id: "1", label: "Contratos", children: [{ id: "2", label: "2025" }] }, { id: "3", label: "Marca" }, { id: "4", label: "Vazia", children: [] }]} onSelect={n => escolheu(n.id)} />);
    expect(screen.getByRole("treeitem", { name: "Vazia" })).not.toHaveAttribute("aria-expanded");
    act(() => screen.getByRole("treeitem", { name: "Contratos" }).focus());
    await p.keyboard("{ArrowRight}{ArrowRight}");
    expect(foco()).toHaveTextContent("2025");
    await p.keyboard("{ArrowLeft}");
    expect(foco()).toHaveTextContent("Contratos");
    await p.keyboard("m{Enter}");
    expect(foco()).toHaveAttribute("aria-selected", "true");
    expect(escolheu.mock.calls).toEqual([["3"]]);
  });
});

describe("ImageCompare", () => {
  it("a seta leva a divisória, e o valor lido é quanto se vê do depois", async () => {
    const mudou = vi.fn();
    render(<ImageCompare before="a" after="b" onPositionChange={mudou} />);
    const alca = screen.getByRole("slider", { name: "Antes e depois" });
    act(() => alca.focus());
    await p.keyboard("{ArrowRight}{Shift>}{ArrowLeft}{/Shift}{PageUp}{End}{End}");
    expect(mudou.mock.calls.flat()).toEqual([51, 41, 31, 0]);
    expect(alca).toHaveAttribute("aria-valuetext", "100% do depois");
  });
});

describe("Timeline", () => {
  const agora = Date.UTC(2026, 11, 23, 2);
  it("separa os dias no fuso pedido, com o ano quando é outro", () => {
    render(<Timeline label="H" now={agora} timeZone="America/Sao_Paulo" events={[{ id: "1", at: agora - 20_000, title: "novo" }, { id: "2", at: agora - 3 * 3600e3, title: "tarde" }, { id: "3", at: Date.UTC(2026, 11, 22, 1), title: "véspera" }, { id: "4", at: Date.UTC(2025, 10, 18, 15), title: "velho" }, { id: "5", at: "não é data", title: "sem data" }]} />);
    expect(screen.getAllByRole("heading").map(h => h.firstChild!.textContent)).toEqual(["Hoje", "Ontem", "terça-feira, 18 de novembro de 2025"]);
    expect(within(screen.getAllByRole("list")[0]!).getAllByRole("listitem")).toHaveLength(2);
    expect(screen.queryByText("sem data")).toBeNull();
  });
  it("conta o que chega", () => {
    const base = [{ id: "1", at: agora - 60_000, title: "um" }];
    const { rerender } = render(<Timeline label="H" now={agora} events={base} />);
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    rerender(<Timeline label="H" now={agora} events={[...base, { id: "2", at: agora, actor: "Ana", title: "respondeu" }]} />);
    expect(screen.getByRole("status")).toHaveTextContent("1 novidade: Ana respondeu");
  });
});

describe("Carousel", () => {
  it("só o slide atual responde, e as setas param nas pontas", async () => {
    const mudou = vi.fn();
    render(<Carousel label="N" onIndexChange={mudou}>{["a", "b"].map(t => <button key={t}>{t}</button>)}</Carousel>);
    await p.click(screen.getByRole("button", { name: "Slide anterior" }));
    await p.click(screen.getByRole("button", { name: "Próximo slide" }));
    await p.click(screen.getByRole("button", { name: "Próximo slide" }));
    expect(mudou.mock.calls).toEqual([[1]]);
    expect(screen.getByText("a").closest("[inert]")).not.toBeNull();
    expect(screen.getByText("b").closest("[inert]")).toBeNull();
  });
  it("com intervalo, troca sozinho e dá a volta", async () => {
    vi.useFakeTimers();
    const mudou = vi.fn();
    render(<Carousel label="N" interval={1000} autoplay onIndexChange={mudou}><i>a</i><i>b</i></Carousel>);
    await act(() => vi.advanceTimersByTimeAsync(1050));
    await act(() => vi.advanceTimersByTimeAsync(1050));
    expect(mudou.mock.calls).toEqual([[1], [0]]);
    fireEvent.click(screen.getByRole("button", { name: "Pausar a troca de slides" }));
    await act(() => vi.advanceTimersByTimeAsync(3000));
    expect(mudou).toHaveBeenCalledTimes(2);
  });
});

describe("CardStack", () => {
  it("decide, conta no singular, desfaz e recomeça", async () => {
    const decidiu = vi.fn(), desfez = vi.fn();
    render(<CardStack items={["Ana", "Bia"]} getKey={x => x} getLabel={x => x} renderCard={x => <p>{x}</p>} onDecide={decidiu} onUndo={desfez} renderEmpty={r => <button onClick={r}>De novo</button>} />);
    act(() => screen.getByRole("group", { name: "Cartões" }).focus());
    await p.keyboard("{ArrowRight}");
    expect(screen.getByRole("status")).toHaveTextContent("Ana ficou. Resta 1.");
    await p.keyboard("{Backspace}{ArrowLeft}{ArrowLeft}");
    expect(desfez.mock.calls).toEqual([["Ana", "right"]]);
    expect(decidiu.mock.calls).toEqual([["Ana", "right"], ["Ana", "left"], ["Bia", "left"]]);
    await p.click(screen.getByRole("button", { name: "De novo" }));
    expect(screen.getByRole("group", { name: "Ana, 1 de 2" })).toBeInTheDocument();
  });
});

describe("FilterToolbar", () => {
  it("adiciona pelo menu de dois níveis e, ao tirar, o foco segue no próximo", async () => {
    const Tela = () => {
      const [f, setF] = useState<FilterChip[]>([{ id: "s", label: "Setor", value: "Suporte" }]);
      return <FilterToolbar filters={f} onRemove={id => setF(l => l.filter(x => x.id !== id))} addFilter={{ fields: [{ id: "si", label: "Situação", options: ["Aberta", { value: "r", label: "Resolvida" }] }], onAdd: n => setF(l => [...l, n]) }} />;
    };
    render(<Tela />);
    await p.click(screen.getByRole("button", { name: "Adicionar filtro" }));
    await p.click(screen.getByRole("menuitem", { name: "Situação", hidden: true }));
    expect(foco()).toHaveTextContent("Aberta");
    await p.keyboard("{ArrowDown}{Enter}");
    expect(screen.getByRole("group", { name: "Filtros ativos" })).toHaveTextContent("Situação · Resolvida");
    await p.click(screen.getByRole("button", { name: "Remover Setor: Suporte" }));
    expect(foco()).toHaveAccessibleName("Remover Situação: Resolvida");
  });
});

describe("SortableDataTable", () => {
  it("ordena número e texto, deixa o vazio no fim e escolhe", async () => {
    const escolheu = vi.fn();
    render(<SortableDataTable rowKey="id" selectable onSelectionChange={escolheu} columns={[{ key: "n", label: "Nome", sortable: true }, { key: "q", label: "Q", numeric: true, sortable: true }]} rows={[{ id: "1", n: "Érica", q: 12 }, { id: "2", n: "Bia", q: null }, { id: "3", n: "Fê", q: 7 }]} />);
    const nomes = () => screen.getAllByRole("row").slice(1).map(r => within(r).getAllByRole("cell")[1]!.textContent);
    await p.click(screen.getByRole("button", { name: "Ordenar por Nome" }));
    expect(nomes()).toEqual(["Bia", "Érica", "Fê"]);
    await p.click(screen.getByRole("button", { name: "Ordenar por Q" }));
    await p.click(screen.getByRole("button", { name: "Ordenar por Q, agora crescente" }));
    expect(nomes()).toEqual(["Érica", "Fê", "Bia"]);
    await p.click(screen.getByRole("checkbox", { name: "Selecionar Fê" }));
    expect(screen.getByRole("checkbox", { name: "Selecionar todas as linhas" })).toHaveAttribute("aria-checked", "mixed");
    await p.click(screen.getByRole("checkbox", { name: "Selecionar todas as linhas" }));
    await p.click(screen.getByRole("button", { name: "Limpar seleção" }));
    expect(escolheu.mock.calls).toEqual([[["3"]], [["3", "1", "2"]], [[]]]);
  });
});

describe("TreeTable", () => {
  const colunas = [{ id: "n", header: "N", cell: (d: { n: string }) => d.n, sortValue: (d: { n: string }) => d.n }];
  it("escolher a mãe escolhe as filhas, e a filha que sai leva a mãe", async () => {
    const mudou = vi.fn();
    render(<TreeTable label="T" selectable defaultExpanded={["a"]} onSelectedChange={mudou} columns={colunas} rows={[{ id: "a", data: { n: "A" }, children: [{ id: "a1", data: { n: "A1" } }, { id: "a2", data: { n: "A2" } }] }]} />);
    await p.click(screen.getByRole("checkbox", { name: "Selecionar A" }));
    await p.click(screen.getByRole("checkbox", { name: "Selecionar A1" }));
    expect(screen.getByRole("checkbox", { name: "Selecionar A" })).toHaveAttribute("aria-checked", "mixed");
    await p.click(screen.getByRole("checkbox", { name: "Selecionar A1" }));
    expect(mudou.mock.calls.map(([l]) => [...l].sort().join())).toEqual(["a,a1,a2", "a2", "a,a1,a2"]);
  });
  it("busca as filhas ao abrir, e tenta de novo quando falha", async () => {
    const buscar = vi.fn().mockRejectedValueOnce(new Error("caiu")).mockResolvedValueOnce([{ id: "b1", data: { n: "B1" } }]);
    render(<TreeTable label="T" columns={colunas} rows={[{ id: "b", data: { n: "B" }, hasChildren: true }]} loadChildren={buscar} />);
    act(() => screen.getAllByRole("row")[1]!.focus());
    await p.keyboard("{ArrowRight}");
    await p.click(await screen.findByRole("button", { name: "Tentar de novo" }));
    expect(await screen.findByText("B1")).toBeInTheDocument();
    expect(buscar).toHaveBeenCalledTimes(2);
  });
});

describe("JsonViewer", () => {
  it("a busca abre o caminho até o achado, e o rodapé mostra o caminho", async () => {
    render(<JsonViewer data={{ id: 1, "a b": [1, { c: null }] }} />);
    await p.type(screen.getByRole("textbox", { name: "Buscar no JSON" }), "c");
    expect(screen.getByRole("treeitem", { name: "c: null" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByTitle('root["a b"][1].c')).toBeInTheDocument();
  });
  it("mostra por partes, e um objeto que contém a si mesmo não trava", async () => {
    const volta: Record<string, unknown> = { lista: [0, 1, 2, 3, 4] };
    volta.eu = volta;
    render(<JsonViewer data={volta} pageSize={2} />);
    await p.click(screen.getByRole("button", { name: "Expandir tudo" }));
    expect(screen.queryByRole("treeitem", { name: "2: 2" })).toBeNull();
    await p.click(screen.getByText("Mostrar mais 2"));
    expect(screen.getByRole("treeitem", { name: "3: 3" })).toBeInTheDocument();
    expect(screen.getByText("1 oculto")).toBeInTheDocument();
  });
});

describe("ChatThread", () => {
  it("a mensagem que falha fica na conversa e pode ir de novo", async () => {
    const enviar = vi.fn().mockRejectedValueOnce(new Error("sem rede")).mockResolvedValueOnce(undefined);
    render(<ChatThread currentUserId="eu" participants={[{ id: "eu", name: "Você" }]} onSend={enviar} />);
    await p.type(screen.getByRole("textbox", { name: "Mensagem" }), "oi{Shift>}{Enter}{/Shift}tudo{Enter}");
    expect(screen.getByRole("textbox", { name: "Mensagem" })).toHaveValue("");
    await p.click(await screen.findByRole("button", { name: "Tentar de novo" }));
    await waitFor(() => expect(screen.getByText("Enviada")).toBeInTheDocument());
    expect(enviar.mock.calls).toEqual([[{ text: "oi\ntudo", files: [] }], [{ text: "oi\ntudo", files: [] }]]);
  });
  it("formatBytes", () => { expect([undefined, 500, 2048, 5_000_000].map(formatBytes)).toEqual(["0 B", "500 B", "2 KB", "4,8 MB"]); });
});
