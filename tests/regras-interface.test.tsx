import { act, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionButton, DataTable, Field, Toaster, toast, type Column, type DataTableProps } from "../src";
import { exibir } from "../src/componentes/data-table/exibir";

interface Row { id: string; nome: string }
const columns: Column<Row>[] = [{ key: "nome", header: "Nome" }];
const rows: Row[] = [{ id: "1", nome: "Ana" }];
const view = (p: Partial<DataTableProps<Row>> = {}) => <DataTable label="t" columns={columns} rows={rows} getRowId={r => r.id} {...p} />;
const click = async (name?: string) => act(async () => { fireEvent.click(screen.getByRole("button", name ? { name } : undefined)); });

describe("avisos", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => { act(() => toast.dismiss()); act(() => { vi.runAllTimers(); }); vi.useRealTimers(); });
  const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
  const titles = () => [...document.querySelectorAll("li [data-title]")].map(n => n.textContent);
  const desfazer = { label: "Desfazer", onAction: () => {} };

  it("com ação, não some por tempo", async () => {
    render(<Toaster />);
    act(() => { toast({ title: "Arquivada", action: desfazer }); });
    await wait(20_000);
    expect(titles()).toEqual(["Arquivada"]);
  });
  it("com ação e durationMs, respeita o tempo pedido", async () => {
    render(<Toaster />);
    act(() => { toast({ title: "Arquivada", action: desfazer, durationMs: 1000 }); });
    await wait(1300);
    expect(titles()).toEqual([]);
  });
  it("um erro aparece na hora, por mais avisos que haja, e não tira nenhum", async () => {
    render(<Toaster />);
    act(() => { for (const title of ["1", "2", "3"]) toast({ title, action: desfazer }); toast({ title: "Falhou", tone: "danger" }); });
    expect(titles()).toEqual(["1", "2", "3", "Falhou"]);
    await wait(20_000);
    expect(titles()).toEqual(["1", "2", "3", "Falhou"]);
  });
  it("com o foco em um aviso, outro dá lugar no lugar dele", async () => {
    render(<Toaster />);
    act(() => { for (const title of ["1", "2", "3"]) toast({ title, action: desfazer }); });
    const usado = screen.getAllByRole("button", { name: "Desfazer" })[0]!;
    act(() => usado.focus());
    act(() => { toast({ title: "4", action: desfazer }); });
    await wait(20_000);
    expect(titles()).toEqual(["1", "3", "4"]);
    expect(usado).toHaveFocus();
  });
  it("com o foco visível nos avisos, o tempo para; ao sair, volta a contar", async () => {
    render(<Toaster />);
    act(() => { toast({ title: "Salvo" }); });
    const fechar = screen.getByRole("button", { name: "Fechar" });
    act(() => fechar.focus());
    await wait(20_000);
    expect(titles()).toEqual(["Salvo"]);
    act(() => fechar.blur());
    await wait(5400);
    expect(titles()).toEqual([]);
  });
  it("só danger interrompe o leitor de tela, e o anúncio separa título e detalhe", async () => {
    render(<Toaster />);
    act(() => { toast({ title: "Salvo", description: "Tudo certo", tone: "success" }); toast({ title: "Falhou", tone: "danger" }); });
    await wait(100);
    const live = (value: string) => [...document.querySelectorAll(`[aria-live="${value}"]`)].map(n => n.textContent).join("|");
    expect(live("polite")).toContain("Salvo Tudo certo");
    expect(live("assertive")).toContain("Falhou");
    expect(live("assertive")).not.toContain("Salvo");
  });
});

