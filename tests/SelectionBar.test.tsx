import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useRef, useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DataTable, SelectionBar, type Column, type SelectionBarAction, type SelectionBarProps } from "../src";
import { distribuir } from "../src/componentes/selection-bar/useCaber";
import { provarContrato } from "./apoio-contrato";

const nomes = ["Ana", "Bruno", "Carla", "Davi", "Érica", "Fábio"];
const itens = nomes.map((label, i) => ({ id: String(i + 1), label }));
const noun = ["cliente", "clientes"] as const;
const arquivar = (extra: Partial<SelectionBarAction> = {}): SelectionBarAction => ({ id: "arquivar", label: "Arquivar", done: ["arquivado", "arquivados"], onAction: () => {}, ...extra });
const barra = (p: Partial<SelectionBarProps> = {}) => <SelectionBar count={3} noun={noun} actions={[arquivar()]} onClear={() => {}} {...p} />;
const regiao = () => screen.queryByRole("region", { name: "Ações da seleção" });
const botao = (name: string | RegExp) => screen.getByRole("button", { name });

/** Uma lista comum, com a seleção na tela, como num sistema. */
function Tela({ acoes = [arquivar()], ...p }: { acoes?: SelectionBarAction[] } & Partial<SelectionBarProps>) {
  const [ids, setIds] = useState<string[]>([]), caixa = useRef<HTMLDivElement>(null);
  return (
    <>
      <button type="button">fora</button>
      <div ref={caixa}>
        {itens.map(i => <button key={i.id} type="button" data-row-id={i.id} aria-pressed={ids.includes(i.id)} onClick={() => setIds(v => (v.includes(i.id) ? v.filter(x => x !== i.id) : [...v, i.id]))}>{i.label}</button>)}
        <input aria-label="busca" />
        <SelectionBar container={caixa} count={ids.length} noun={noun} actions={acoes} onClear={() => setIds([])} items={itens.filter(i => ids.includes(i.id))} onRemoveItem={id => setIds(v => v.filter(x => x !== id))} {...p} />
      </div>
    </>
  );
}
const marcar = async (...quais: string[]) => { for (const q of quais) await userEvent.click(botao(q)); };

provarContrato("SelectionBar", extras => barra({ ...extras, items: itens.slice(0, 3), total: 340, onSelectAll: () => {} } as Partial<SelectionBarProps>), ["bar", "count", "action", "clear"]);

describe("SelectionBar", () => {
  it("só existe com itens na seleção, e some ao limpar", async () => {
    render(<Tela />);
    expect(regiao()).toBeNull();
    await marcar("Ana");
    expect(regiao()).toHaveTextContent("1 cliente");
    await marcar("Bruno");
    expect(regiao()).toHaveTextContent("2 clientes");
    await userEvent.click(botao("Limpar seleção"));
    expect(regiao()).toBeNull();
  });

  it("“Selecionar os 340” aparece enquanto falta alguém", async () => {
    const onSelectAll = vi.fn(), { rerender } = render(barra({ total: 340, onSelectAll }));
    await userEvent.click(botao("Selecionar os 340"));
    expect(onSelectAll).toHaveBeenCalledOnce();
    rerender(barra({ count: 340, total: 340, onSelectAll }));
    expect(screen.queryByRole("button", { name: /Selecionar os/ })).toBeNull();
  });

  it("até quatro ações à vista; a de perigo fica por último e as outras vão para “Mais”", async () => {
    const actions = ["Um", "Dois", "Três", "Quatro", "Cinco"].map((label): SelectionBarAction => ({ id: label, label, onAction: () => {} }));
    actions.splice(1, 0, { id: "x", label: "Excluir", tone: "danger", onAction: () => {} });
    render(barra({ actions }));
    const nomes = within(regiao()!).getAllByRole("button").map(b => b.textContent);
    expect(nomes.slice(-5)).toEqual(["Um", "Dois", "Três", "Mais", "Excluir"]);
    await userEvent.click(botao("Mais"));
    expect(screen.getAllByRole("menuitem").map(m => m.textContent)).toEqual(["Quatro", "Cinco"]);
  });

  it("a conta do que cabe tira primeiro ações, depois “Selecionar”, e guarda o perigo só quando há espaço", () => {
    const m = { fixo: 150, todos: 130, comuns: [100, 100, 100, 100], perigos: [90], mais: 70, acoes: 80, risco: 13, vao: 2 };
    expect(distribuir(m, 2000)).toEqual({ comuns: 3, perigos: 1, todos: true });
    expect(distribuir(m, 600)).toEqual({ comuns: 2, perigos: 0, todos: true });
    expect(distribuir(m, 450)).toEqual({ comuns: 2, perigos: 0, todos: false });
    expect(distribuir(m, 280)).toEqual({ comuns: 0, perigos: 0, todos: false });
    expect(distribuir({ ...m, comuns: [100], perigos: [] }, 2000)).toEqual({ comuns: 1, perigos: 0, todos: true });
  });

  it("só uma ação pode ser a principal", () => {
    render(barra({ actions: [arquivar({ tone: "primary" }), { id: "b", label: "Etiquetar", tone: "primary", onAction: () => {} }] }));
    expect(botao("Arquivar").className).toMatch(/primary/);
    expect(botao("Etiquetar").className).not.toMatch(/primary/);
  });
});

