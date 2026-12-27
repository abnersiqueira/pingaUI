import { act, fireEvent, render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionButton, DataTable, Dialog, DialogClose, Toaster, type Column, type DataTableProps } from "../src";
import { ordenar } from "../src/componentes/data-table/ordenar";

interface Row { id: string; nome: string }
const columns: Column<Row>[] = [{ key: "nome", header: "Nome" }];
const rows: Row[] = [{ id: "1", nome: "Ana" }, { id: "2", nome: "Bia" }];
const view = (p: Partial<DataTableProps<Row>> = {}) => <DataTable label="t" columns={columns} rows={rows} getRowId={r => r.id} {...p} />;
const click = async (name?: string) => act(async () => { fireEvent.click(screen.getByRole("button", name ? { name } : undefined)); });

describe("ação rápida não repete (I1)", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("segundo clique durante o sucesso é ignorado", async () => {
    const onAction = vi.fn();
    render(<ActionButton onAction={onAction}>Salvar</ActionButton>);
    await click(); await act(() => vi.advanceTimersByTimeAsync(120)); await click();
    expect(onAction).toHaveBeenCalledTimes(1);
  });
  it("com resetAfterMs 0, ignora repetição imediata e aceita depois", async () => {
    const onAction = vi.fn();
    render(<ActionButton resetAfterMs={0} onAction={onAction}>Salvar</ActionButton>);
    await click(); await click();
    expect(onAction).toHaveBeenCalledTimes(1);
    await act(() => vi.advanceTimersByTimeAsync(600)); await click();
    expect(onAction).toHaveBeenCalledTimes(2);
  });
  it("tecla segurada não repete", () => {
    render(<ActionButton onAction={() => {}}>Salvar</ActionButton>);
    expect(fireEvent.keyDown(screen.getByRole("button"), { key: "Enter", repeat: true })).toBe(false);
    expect(fireEvent.keyDown(screen.getByRole("button"), { key: "Enter" })).toBe(true);
  });
});

describe("formulário sem validação nativa (I7)", () => {
  it("respeita noValidate", async () => {
    const onAction = vi.fn();
    render(<form noValidate><input required /><ActionButton type="submit" onAction={onAction}>Salvar</ActionButton></form>);
    await click();
    expect(onAction).toHaveBeenCalled();
  });
});

describe("seleção ao esvaziar (I2)", () => {
  it("apagar as últimas linhas limpa a seleção", () => {
    const onSelectedIdsChange = vi.fn();
    const { rerender } = render(view({ selectable: true, onSelectedIdsChange }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Selecionar Ana" }));
    rerender(view({ selectable: true, onSelectedIdsChange, rows: [] }));
    expect(onSelectedIdsChange).toHaveBeenLastCalledWith([]);
  });
  it("antes de existir dado, a seleção vinda de fora é mantida", () => {
    const onSelectedIdsChange = vi.fn();
    render(view({ selectable: true, selectedIds: ["1"], rows: [], onSelectedIdsChange }));
    expect(onSelectedIdsChange).not.toHaveBeenCalled();
  });
});

describe("carregar mais (I4)", () => {
  it("outra lista do mesmo tamanho dispara de novo", () => {
    const onEndReached = vi.fn();
    const { rerender } = render(view({ onEndReached }));
    rerender(view({ onEndReached, rows: [{ id: "8", nome: "x" }, { id: "9", nome: "y" }] }));
    expect(onEndReached).toHaveBeenCalledTimes(2);
  });
  it("depois de um erro, tenta de novo; durante o erro, não insiste", () => {
    const onEndReached = vi.fn();
    const { rerender } = render(view({ onEndReached }));
    rerender(view({ onEndReached, error: "x" }));
    expect(onEndReached).toHaveBeenCalledTimes(1);
    rerender(view({ onEndReached }));
    expect(onEndReached).toHaveBeenCalledTimes(2);
  });
});

it("release não depende de um número de versão (I5)", () => {
  for (const file of ["package.json", "vitrine/package.json"]) expect(readFileSync(file, "utf8")).not.toMatch(/pingaui-\d/);
});

it("DialogClose é uma exportação própria, usável em página de servidor (I6)", () => {
  render(<Dialog defaultOpen title="t"><DialogClose>Sair</DialogClose></Dialog>);
  fireEvent.click(screen.getByText("Sair"));
  expect(screen.queryByRole("dialog")).toBeNull();
});

it("data inválida conta como vazia (M1)", () => {
  const d = [new Date("2026-03-01"), new Date("x"), new Date("2026-01-01")];
  expect(ordenar(d, v => v, "asc")).toEqual([d[2], d[0], d[1]]);
});

it("o indicador do ActionButton fica dentro do texto empilhado (M2)", async () => {
  vi.useFakeTimers();
  render(<ActionButton onAction={() => new Promise<void>(() => {})}>Salvar</ActionButton>);
  await click(); await act(() => vi.advanceTimersByTimeAsync(200));
  const spinners = screen.getByRole("button").querySelectorAll("[data-spinner]");
  expect(spinners).toHaveLength(1);
  expect(spinners[0]!.closest("[data-label]")).toHaveAttribute("data-label", "pending");
  vi.useRealTimers();
});

it("densidade da página chega à tabela (M3)", () => {
  document.documentElement.dataset.density = "compact";
  render(view());
  expect(screen.getByRole("grid").getAttribute("style")).toContain("--row: 36px");
  delete document.documentElement.dataset.density;
});

describe("textos substituíveis (M4)", () => {
  it("na tabela", () => {
    render(view({ selectable: true, rowActions: () => null, labels: { selectAll: "All", actions: "Actions", selectRow: n => `Pick ${n}` } }));
    expect(screen.getByRole("checkbox", { name: "All" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Actions" })).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Pick Ana" })).toBeInTheDocument();
  });
  it("na mensagem de falha do botão", async () => {
    render(<ActionButton failureMessage="Failed" onAction={() => { throw 1; }}>x</ActionButton>);
    await click();
    expect(screen.getByRole("status")).toHaveTextContent("Failed");
  });
  it("a região de avisos é anunciada em português", () => {
    render(<Toaster />);
    expect(screen.getByRole("region").getAttribute("aria-label")).toBe("Avisos (F8)");
  });
});