describe("ActionButton", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("com aria-label, o nome começa pelo texto visível de cada estado", async () => {
    render(<ActionButton aria-label="Excluir Ana" onAction={() => { throw new Error("x"); }}>Excluir</ActionButton>);
    expect(screen.getByRole("button")).toHaveAccessibleName("Excluir Ana");
    await click();
    expect(screen.getByRole("button")).toHaveAccessibleName("Tentar de novo Excluir Ana");
  });
  it("anuncia a espera", async () => {
    render(<ActionButton onAction={() => new Promise<void>(() => {})}>Salvar</ActionButton>);
    await click();
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    await act(() => vi.advanceTimersByTimeAsync(200));
    expect(screen.getByRole("status")).toHaveTextContent("Aguarde…");
  });
  it("não lê em voz alta o erro técnico do navegador, mas lê o do sistema", async () => {
    class ApiError extends Error { override name = "ApiError"; }
    const { unmount } = render(<ActionButton onAction={() => { throw new TypeError("Failed to fetch"); }}>Salvar</ActionButton>);
    await click();
    expect(screen.getByRole("status")).toHaveTextContent("Não foi possível concluir. Tente de novo.");
    unmount();
    render(<ActionButton onAction={() => { throw new ApiError("CPF já cadastrado"); }}>Salvar</ActionButton>);
    await click();
    expect(screen.getByRole("status")).toHaveTextContent("CPF já cadastrado");
  });
});

describe("Field obrigatório", () => {
  it("mostra a marca sem mudar o nome do campo", () => {
    render(<Field label="Nome" required />);
    expect(screen.getByText("(obrigatório)")).toBeInTheDocument();
    expect(screen.getByRole("textbox")).toHaveAccessibleName("Nome");
  });
  it("a marca é substituível, e o campo opcional não a tem", () => {
    render(<><Field label="A" required requiredLabel="*" /><Field label="B" /></>);
    expect(screen.getByText("*")).toBeInTheDocument();
    expect(screen.queryByText("(obrigatório)")).toBeNull();
  });
});

describe("DataTable", () => {
  it("a região de anúncio é a mesma ao carregar, esvaziar e receber dados", () => {
    const { rerender } = render(view({ rows: undefined, loading: true }));
    const region = screen.getByRole("status");
    expect(region).toHaveTextContent("Carregando…");
    rerender(view({ rows: [], emptyMessage: "Fila vazia" }));
    expect(screen.getByRole("status")).toBe(region);
    expect(region).toHaveTextContent("Fila vazia");
    rerender(view());
    expect(screen.getByRole("status")).toBe(region);
    expect(region).toBeEmptyDOMElement();
  });

  it.each([["carga", undefined], ["atualização", rows]])("tentar de novo na falha de %s não perde o foco", async (_n, dados) => {
    function Tela() {
      const [falhou, setFalhou] = useState(true);
      return view({ rows: dados, error: falhou ? "x" : undefined, loading: !falhou, onRetry: () => setFalhou(false) });
    }
    render(<Tela />);
    screen.getByRole("button", { name: "Tentar de novo" }).focus();
    await click("Tentar de novo");
    expect(document.activeElement).not.toBe(document.body);
  });
  it("quem já saiu da tabela não tem o foco puxado de volta", async () => {
    const { rerender } = render(<><input aria-label="busca" />{view({ rows: undefined, error: "x", onRetry: () => {} })}</>);
    await click("Tentar de novo");
    screen.getByLabelText("busca").focus();
    rerender(<><input aria-label="busca" />{view({ rows: undefined, loading: true })}</>);
    expect(screen.getByLabelText("busca")).toHaveFocus();
  });

  it("em toque, a linha compacta tem 44 px, para o botão não invadir a de baixo", () => {
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: query === "(pointer: coarse)", addEventListener() {}, removeEventListener() {} }));
    render(view({ density: "compact" }));
    expect(screen.getByRole("grid").getAttribute("style")).toContain("--row: 44px");
    vi.unstubAllGlobals();
  });

  it("valores sem cell saem em português", () => {
    expect(exibir(1234.5678)).toBe("1.234,5678");
    expect(exibir(2026)).toBe("2026");
    expect([exibir(true), exibir(false)]).toEqual(["Sim", "Não"]);
    expect(exibir(new Date(2026, 0, 15))).toBe("15/01/2026");
    expect([exibir(null), exibir(undefined), exibir(new Date("x")), exibir(NaN)]).toEqual([null, null, null, null]);
    expect(exibir("")).toBe("");
  });
});
