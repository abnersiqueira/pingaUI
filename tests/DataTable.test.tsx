import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DataTable, EmptyState, type Column, type DataTableProps } from "../src";

interface Row { id: string; nome: string | null; idade?: number }
const rows: Row[] = [
  { id: "1", nome: "Bruno", idade: 30 }, { id: "2", nome: null, idade: 5 },
  { id: "3", nome: "Álvaro", idade: 100 }, { id: "4", nome: "Carla" },
];
const columns: Column<Row>[] = [{ key: "nome", header: "Nome" }, { key: "idade", header: "Idade", align: "end" }];
const view = (p: Partial<DataTableProps<Row>> = {}) => <DataTable label="Clientes" columns={columns} rows={rows} getRowId={r => r.id} {...p} />;
const body = () => screen.getAllByRole("row").slice(1);
const col = (i: number) => body().map(r => within(r).getAllByRole("gridcell")[i]!.textContent);
const sortBy = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

describe("DataTable: estados", () => {
  it("carregando", () => {
    render(view({ rows: undefined, loading: true }));
    expect(screen.getByRole("status")).toHaveTextContent("Carregando");
  });
  it("vazio", () => {
    render(view({ rows: [] }));
    expect(screen.getByText("Nada por aqui ainda")).toBeInTheDocument();
  });
  it("erro, com nova tentativa", () => {
    const onRetry = vi.fn();
    render(view({ rows: undefined, error: new Error("x"), onRetry }));
    fireEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));
    expect(onRetry).toHaveBeenCalled();
  });
  it("atualizando mantém as linhas", () => {
    render(view({ loading: true }));
    expect(body()).toHaveLength(4);
    expect(screen.getByRole("grid")).toHaveAttribute("aria-busy", "true");
  });
  it("falha de atualização mantém as linhas e avisa", () => {
    render(view({ error: new Error("x") }));
    expect(body()).toHaveLength(4);
    expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível atualizar");
  });
});

describe("DataTable: falha de atualização", () => {
  it("cada falha insere o texto de novo na mesma região, mesmo que a mensagem anterior ainda esteja saindo", () => {
    Element.prototype.getAnimations = () => [{ finished: new Promise(() => {}) }] as unknown as Animation[];
    try {
      const { rerender } = render(view({ error: "x" }));
      const regiao = screen.getByRole("alert"), primeira = screen.getByText(/Não foi possível atualizar/);
      rerender(view());
      expect(primeira).toBeInTheDocument();
      rerender(view({ error: "x" }));
      expect(screen.getByRole("alert")).toBe(regiao);
      expect(screen.getByText(/Não foi possível atualizar/)).not.toBe(primeira);
    } finally { delete (Element.prototype as Partial<Element>).getAnimations; }
  });
});

describe("DataTable: deslize", () => {
  const animar = vi.fn(() => ({ playState: "running", cancel() {}, effect: {} }) as unknown as Animation);
  /** Quantas linhas deslizam no que `mudar` fizer. */
  const deslizes = (mudar: () => void) => { animar.mockClear(); mudar(); return animar.mock.calls.length; };
  beforeEach(() => { Element.prototype.animate = animar; document.documentElement.style.setProperty("--g-spring-slow", "360ms"); });
  afterEach(() => { delete (Element.prototype as Partial<Element>).animate; document.documentElement.removeAttribute("style"); });

  it("ordenar desliza; atualizar dados, densidade e redesenhar, não", () => {
    const { rerender } = render(view());
    expect(deslizes(() => sortBy("Nome"))).toBeGreaterThan(0);
    expect(deslizes(() => rerender(view({ rows: rows.map(r => ({ ...r, nome: r.nome === "Carla" ? "Aline" : r.nome })) })))).toBe(0);
    expect(deslizes(() => rerender(view({ rows: [...rows].reverse(), density: "compact" })))).toBe(0);
  });

  it("com manualSort, desliza quando as linhas chegam, e só nessa vez", () => {
    const invertidas = [...rows].reverse(), sort = { key: "nome", dir: "asc" } as const;
    const { rerender } = render(view({ manualSort: true, sort: null }));
    expect(deslizes(() => rerender(view({ manualSort: true, sort })))).toBe(0);
    expect(deslizes(() => rerender(view({ manualSort: true, sort, loading: true })))).toBe(0);
    expect(deslizes(() => rerender(view({ manualSort: true, sort, rows: invertidas })))).toBe(4);
    expect(deslizes(() => rerender(view({ manualSort: true, sort, rows })))).toBe(0);
  });

  it("com manualSort, a mesma ordem de volta encerra a espera: uma atualização depois não desliza", () => {
    const sort = { key: "nome", dir: "asc" } as const;
    const { rerender } = render(view({ manualSort: true, sort: null }));
    rerender(view({ manualSort: true, sort }));
    rerender(view({ manualSort: true, sort, rows: [...rows] }));
    expect(deslizes(() => rerender(view({ manualSort: true, sort, rows: [...rows].reverse() })))).toBe(0);
  });

  it.each([
    ["a carga termina com o mesmo array", { rows }],
    ["a tabela fica sem linhas enquanto busca", { rows: undefined }],
  ])("com manualSort, se %s, a atualização seguinte não desliza", (_n, meio) => {
    const base = { manualSort: true, sort: { key: "nome", dir: "asc" }, getRowId: (r: Row) => r.id } as const;
    const { rerender } = render(view({ ...base, sort: null }));
    rerender(view({ ...base }));
    rerender(view({ ...base, loading: true, ...meio }));
    rerender(view(base));
    expect(deslizes(() => rerender(view({ ...base, rows: [...rows].reverse() })))).toBe(0);
  });
});