describe("SelectionBar, ao agir", () => {
  it("enquanto executa, as outras esperam sem perder o foco, e o clique repetido não vale", async () => {
    let fim!: () => void;
    const onAction = vi.fn(() => new Promise<void>(r => { fim = r; })), outra = vi.fn();
    render(barra({ actions: [arquivar({ onAction }), { id: "b", label: "Etiquetar", onAction: outra }] }));
    await userEvent.click(botao("Arquivar"));
    await userEvent.click(botao("Arquivar"));
    await userEvent.click(botao("Etiquetar"));
    expect([onAction.mock.calls.length, outra.mock.calls.length]).toEqual([1, 0]);
    for (const nome of ["Arquivar", "Etiquetar"]) { expect(botao(nome)).toHaveAttribute("aria-disabled", "true"); expect(botao(nome)).not.toBeDisabled(); }
    await act(async () => fim());
    expect(regiao()).toHaveTextContent("3 clientes arquivados");
  });

  it("concluída, a barra fica com “Desfazer” mesmo quando a seleção esvazia; uma seleção nova a leva de volta", async () => {
    const undo = vi.fn(), { rerender } = render(barra({ count: 2, actions: [arquivar({ undo })] }));
    await userEvent.click(botao("Arquivar"));
    rerender(barra({ count: 0, actions: [arquivar({ undo })] }));
    expect(regiao()).toHaveTextContent("2 clientes arquivados");
    await userEvent.click(botao("Desfazer"));
    expect(undo).toHaveBeenCalledOnce();
    expect(regiao()).toBeNull();
    rerender(barra({ count: 1, actions: [arquivar({ undo })] }));
    await userEvent.click(botao("Arquivar"));
    expect(regiao()).toHaveTextContent("1 cliente arquivado");
    rerender(barra({ count: 2, actions: [arquivar({ undo })] }));
    expect(regiao()).not.toHaveTextContent("arquivado");
    expect(regiao()).toHaveTextContent("2 clientes");
  });

  it("sem promessa e sem texto de conclusão, não inventa resultado", async () => {
    render(barra({ actions: [{ id: "e", label: "Editar", onAction: () => {} }] }));
    await userEvent.click(botao("Editar"));
    expect(regiao()).toHaveTextContent("3 clientes");
    expect(regiao()).not.toHaveTextContent("Feito");
  });

  it("parte falhou: conta os dois lados e tenta de novo só os que falharam", async () => {
    const onAction = vi.fn(async ({ retry }: { retry: boolean }) => (retry ? {} : { failed: ["2", "3"] }));
    render(barra({ count: 6, items: itens, actions: [arquivar({ onAction })] }));
    await userEvent.click(botao("Arquivar"));
    expect(regiao()).toHaveTextContent("4 arquivados, 2 falharam");
    await userEvent.click(botao("Tentar de novo (2)"));
    expect(onAction.mock.calls.map(c => c[0])).toEqual([{ ids: ["1", "2", "3", "4", "5", "6"], retry: false }, { ids: ["2", "3"], retry: true }]);
    expect(regiao()).toHaveTextContent("2 clientes arquivados");
  });

  it("promessa que falha: diz o que houve, sem texto técnico, e oferece repetir", async () => {
    const onAction = vi.fn().mockRejectedValueOnce(new TypeError("Failed to fetch")).mockResolvedValueOnce(undefined);
    render(barra({ actions: [arquivar({ onAction })] }));
    await userEvent.click(botao("Arquivar"));
    expect(regiao()).toHaveTextContent("Não foi possível concluir “Arquivar”. Tente de novo.");
    expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível concluir");
    await userEvent.click(botao("Tentar de novo"));
    expect(regiao()).toHaveTextContent("3 clientes arquivados");
  });

  it("com itens que o sistema não informou por inteiro, não finge saber os ids", async () => {
    const onAction = vi.fn();
    render(barra({ count: 340, items: itens, actions: [arquivar({ onAction })] }));
    await userEvent.click(botao("Arquivar"));
    expect(onAction).toHaveBeenCalledWith({ ids: undefined, retry: false });
  });

  it("o segundo clique de um duplo clique não responde à pergunta que apareceu embaixo dele", () => {
    const onAction = vi.fn();
    render(barra({ actions: [{ id: "x", label: "Excluir", tone: "danger", confirm: true, onAction }] }));
    fireEvent.click(screen.getByRole("button", { name: "Excluir" }), { detail: 1, clientX: 80 });
    const confirmar = screen.getByRole("button", { name: "Excluir" });
    fireEvent.click(confirmar, { detail: 2, clientX: 81 });
    expect(onAction).not.toHaveBeenCalled();
    fireEvent.click(confirmar, { detail: 1, clientX: 180 });
    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it("um clique solto no mesmo ponto, logo depois da troca, não aciona o que nasceu ali; em outro ponto, aciona", async () => {
    const undo = vi.fn();
    render(barra({ actions: [arquivar({ undo })] }));
    await act(async () => { fireEvent.click(botao("Arquivar"), { detail: 1, clientX: 100, clientY: 20 }); });
    const desfazer = await screen.findByRole("button", { name: "Desfazer" });
    fireEvent.click(desfazer, { detail: 1, clientX: 103, clientY: 21 });
    expect(undo).not.toHaveBeenCalled();
    await act(async () => { fireEvent.click(desfazer, { detail: 1, clientX: 160, clientY: 20 }); });
    expect(undo).toHaveBeenCalledOnce();
  });

  it("depois de uma ação pelo teclado, o primeiro clique vale na hora", async () => {
    const undo = vi.fn();
    render(barra({ actions: [arquivar({ undo })] }));
    await act(async () => { fireEvent.click(botao("Arquivar"), { detail: 0, clientX: 100 }); });
    await act(async () => { fireEvent.click(await screen.findByRole("button", { name: "Desfazer" }), { detail: 1, clientX: 101 }); });
    expect(undo).toHaveBeenCalledOnce();
  });

  it("confirmação: começa em “Cancelar”, Esc volta à ação, e confirmar executa", async () => {
    const onAction = vi.fn();
    render(barra({ actions: [{ id: "x", label: "Excluir", tone: "danger", confirm: true, done: ["excluído", "excluídos"], onAction }] }));
    await userEvent.click(botao("Excluir"));
    expect(regiao()).toHaveTextContent("Excluir 3 clientes?");
    expect(botao("Cancelar")).toHaveFocus();
    await userEvent.keyboard("{Escape}");
    expect(onAction).not.toHaveBeenCalled();
    expect(botao("Excluir")).toHaveFocus();
    await userEvent.keyboard("{Enter}{Tab}{Enter}");
    expect(onAction).toHaveBeenCalledOnce();
    expect(regiao()).toHaveTextContent("3 clientes excluídos");
  });
});

describe("SelectionBar, teclado e voz", () => {
  it("Esc limpa só com o foco na lista ou na barra, e nunca de dentro de um campo", async () => {
    render(<Tela />);
    await marcar("Ana", "Bruno");
    act(() => botao("fora").focus());
    await userEvent.keyboard("{Escape}");
    act(() => screen.getByLabelText("busca").focus());
    await userEvent.keyboard("{Escape}");
    expect(regiao()).toHaveTextContent("2 clientes");
    act(() => botao("Bruno").focus());
    await userEvent.keyboard("{Escape}");
    expect(regiao()).toBeNull();
    expect(botao("Bruno")).toHaveFocus();
  });

  it("Esc com o menu aberto fecha o menu, e só o seguinte limpa", async () => {
    const acoes = ["A", "B", "C", "D", "E"].map((label): SelectionBarAction => ({ id: label, label, onAction: () => {} }));
    render(<Tela acoes={acoes} />);
    await marcar("Ana");
    await userEvent.click(botao("Mais"));
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).toBeNull();
    expect(regiao()).not.toBeNull();
    act(() => botao("Mais").focus());
    await userEvent.keyboard("{Escape}");
    expect(regiao()).toBeNull();
  });

  it("o atalho leva à primeira ação e, de novo, devolve ao item de onde se saiu", async () => {
    render(<Tela />);
    await marcar("Ana", "Carla");
    await userEvent.keyboard("{F6}");
    expect(botao("Arquivar")).toHaveFocus();
    await userEvent.keyboard("{F6}");
    expect(botao("Carla")).toHaveFocus();
  });

  it("ao limpar pela barra, o foco volta à lista", async () => {
    render(<Tela />);
    await marcar("Ana");
    act(() => botao("Limpar seleção").focus());
    await userEvent.keyboard("{Enter}");
    expect(botao("Ana")).toHaveFocus();
  });

  describe("voz", () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());
    it("a contagem é falada com atraso, uma vez por sequência de cliques", () => {
      const ditas: string[] = [], { rerender } = render(barra({ count: 0 }));
      const voz = screen.getByRole("status"), olho = new MutationObserver(() => ditas.push(voz.textContent!));
      expect(voz).toBeEmptyDOMElement();
      olho.observe(voz, { childList: true, characterData: true, subtree: true });
      for (const count of [1, 2, 3]) { rerender(barra({ count })); act(() => { vi.advanceTimersByTime(200); }); }
      expect(voz).toBeEmptyDOMElement();
      act(() => { vi.advanceTimersByTime(1000); });
      expect(screen.getByRole("status")).toBe(voz);
      expect(voz).toHaveTextContent("3 clientes na seleção. F6 leva às ações.");
      olho.disconnect();
      rerender(barra({ count: 0 }));
      act(() => { vi.advanceTimersByTime(1000); });
      expect(voz).toHaveTextContent("Seleção limpa");
    });
  });
});

