import { act, createEvent, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { DataGrid, type DataGridChange, type DataGridColumn, type DataGridProps } from "../src";
import { provarContrato } from "./apoio-contrato";

interface Negocio { id: string; nome: string; valor: number | null; qtd: number | null; data: string | null; etapa: string | null; ativo: boolean; dono: string }
const base: Negocio[] = Array.from({ length: 6 }, (_, i) => ({ id: `n${i}`, nome: `Loja ${i}`, valor: 1000 * i, qtd: i, data: `2026-12-0${i + 1}`, etapa: "neg", ativo: i % 2 === 0, dono: "Lia" }));
// Estreitas, para as sete caberem nos 800 px do jsdom.
const colunas: DataGridColumn<Negocio>[] = ([
  { key: "nome", header: "Nome", validate: v => (v ? null : "Dê um nome") },
  { key: "valor", header: "Valor", type: "money" },
  { key: "qtd", header: "Lojas", type: "number" },
  { key: "data", header: "Fecha em", type: "date" },
  { key: "etapa", header: "Etapa", type: "select", options: [{ value: "neg", label: "Negociação" }, { value: "prop", label: "Proposta" }, { value: "fim", label: "Fechado" }] },
  { key: "ativo", header: "Ativo", type: "checkbox" },
  { key: "dono", header: "Dono", readOnly: true },
] as DataGridColumn<Negocio>[]).map(c => ({ ...c, width: 100 }));
const id = (n: Negocio) => n.id;
const juntar = (rows: Negocio[], changes: DataGridChange<Negocio>[]) => rows.map(r => changes.filter(c => c.id === r.id).reduce((a, c) => ({ ...a, [c.key]: c.value }), r));

let linhas: Negocio[] = [];
function Tela({ salvar, inicio = base, ...props }: Partial<DataGridProps<Negocio>> & { salvar?: DataGridProps<Negocio>["onChange"]; inicio?: Negocio[] }) {
  const [rows, setRows] = useState(inicio);
  linhas = rows;
  return <DataGrid label="Negócios" columns={colunas} rows={rows} getRowId={id} {...props} onChange={async (c, s) => { const falhas = await salvar?.(c, s); const nao = new Set(falhas?.map(f => f.id + f.key)); setRows(r => juntar(r, c.filter(x => !nao.has(x.id + x.key)))); return falhas; }} />;
}
/** O mesmo, sem promessa: a linha muda na hora. */
const mudou = vi.fn();
function Direta({ inicio = base, ...props }: Partial<DataGridProps<Negocio>> & { inicio?: Negocio[] }) {
  const [rows, setRows] = useState(inicio);
  linhas = rows;
  return <DataGrid label="Negócios" columns={colunas} rows={rows} getRowId={id} onChange={(c, s) => { mudou(c, s); setRows(r => juntar(r, c)); }} {...props} />;
}
const celula = (r: number, c: number) => document.querySelector<HTMLElement>(`[data-index="${r}"] [data-c="${c}"]`)!;
const entrar = (r: number, c: number) => { fireEvent.pointerDown(celula(r, c), { button: 0, pointerType: "mouse" }); fireEvent.pointerUp(window); };
const tecla = (key: string, extra = {}) => fireEvent.keyDown(document.activeElement!, { key, ...extra });
const area = (tipo: "copy" | "cut" | "paste", texto = "") => {
  const dados = { "text/plain": texto } as Record<string, string>, alvo = document.activeElement!, evento = createEvent[tipo](alvo, { clipboardData: { getData: (t: string) => dados[t] ?? "", setData: (t: string, v: string) => { dados[t] = v; } } });
  fireEvent(alvo, evento);
  return dados["text/plain"]!;
};
const escrever = (texto: string) => { tecla("F2"); fireEvent.change(document.activeElement!, { target: { value: texto } }); };
const situacao = () => screen.getByRole("status").textContent;

provarContrato("DataGrid", extras => <DataGrid label="Negócios" columns={colunas} rows={base} getRowId={id} onChange={() => {}} onAddRow={() => {}} {...extras} />, ["scroller", "header", "headerCell", "row", "cell", "footer"]);

describe("DataGrid: teclado", () => {
  it("setas, Home, End e Ctrl andam, com um só ponto de Tab", () => {
    render(<Direta />);
    entrar(1, 1);
    expect(celula(1, 1)).toHaveFocus();
    tecla("ArrowRight"); tecla("ArrowDown");
    expect(celula(2, 2)).toHaveFocus();
    tecla("Home");
    expect(celula(2, 0)).toHaveFocus();
    tecla("End");
    expect(celula(2, 6)).toHaveFocus();
    tecla("Home", { ctrlKey: true });
    expect(celula(0, 0)).toHaveFocus();
    tecla("ArrowUp");
    expect(celula(0, 0)).toHaveFocus();
    tecla("End", { ctrlKey: true });
    expect(celula(5, 6)).toHaveFocus();
    expect(document.querySelectorAll('[role="gridcell"][tabindex="0"]')).toHaveLength(1);
  });
  it("Tab passa à linha seguinte; no fim, e depois do Esc, sai da grade", () => {
    render(<Direta />);
    entrar(0, 6);
    expect(tecla("Tab")).toBe(false);
    expect(celula(1, 0)).toHaveFocus();
    expect(tecla("Tab", { shiftKey: true })).toBe(false);
    expect(celula(0, 6)).toHaveFocus();
    tecla("Escape");
    expect(tecla("Tab")).toBe(true);
    entrar(5, 6);
    expect(tecla("Tab")).toBe(true);
  });
  it("Shift+setas e Ctrl+A marcam um intervalo, e o rodapé conta", () => {
    render(<Direta />);
    entrar(1, 1);
    tecla("ArrowRight", { shiftKey: true }); tecla("ArrowDown", { shiftKey: true });
    expect(document.querySelectorAll('[role="gridcell"][aria-selected="true"]')).toHaveLength(4);
    expect(celula(1, 1)).toHaveFocus();
    expect(situacao()).toBe("4 células selecionadas");
    tecla("a", { ctrlKey: true });
    expect(situacao()).toBe("42 células selecionadas");
  });
  it("arrastar com o mouse marca, e Shift+clique estende", () => {
    render(<Direta />);
    entrar(1, 1);
    fireEvent.pointerDown(celula(3, 2), { button: 0, pointerType: "mouse", shiftKey: true });
    expect(situacao()).toBe("6 células selecionadas");
  });
});

describe("DataGrid: editar", () => {
  it("digitar substitui, Enter grava e desce; Tab grava e anda", async () => {
    const user = userEvent.setup();
    render(<Direta />);
    entrar(0, 0);
    await user.keyboard("Padaria{Enter}");
    expect(linhas[0]!.nome).toBe("Padaria");
    expect(celula(1, 0)).toHaveFocus();
    await user.keyboard("Mercado{Tab}1.234,5{Enter}");
    expect(linhas[1]).toMatchObject({ nome: "Mercado", valor: 1234.5 });
    expect(celula(2, 1)).toHaveFocus();
    expect(celula(1, 1)).toHaveTextContent("R$ 1.234,50");
  });
  it("Enter e F2 abrem com o que havia, sem R$; Esc devolve; sair sem mexer não muda nada", async () => {
    mudou.mockClear();
    render(<Direta />);
    entrar(1, 1);
    tecla("Enter");
    expect(document.activeElement).toHaveValue("1000,00");
    fireEvent.change(document.activeElement!, { target: { value: "9" } });
    tecla("Escape");
    expect(celula(1, 1)).toHaveFocus();
    expect(celula(1, 1)).toHaveTextContent("R$ 1.000,00");
    tecla("F2"); tecla("Enter");
    expect(celula(2, 1)).toHaveFocus();
    expect(mudou).not.toHaveBeenCalled();
  });
  it("Alt+Enter quebra linha no texto", () => {
    render(<Direta />);
    entrar(0, 0);
    tecla("F2");
    tecla("Enter", { altKey: true });
    expect(document.activeElement).toHaveValue("Loja 0\n");
    tecla("Enter");
    expect(linhas[0]!.nome).toBe("Loja 0\n");
  });
  it("um acento morto abre o campo, para a letra cair nele", () => {
    render(<Direta />);
    entrar(0, 0);
    expect(tecla("Dead")).toBe(true);
    expect(document.activeElement).toHaveValue("");
    expect(document.activeElement?.tagName).toBe("TEXTAREA");
  });
  it("valor recusado: pelo teclado o campo fica aberto com a mensagem; saindo, o texto fica marcado e não vai para fora", async () => {
    mudou.mockClear();
    render(<Direta />);
    entrar(0, 1);
    escrever("dez reais");
    tecla("Enter");
    const campo = document.activeElement!;
    expect(campo).toHaveValue("dez reais");
    expect(campo).toHaveAttribute("aria-invalid", "true");
    expect(document.getElementById(campo.getAttribute("aria-describedby")!)).toHaveTextContent("Digite um valor, como 1.234,56");
    fireEvent.blur(campo);
    act(() => (campo as HTMLElement).blur());
    expect(celula(0, 1)).toHaveTextContent("dez reais");
    expect(celula(0, 1)).toHaveAttribute("aria-invalid", "true");
    expect(situacao()).toBe("1 célula com valor inválido");
    expect(mudou).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Descartar" }));
    expect(celula(0, 1)).toHaveTextContent("R$ 0,00");
    expect(celula(0, 1)).toHaveFocus();
  });
  it("validate da coluna recusa também ao apagar", () => {
    render(<Direta />);
    entrar(0, 0);
    tecla("Delete");
    expect(celula(0, 0)).toHaveAttribute("aria-invalid", "true");
    expect(linhas[0]!.nome).toBe("Loja 0");
  });
  it("escolha: abre a lista, filtra sem acento e grava o valor; apagar o texto limpa", async () => {
    const user = userEvent.setup();
    render(<Direta />);
    entrar(0, 4);
    tecla("Enter");
    expect(screen.getAllByRole("option").map(o => o.textContent)).toEqual(["Negociação", "Proposta", "Fechado"]);
    expect(screen.getByRole("option", { selected: true })).toHaveTextContent("Negociação");
    await user.keyboard("fec{Enter}");
    expect(linhas[0]!.etapa).toBe("fim");
    expect(celula(1, 4)).toHaveFocus();
    tecla("Enter");
    await user.click(screen.getByRole("option", { name: "Proposta" }));
    expect(linhas[1]!.etapa).toBe("prop");
    expect(celula(1, 4)).toHaveFocus();
    escrever(""); tecla("Enter");
    expect(linhas[1]!.etapa).toBeNull();
  });
  it("marcar: Espaço, Enter e clique na caixa", () => {
    render(<Direta />);
    entrar(0, 5);
    tecla(" ");
    expect(linhas[0]!.ativo).toBe(false);
    tecla("Enter");
    expect(linhas[0]!.ativo).toBe(true);
    fireEvent.click(celula(0, 5).querySelector("[data-caixa]")!);
    expect(linhas[0]!.ativo).toBe(false);
    expect(within(celula(0, 5)).getByText("Não")).toBeInTheDocument();
  });
  it("só leitura: digitar não abre; Enter mostra o texto inteiro sem deixar mudar", () => {
    render(<Direta />);
    entrar(0, 6);
    tecla("x");
    expect(celula(0, 6)).toHaveFocus();
    tecla("Enter");
    expect(document.activeElement).toHaveAttribute("readonly");
    tecla("Enter");
    expect(linhas[0]!.dono).toBe("Lia");
    expect(celula(0, 6)).toHaveAttribute("aria-readonly", "true");
  });
  it("sem onChange, a grade inteira é de leitura", () => {
    render(<DataGrid label="Negócios" columns={colunas} rows={base} getRowId={id} />);
    entrar(0, 0);
    tecla("Delete"); tecla("x");
    expect(celula(0, 0)).toHaveTextContent("Loja 0");
    expect(screen.getByRole("grid")).toHaveAttribute("aria-readonly", "true");
  });
  it("editor e render próprios", () => {
    const columns: DataGridColumn<Negocio>[] = [{ key: "qtd", header: "Lojas", type: "number", render: ({ text }) => <b>{text} lojas</b>, editor: ({ value, commit, cancel, label }) => <><button aria-label={`${label}: mais uma`} onClick={() => commit(Number(value) + 1)} /><button onClick={cancel}>Voltar</button></> }];
    render(<Direta columns={columns} />);
    expect(celula(2, 0)).toHaveTextContent("2 lojas");
    entrar(2, 0);
    tecla("Enter");
    expect(screen.getByRole("button", { name: "Lojas: mais uma" })).toHaveFocus();
    fireEvent.click(document.activeElement!);
    expect(linhas[2]!.qtd).toBe(3);
    expect(celula(2, 0)).toHaveFocus();
  });
  it("com uma linha nova acima, a edição aberta continua na linha certa", () => {
    const ver = vi.fn(), { rerender } = render(<DataGrid label="N" columns={colunas} rows={base} getRowId={id} onChange={ver} />);
    entrar(1, 0);
    escrever("Certa");
    rerender(<DataGrid label="N" columns={colunas} rows={[{ ...base[0]!, id: "nova" }, ...base]} getRowId={id} onChange={ver} />);
    expect(document.activeElement).toHaveValue("Certa");
    tecla("Enter");
    expect(ver.mock.calls[0]![0]).toMatchObject([{ id: "n1", key: "nome", value: "Certa", previous: "Loja 1" }]);
  });
});

it("DataGrid: a célula escolhida segue a linha quando outra entra acima", () => {
  const ver = vi.fn(), { rerender } = render(<DataGrid label="N" columns={colunas} rows={base} getRowId={id} onChange={ver} />);
  entrar(1, 2);
  rerender(<DataGrid label="N" columns={colunas} rows={[{ ...base[0]!, id: "nova" }, ...base]} getRowId={id} onChange={ver} />);
  tecla("Delete");
  expect(ver.mock.calls[0]![0]).toMatchObject([{ id: "n1", key: "qtd", value: null }]);
  expect(celula(2, 2)).toHaveFocus();
});

describe("DataGrid: copiar, colar e preencher", () => {
  it("copia o intervalo como a planilha espera, sem gerar fórmula", () => {
    const inicio = [{ ...base[0]!, nome: "=HYPERLINK(\"x\")", valor: -1234.5 }, { ...base[1]!, nome: "duas\nlinhas" }];
    render(<Direta inicio={inicio} />);
    entrar(0, 0);
    tecla("End", { shiftKey: true }); tecla("ArrowDown", { shiftKey: true });
    expect(area("copy")).toBe("'=HYPERLINK(\"x\")\t-1234,50\t0\t01/12/2026\tNegociação\tSim\tLia\n\"duas\nlinhas\"\t1000,00\t1\t02/12/2026\tNegociação\tNão\tLia");
    expect(situacao()).toBe("14 células copiadas");
  });
  it("cola em um lote só, pula o que é só leitura e marca o que não serve", () => {
    mudou.mockClear();
    render(<Direta />);
    entrar(0, 0);
    area("paste", "A\tR$ 1.234,56\t2\t5/1/2027\tproposta\tnão\tZé\r\n\"B\nb\"\tx\t-3\t31/02/2026\tfechado\tsim\tZé\r\n");
    expect(mudou).toHaveBeenCalledOnce();
    expect(mudou.mock.calls[0]![1]).toBe("paste");
    expect(linhas[0]).toMatchObject({ nome: "A", valor: 1234.56, qtd: 2, data: "2027-01-05", etapa: "prop", ativo: false, dono: "Lia" });
    expect(linhas[1]).toMatchObject({ nome: "B\nb", valor: 1000, qtd: -3, data: "2026-12-02", etapa: "fim", ativo: true });
    expect(celula(1, 1)).toHaveTextContent("x");
    expect(celula(1, 3)).toHaveAttribute("aria-invalid", "true");
    expect(situacao()).toBe("2 células com valor inválido");
    expect(document.querySelectorAll('[role="gridcell"][aria-selected="true"]')).toHaveLength(14);
  });
  it("o que não cabe na grade é contado, e um valor enche a seleção", () => {
    render(<Direta />);
    entrar(5, 1);
    area("paste", "1\n2\n3");
    expect(situacao()).toBe("1 célula alterada, 2 ignoradas");
    entrar(0, 1);
    tecla("ArrowDown", { shiftKey: true }); tecla("ArrowDown", { shiftKey: true });
    area("paste", "7");
    expect(linhas.map(l => l.valor)).toEqual([7, 7, 7, 3000, 4000, 1]);
  });
  it("copiar e colar aqui dentro devolve o texto com = igual", () => {
    render(<Direta inicio={[{ ...base[0]!, nome: "=1+1" }, base[1]!]} />);
    entrar(0, 0);
    const texto = area("copy");
    tecla("ArrowDown");
    area("paste", texto);
    expect(linhas[1]!.nome).toBe("=1+1");
  });
  it("recortar copia e limpa", () => {
    render(<Direta />);
    entrar(3, 2);
    expect(area("cut")).toBe("3");
    expect(linhas[3]!.qtd).toBeNull();
  });
  it("Ctrl+D e Ctrl+R preenchem; entre tipos diferentes, passa pelo texto", () => {
    render(<Direta />);
    entrar(1, 1);
    tecla("ArrowDown", { shiftKey: true }); tecla("ArrowDown", { shiftKey: true });
    tecla("d", { ctrlKey: true });
    expect(linhas.map(l => l.valor)).toEqual([0, 1000, 1000, 1000, 4000, 5000]);
    entrar(2, 0); tecla("ArrowRight", { shiftKey: true });
    tecla("r", { ctrlKey: true });
    expect(celula(2, 1)).toHaveTextContent("Loja 2");
    expect(celula(2, 1)).toHaveAttribute("aria-invalid", "true");
  });
});

describe("DataGrid: desfazer", () => {
  it("volta e refaz o lote inteiro, inclusive o texto inválido", () => {
    render(<Direta />);
    entrar(0, 1);
    area("paste", "5\nx");
    tecla("z", { ctrlKey: true });
    expect(linhas[0]!.valor).toBe(0);
    expect(celula(1, 1)).toHaveTextContent("R$ 1.000,00");
    expect(mudou.mock.lastCall![1]).toBe("undo");
    tecla("z", { ctrlKey: true, shiftKey: true });
    expect(linhas[0]!.valor).toBe(5);
    expect(celula(1, 1)).toHaveTextContent("x");
    tecla("y", { ctrlKey: true });
    expect(linhas[0]!.valor).toBe(5);
  });
});

describe("DataGrid: salvar", () => {
  const adiar = () => { let resolver!: (v?: unknown) => void, recusar!: (e: unknown) => void; const promessa = new Promise<never>((r, x) => { resolver = r as never; recusar = x; }); return { promessa, resolver, recusar }; };
  it("mostra o valor novo enquanto salva, e depois diz que salvou", async () => {
    const a = adiar();
    render(<Tela salvar={() => a.promessa} />);
    entrar(0, 0); escrever("Nova"); tecla("Enter");
    expect(celula(0, 0)).toHaveTextContent("Nova");
    expect(celula(0, 0)).toHaveAttribute("data-nota", "saving");
    expect(situacao()).toBe("Salvando 1 célula…");
    await act(async () => a.resolver());
    expect(celula(0, 0)).not.toHaveAttribute("data-nota");
    expect(celula(0, 0)).toHaveTextContent("Nova");
    expect(situacao()).toBe("Alterações salvas");
  });
  it("falhou: guarda o digitado, diz sem termo técnico e repete", async () => {
    const salvar = vi.fn().mockRejectedValueOnce(new Error("TypeError: fetch")).mockResolvedValue(undefined);
    render(<Tela salvar={salvar} />);
    entrar(0, 0); escrever("Nova"); tecla("Enter");
    await waitFor(() => expect(celula(0, 0)).toHaveAttribute("data-nota", "error"));
    expect(celula(0, 0)).toHaveTextContent("Nova");
    expect(situacao()).toBe("1 célula não foi salva");
    tecla("ArrowUp");
    expect(document.getElementById(celula(0, 0).getAttribute("aria-describedby")!)).toHaveTextContent("Não foi possível salvar. Tente de novo.");
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Tentar de novo" })));
    expect(salvar.mock.calls[1]).toMatchObject([[{ id: "n0", key: "nome", value: "Nova", previous: "Loja 0" }], "retry"]);
    expect(linhas[0]!.nome).toBe("Nova");
    expect(celula(0, 0)).toHaveFocus();
  });
  it("falha de só algumas células do lote", async () => {
    render(<Tela salvar={async c => c.filter(x => x.id === "n1").map(({ id, key }) => ({ id, key, message: "Valor acima do limite" }))} />);
    entrar(0, 1);
    await act(async () => { area("paste", "10\n20\n30"); });
    expect(linhas.slice(0, 3).map(l => l.valor)).toEqual([10, 1000, 30]);
    expect(celula(1, 1)).toHaveTextContent("R$ 20,00");
    fireEvent.click(screen.getByRole("button", { name: "Mostrar" }));
    expect(celula(1, 1)).toHaveFocus();
    expect(screen.getByText("Valor acima do limite")).toBeInTheDocument();
  });
  it("a mesma célula espera o envio anterior, e vale o último valor", async () => {
    const a = adiar(), b = adiar(), ordem: unknown[] = [];
    render(<Tela salvar={c => { ordem.push(c[0]!.value); return ordem.length === 1 ? a.promessa : b.promessa; }} />);
    entrar(0, 0); escrever("Um"); tecla("Enter"); tecla("ArrowUp"); escrever("Dois"); tecla("Enter");
    expect(ordem).toEqual(["Um"]);
    expect(celula(0, 0)).toHaveTextContent("Dois");
    await act(async () => a.recusar(new Error()));
    expect(ordem).toEqual(["Um", "Dois"]);
    // A falha do valor que já foi trocado não interessa mais.
    expect(celula(0, 0)).toHaveTextContent("Dois");
    expect(celula(0, 0)).toHaveAttribute("data-nota", "saving");
    await act(async () => b.resolver());
    expect(linhas[0]!.nome).toBe("Dois");
    expect(celula(0, 0)).not.toHaveAttribute("data-nota");
  });
  it("desfazer durante o salvamento manda o valor antigo de volta", async () => {
    const a = adiar(), salvar = vi.fn(() => (salvar.mock.calls.length === 1 ? a.promessa : undefined)) as unknown as ReturnType<typeof vi.fn> & DataGridProps<Negocio>["onChange"];
    render(<Tela salvar={salvar as never} />);
    entrar(0, 0); escrever("Nova"); tecla("Enter"); tecla("z", { ctrlKey: true });
    await act(async () => a.resolver());
    expect(linhas[0]!.nome).toBe("Loja 0");
  });
});

describe("DataGrid: situações da tabela", () => {
  it("linha nova recebe o foco, mesmo a partir do vazio", async () => {
    function Vazia() {
      const [rows, setRows] = useState<Negocio[]>([]);
      return <DataGrid label="N" columns={colunas} rows={rows} getRowId={id} onChange={() => {}} onAddRow={async () => { await null; setRows(r => [{ ...base[0]!, id: "z" }, ...r]); return "z"; }} />;
    }
    render(<Vazia />);
    expect(situacao()).toBe("Nada por aqui ainda");
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Nova linha" })));
    expect(celula(0, 0)).toHaveFocus();
  });
  it("carregando, erro com repetir, e erro de atualização com os dados à vista", () => {
    const onRetry = vi.fn(), { rerender } = render(<DataGrid label="N" columns={colunas} rows={undefined} getRowId={id} loading />);
    const regiao = screen.getByRole("status");
    expect(regiao).toHaveTextContent("Carregando…");
    rerender(<DataGrid label="N" columns={colunas} rows={undefined} getRowId={id} error={new Error()} onRetry={onRetry} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível carregar os dados");
    fireEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));
    rerender(<DataGrid label="N" columns={colunas} rows={base} getRowId={id} error={new Error()} onRetry={onRetry} />);
    expect(screen.getByRole("status")).toBe(regiao);
    expect(regiao).toHaveTextContent("Não foi possível atualizar os dados");
    fireEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));
    expect(onRetry).toHaveBeenCalledTimes(2);
  });
  it("a linha ativa some: o foco fica na grade", () => {
    const { rerender } = render(<DataGrid label="N" columns={colunas} rows={base} getRowId={id} onChange={() => {}} />);
    entrar(5, 0);
    rerender(<DataGrid label="N" columns={colunas} rows={base.slice(0, 2)} getRowId={id} onChange={() => {}} />);
    expect(celula(1, 0)).toHaveFocus();
    rerender(<DataGrid label="N" columns={colunas} rows={[]} getRowId={id} onChange={() => {}} />);
    expect(document.activeElement).not.toBe(document.body);
  });
  it("largura pelo teclado, avisada para guardar", () => {
    const ver = vi.fn();
    render(<Direta onColumnWidthsChange={ver} defaultColumnWidths={{ nome: 200 }} />);
    const divisa = screen.getByRole("separator", { name: "Largura de Nome" });
    expect(divisa).toHaveAttribute("aria-valuenow", "200");
    fireEvent.keyDown(divisa, { key: "ArrowRight" });
    expect(ver).toHaveBeenLastCalledWith({ nome: 208 });
    expect(divisa).toHaveAttribute("aria-valuenow", "208");
  });
  it("10.000 × 20: só o que está à vista existe na página", () => {
    const columns = Array.from({ length: 20 }, (_, i) => ({ key: `c${i}`, header: `C${i}`, width: 140 }));
    const rows = Array.from({ length: 10_000 }, (_, i) => Object.fromEntries([["id", String(i)], ...columns.map(c => [c.key, `${i}`])]));
    render(<DataGrid label="N" columns={columns} rows={rows} getRowId={r => r.id as string} onChange={() => {}} freezeFirstColumn />);
    expect(document.querySelectorAll('[role="gridcell"]').length).toBeLessThan(300);
    entrar(0, 0);
    tecla("End", { ctrlKey: true });
    expect(celula(9999, 19)).toHaveFocus();
    expect(screen.getByRole("grid")).toHaveAttribute("aria-rowcount", "10001");
  });
});