describe("DataTable: ordenação", () => {
  it("usa a ordem do português e deixa vazios no fim nas duas direções", () => {
    render(view());
    sortBy("Nome");
    expect(col(0)).toEqual(["Álvaro", "Bruno", "Carla", "–"]);
    expect(screen.getByRole("columnheader", { name: "Nome" })).toHaveAttribute("aria-sort", "ascending");
    sortBy("Nome");
    expect(col(0)).toEqual(["Carla", "Bruno", "Álvaro", "–"]);
    expect(screen.getByRole("columnheader", { name: "Nome" })).toHaveAttribute("aria-sort", "descending");
  });
  it("ordena números como números", () => {
    render(view());
    sortBy("Idade");
    expect(col(1)).toEqual(["5", "30", "100", "–"]);
  });
  it("manualSort só avisa", () => {
    const onSortChange = vi.fn();
    render(view({ manualSort: true, onSortChange }));
    sortBy("Nome");
    expect(onSortChange).toHaveBeenCalledWith({ key: "nome", dir: "asc" });
    expect(col(0)[0]).toBe("Bruno");
  });
});

describe("DataTable: seleção e teclado", () => {
  const box = (i: number) => within(body()[i]!).getByRole("checkbox");
  it("Shift seleciona o intervalo", () => {
    const onSelectedIdsChange = vi.fn();
    render(view({ selectable: true, onSelectedIdsChange }));
    fireEvent.click(box(0));
    fireEvent.click(box(2), { shiftKey: true });
    expect(onSelectedIdsChange).toHaveBeenLastCalledWith(["1", "2", "3"]);
  });
  it("id removido na atualização sai da seleção", () => {
    const onSelectedIdsChange = vi.fn();
    const { rerender } = render(view({ selectable: true, onSelectedIdsChange }));
    fireEvent.click(box(0));
    fireEvent.click(box(1));
    rerender(view({ selectable: true, onSelectedIdsChange, rows: rows.slice(1) }));
    expect(onSelectedIdsChange).toHaveBeenLastCalledWith(["2"]);
  });
  it("lista vazia ou carregando não apaga a seleção", () => {
    const onSelectedIdsChange = vi.fn();
    render(view({ selectable: true, selectedIds: ["9"], rows: undefined, loading: true, onSelectedIdsChange }));
    expect(onSelectedIdsChange).not.toHaveBeenCalled();
  });
  it("informa posição das linhas", () => {
    render(view());
    expect(screen.getByRole("grid")).toHaveAttribute("aria-rowcount", "5");
    expect(body()[0]).toHaveAttribute("aria-rowindex", "2");
  });
  it("setas e End andam entre as linhas", () => {
    render(view());
    act(() => body()[0]!.focus());
    fireEvent.keyDown(document.activeElement!, { key: "ArrowDown" });
    expect(body()[1]).toHaveFocus();
    fireEvent.keyDown(document.activeElement!, { key: "End" });
    expect(body()[3]).toHaveFocus();
  });
  it("onEndReached uma vez por tamanho de lista", () => {
    const onEndReached = vi.fn();
    const { rerender } = render(view({ onEndReached }));
    rerender(view({ onEndReached }));
    expect(onEndReached).toHaveBeenCalledTimes(1);
  });
});