describe("SelectionBar, sobre o que a ação vale", () => {
  it("a contagem abre a lista dos selecionados, e cada um pode sair", async () => {
    render(<Tela />);
    await marcar("Ana", "Bruno", "Carla");
    await userEvent.click(botao(/^3 clientes/));
    const painel = screen.getByRole("group", { name: "Itens selecionados" });
    expect(within(painel).getAllByRole("listitem").map(li => li.textContent)).toEqual(["Ana", "Bruno", "Carla"]);
    expect(within(painel).getByRole("button", { name: "Tirar Ana da seleção" })).toHaveFocus();
    await userEvent.keyboard("{ArrowDown}{Enter}");
    expect(within(painel).getByRole("button", { name: "Tirar Carla da seleção" })).toHaveFocus();
    expect(regiao()).toHaveTextContent("2 clientes");
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("group", { name: "Itens selecionados" })).toBeNull();
    expect(regiao()).not.toBeNull();
    expect(botao(/^2 clientes/)).toHaveFocus();
  });

  it("sem itens, é só a contagem; com lista incompleta, diz quantos faltam", async () => {
    const { rerender } = render(barra());
    expect(screen.queryByRole("button", { name: /^3 clientes/ })).toBeNull();
    rerender(barra({ count: 340, items: itens }));
    await userEvent.click(botao(/^340 clientes/));
    expect(screen.getByRole("group", { name: "Itens selecionados" })).toHaveTextContent("e mais 334");
  });

  it("aceita um painel próprio", async () => {
    render(barra({ renderItems: () => <p>Meu painel</p> }));
    await userEvent.click(botao(/^3 clientes/));
    expect(screen.getByText("Meu painel")).toBeInTheDocument();
  });

  it("ação que não vale para todos: diz quantos no botão, por quê, e marca as linhas", async () => {
    const onAction = vi.fn();
    render(<Tela acoes={[arquivar({ affects: ["1", "3"], reason: n => (n === 1 ? "já está" : "já estão"), onAction })]} />);
    await marcar("Ana", "Bruno", "Carla");
    const acao = botao("Arquivar 2");
    // A dica abre pelo foco só para quem vem pelo teclado.
    for (let i = 0; i < 12 && document.activeElement !== acao; i++) await userEvent.tab();
    expect(acao).toHaveFocus();
    expect(await screen.findByRole("tooltip")).toHaveTextContent("1 não pode ser arquivado: já está");
    const marcas = () => ["Ana", "Bruno", "Carla", "Davi"].map(n => botao(n).dataset.preview);
    expect(marcas()).toEqual(["in", "out", "in", undefined]);
    await userEvent.click(acao);
    expect(onAction).toHaveBeenCalledWith({ ids: ["1", "3"], retry: false });
    expect(regiao()).toHaveTextContent("2 clientes arquivados");
    expect(marcas()).toEqual([undefined, undefined, undefined, undefined]);
  });

  it("ação que não vale para ninguém espera, com o motivo", async () => {
    const onAction = vi.fn();
    render(barra({ actions: [arquivar({ affects: [], reason: "já estão", onAction })] }));
    expect(botao("Arquivar")).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(botao("Arquivar"));
    expect(onAction).not.toHaveBeenCalled();
  });
});