describe("DataTable: controlada de fora", () => {
  it("sort controlado manda na ordem; clicar só avisa", () => {
    const onSortChange = vi.fn();
    const { rerender } = render(view({ sort: { key: "nome", dir: "asc" }, onSortChange }));
    expect(col(0)[0]).toBe("Álvaro");
    sortBy("Nome");
    expect(onSortChange).toHaveBeenCalledWith({ key: "nome", dir: "desc" });
    expect(col(0)[0]).toBe("Álvaro");
    rerender(view({ sort: { key: "nome", dir: "desc" }, onSortChange }));
    expect(col(0)[0]).toBe("Carla");
  });

  it("selectedIds controlado manda na seleção, inclusive em Selecionar todas", () => {
    const onSelectedIdsChange = vi.fn();
    const { rerender } = render(view({ selectable: true, selectedIds: ["2"], onSelectedIdsChange }));
    const marked = () => body().map(r => r.getAttribute("aria-selected"));
    expect(marked()).toEqual(["false", "true", "false", "false"]);
    fireEvent.click(screen.getByRole("checkbox", { name: "Selecionar todas" }));
    expect(onSelectedIdsChange).toHaveBeenCalledWith(["1", "2", "3", "4"]);
    expect(marked()).toEqual(["false", "true", "false", "false"]);
    rerender(view({ selectable: true, selectedIds: ["1", "2", "3", "4"], onSelectedIdsChange }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Selecionar todas" }));
    expect(onSelectedIdsChange).toHaveBeenLastCalledWith([]);
  });

  it("sistema que guarda a seleção de outras páginas não entra em laço", () => {
    const asked = vi.fn();
    function Paginada({ page }: { page: Row[] }) {
      const [ids, setIds] = useState(["1"]);
      const keep = (next: string[]) => { asked(next); if (asked.mock.calls.length < 20) setIds([...new Set(["1", ...next])]); };
      return view({ rows: page, selectable: true, selectedIds: ids, onSelectedIdsChange: keep });
    }
    const { rerender } = render(<Paginada page={rows.slice(0, 2)} />);
    rerender(<Paginada page={rows.slice(2)} />);
    expect(asked).toHaveBeenCalledTimes(1);
  });

  it("um id que some, volta e some de novo sai da seleção nas duas vezes", () => {
    const onSelectedIdsChange = vi.fn();
    const p = { selectable: true, onSelectedIdsChange };
    const { rerender } = render(view(p));
    for (let i = 0; i < 2; i++) {
      fireEvent.click(screen.getByRole("checkbox", { name: "Selecionar Bruno" }));
      expect(onSelectedIdsChange).toHaveBeenLastCalledWith(["1"]);
      rerender(view({ ...p, rows: rows.slice(1) }));
      expect(onSelectedIdsChange).toHaveBeenLastCalledWith([]);
      rerender(view(p));
    }
  });
});

describe("DataTable: Tab e larguras", () => {
  it("só os controles da linha ativa ficam no caminho do Tab", () => {
    render(view({ selectable: true, rowActions: () => <><button>Abrir</button><a href="#x" tabIndex={0}>Ver</a></> }));
    const stops = () => body().map(r => [...r.querySelectorAll<HTMLElement>("input,button,a")].map(e => e.tabIndex));
    expect(stops()).toEqual([[0, 0, 0], [-1, -1, -1], [-1, -1, -1], [-1, -1, -1]]);
    act(() => body()[2]!.focus());
    expect(stops()).toEqual([[-1, -1, -1], [-1, -1, -1], [0, 0, 0], [-1, -1, -1]]);
  });

  it("largura em rem conta na largura mínima", () => {
    render(view({ columns: [{ key: "nome", header: "Nome", width: "20rem" }, { key: "idade", header: "Idade", width: 90 }] }));
    expect(screen.getByRole("grid").style.getPropertyValue("--min-width")).toBe("calc(20rem + 90px)");
  });
});

describe("DataTable: vazio", () => {
  it("o foco na ação da mensagem vai para a tabela quando chegam linhas", () => {
    const vazia = <EmptyState title="Nada" action={<button>Limpar filtros</button>} />;
    const { container, rerender } = render(view({ rows: [], emptyMessage: vazia }));
    act(() => screen.getByRole("button").focus());
    rerender(view({ emptyMessage: vazia }));
    expect(container.firstElementChild).toHaveFocus();
  });
  it("vazia, a altura é mínima; carregando ou com erro, é fixa", () => {
    const estilo = (p: Partial<DataTableProps<Row>>) => { const { container, unmount } = render(view(p)); const { height, minHeight } = (container.firstElementChild as HTMLElement).style; unmount(); return [height, minHeight]; };
    expect(estilo({ rows: [] })).toEqual(["", "480px"]);
    expect(estilo({ rows: undefined, loading: true })).toEqual(["480px", ""]);
    expect(estilo({ rows: undefined, error: "x" })).toEqual(["480px", ""]);
  });
  it("texto vazio mostra o traço, com ou sem cell; 0 e null ficam como são", () => {
    const uma = [{ id: "7", nome: "", idade: 0 }];
    render(view({ rows: uma, selectable: true, columns: [columns[0]!, { key: "a", header: "A", cell: () => "" }, { key: "b", header: "B", cell: r => r.idade }, { key: "c", header: "C", cell: () => null }] }));
    expect([1, 2, 3, 4].map(i => col(i)[0])).toEqual(["–", "–", "0", ""]);
    expect(screen.getByRole("checkbox", { name: "Selecionar 7" })).toBeInTheDocument();
  });
});