describe("SelectionBar com DataTable", () => {
  const columns: Column<(typeof itens)[number]>[] = [{ key: "label", header: "Nome" }], id = (i: (typeof itens)[number]) => i.id;
  function Tabela() {
    const [ids, setIds] = useState<string[]>([]), [linhas, setLinhas] = useState(itens), caixa = useRef<HTMLDivElement>(null);
    return (
      <div ref={caixa} data-testid="caixa">
        <DataTable label="Clientes" columns={columns} rows={linhas} getRowId={id} selectable selectedIds={ids} onSelectedIdsChange={setIds} />
        <SelectionBar container={caixa} count={ids.length} noun={noun} onClear={() => setIds([])} actions={[arquivar({ onAction: ({ ids: quais }) => setLinhas(l => l.filter(i => !quais!.includes(i.id))) })]} items={itens.filter(i => ids.includes(i.id))} />
      </div>
    );
  }
  it("as linhas têm id, a caixa reserva o espaço, e arquivar devolve o foco à tabela", async () => {
    render(<Tabela />);
    expect(screen.getByRole("row", { name: /Bruno/ })).toHaveAttribute("data-row-id", "2");
    await userEvent.click(screen.getByRole("checkbox", { name: "Selecionar Bruno" }));
    expect(screen.getByTestId("caixa").style.getPropertyValue("--g-list-end")).toMatch(/px$/);
    act(() => botao("Arquivar").focus());
    await userEvent.keyboard("{Enter}");
    expect(regiao()).toHaveTextContent("1 cliente arquivado");
    await userEvent.click(botao("Fechar"));
    expect(regiao()).toBeNull();
    expect(document.activeElement).toHaveAttribute("role", "row");
    expect(screen.getByTestId("caixa").style.getPropertyValue("--g-list-end")).toBe("");
  });
  it("clicar duas vezes no mesmo ponto não aciona o que apareceu embaixo", () => {
    const onAction = vi.fn(), { rerender } = render(barra({ count: 0, actions: [arquivar({ onAction })] }));
    const alvo = document.body.appendChild(document.createElement("button"));
    alvo.addEventListener("click", () => { rerender(barra({ count: 1, actions: [arquivar({ onAction })] })); });
    fireEvent.click(alvo, { detail: 1, clientX: 50, clientY: 50 });
    fireEvent.click(botao("Arquivar"), { detail: 2, clientX: 51, clientY: 50 });
    expect(onAction).not.toHaveBeenCalled();
    alvo.remove();
  });
});
