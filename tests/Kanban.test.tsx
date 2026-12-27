import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { Dialog, Kanban, type KanbanMove, type KanbanProps } from "../src";

interface Negocio { id: string; nome: string; etapa: string }
const iniciais: Negocio[] = [{ id: "a", nome: "Ana", etapa: "novo" }, { id: "b", nome: "Bruno", etapa: "novo" }, { id: "c", nome: "Carla", etapa: "feito" }];
const colunas = [{ id: "novo", title: "Novo" }, { id: "andamento", title: "Em andamento" }, { id: "feito", title: "Feito", limit: 2 }];

/** O sistema: guarda os negócios e aplica a mudança quando `salvar` aceita. */
function Quadro({ salvar, itens = iniciais, ...props }: Partial<KanbanProps<Negocio>> & { salvar?: (m: KanbanMove<Negocio>) => void | Promise<void>; itens?: Negocio[] }) {
  const [items, setItems] = useState(itens);
  const aplicar = ({ item, to }: KanbanMove<Negocio>) => setItems(atuais => {
    const resto = atuais.filter(i => i.id !== item.id), naColuna = resto.filter(i => i.etapa === to.column);
    naColuna.splice(to.index, 0, { ...item, etapa: to.column });
    return [...resto.filter(i => i.etapa !== to.column), ...naColuna];
  });
  return (
    <Kanban
      label="Negócios" columns={colunas} items={items} getItemId={i => i.id} getItemColumn={i => i.etapa} getItemLabel={i => i.nome} renderItem={i => <p>{i.nome}</p>}
      onMove={m => { const r = salvar?.(m); if (r) return r.then(() => aplicar(m)); aplicar(m); }}
      {...props}
    />
  );
}
const coluna = (nome: string) => screen.getByRole("region", { name: new RegExp(`^${nome}`) });
const nomes = (nome: string) => within(coluna(nome)).queryAllByRole("listitem").map(li => li.querySelector("p")!.textContent);
const alca = (nome: string) => screen.getByRole("button", { name: `Mover ${nome}` });
const teclas = (...lista: string[]) => { for (const key of lista) fireEvent.keyDown(document.activeElement!, { key }); };
const pegar = (nome: string) => { alca(nome).focus(); fireEvent.click(alca(nome)); };
const situacao = () => screen.getByRole("status").textContent;

describe("Kanban", () => {
  it("cada coluna é uma região com a contagem, e a vazia diz que está vazia", () => {
    render(<Quadro />);
    expect(screen.getByRole("group", { name: "Negócios" })).toBeVisible();
    expect(coluna("Novo")).toHaveAccessibleName("Novo, 2");
    expect(coluna("Feito")).toHaveAccessibleName("Feito, 1 de 2");
    expect(within(coluna("Em andamento")).getByText("Nenhum cartão")).toBeVisible();
  });

  it("dentro de uma janela, Esc devolve o cartão e não fecha a janela", () => {
    render(<Dialog defaultOpen title="Funil"><Quadro /></Dialog>);
    pegar("Ana");
    teclas("ArrowRight", "Escape");
    expect(nomes("Novo")).toEqual(["Ana", "Bruno"]);
    expect(screen.getByRole("dialog", { name: "Funil" })).toBeVisible();
  });

  it("pelo teclado: pega, move entre posições e colunas, anuncia e solta com o foco no cartão", () => {
    const salvar = vi.fn();
    render(<Quadro salvar={salvar} />);
    pegar("Ana");
    expect(alca("Ana")).toHaveAttribute("aria-pressed", "true");
    expect(situacao()).toContain("Ana");
    teclas("ArrowDown");
    expect(nomes("Novo")).toEqual(["Bruno", "Ana"]);
    teclas("ArrowRight");
    expect(nomes("Em andamento")).toEqual(["Ana"]);
    expect(situacao()).toBe("Ana em Em andamento, posição 1 de 1.");
    expect(alca("Ana")).toHaveFocus();
    expect(salvar).not.toHaveBeenCalled();
    fireEvent.click(alca("Ana"));
    expect(salvar).toHaveBeenCalledTimes(1);
    expect(salvar.mock.calls[0]![0]).toMatchObject({ itemId: "a", from: { column: "novo", index: 0 }, to: { column: "andamento", index: 0 } });
    expect(nomes("Em andamento")).toEqual(["Ana"]);
    expect(alca("Ana")).toHaveFocus();
    expect(alca("Ana")).toHaveAttribute("aria-pressed", "false");
  });

  it("Esc e sair com o foco devolvem o cartão; soltar no mesmo lugar não avisa o sistema", () => {
    const salvar = vi.fn();
    render(<><Quadro salvar={salvar} /><button>Fora</button></>);
    pegar("Ana");
    teclas("ArrowRight", "Escape");
    expect(nomes("Novo")).toEqual(["Ana", "Bruno"]);
    expect(alca("Ana")).toHaveFocus();
    pegar("Ana");
    teclas("ArrowRight");
    act(() => screen.getByRole("button", { name: "Fora" }).focus());
    expect(nomes("Novo")).toEqual(["Ana", "Bruno"]);
    pegar("Ana");
    fireEvent.click(alca("Ana"));
    expect(salvar).not.toHaveBeenCalled();
  });

  it("enquanto o sistema salva, o cartão espera no lugar novo; se falhar, volta e o anúncio diz", async () => {
    let falhar!: (e: Error) => void;
    render(<Quadro salvar={() => new Promise<void>((_, r) => { falhar = r; })} />);
    pegar("Ana");
    teclas("ArrowRight");
    fireEvent.click(alca("Ana"));
    expect(nomes("Em andamento")).toEqual(["Ana"]);
    expect(alca("Ana").closest("li")).toHaveAttribute("aria-busy", "true");
    fireEvent.click(alca("Ana"));
    expect(alca("Ana")).toHaveAttribute("aria-pressed", "false");
    await act(async () => falhar(new Error("503")));
    expect(nomes("Novo")).toEqual(["Ana", "Bruno"]);
    expect(situacao()).toBe("Não foi possível mover Ana. O cartão voltou para Novo.");
    expect(alca("Ana")).toHaveFocus();
  });

  it("uma exceção em onMove também devolve o cartão", () => {
    render(<Quadro salvar={() => { throw new Error("sem permissão"); }} />);
    pegar("Ana");
    teclas("ArrowRight");
    fireEvent.click(alca("Ana"));
    expect(nomes("Novo")).toEqual(["Ana", "Bruno"]);
    expect(situacao()).toContain("Não foi possível mover Ana");
  });

  it("coluna no limite ou recusada por canMove é pulada; dentro da coluna cheia ainda dá para reordenar", () => {
    const cheio = [...iniciais, { id: "d", nome: "Davi", etapa: "feito" }];
    const { unmount } = render(<Quadro itens={cheio} />);
    pegar("Ana");
    teclas("ArrowRight", "ArrowRight");
    expect(nomes("Em andamento")).toEqual(["Ana"]);
    teclas("Escape");
    pegar("Davi");
    teclas("ArrowUp");
    expect(nomes("Feito")).toEqual(["Davi", "Carla"]);
    unmount();
    render(<Quadro canMove={(_, c) => c !== "andamento"} />);
    pegar("Ana");
    teclas("ArrowRight");
    expect(nomes("Feito")).toEqual(["Ana", "Carla"]);
  });

  it("com o cartão pego, clicar em uma coluna o leva para lá, sem arrastar", () => {
    render(<Quadro />);
    pegar("Ana");
    fireEvent.pointerDown(coluna("Feito"));
    expect(nomes("Feito")).toEqual(["Carla", "Ana"]);
    expect(alca("Ana")).toHaveAttribute("aria-pressed", "false");
  });

  it("o cartão some por fora enquanto está pego: nada quebra", () => {
    const base = { label: "Negócios", columns: colunas, getItemId: (i: Negocio) => i.id, getItemColumn: (i: Negocio) => i.etapa, getItemLabel: (i: Negocio) => i.nome, renderItem: (i: Negocio) => <p>{i.nome}</p>, onMove: vi.fn() };
    const { rerender } = render(<Kanban {...base} items={iniciais} />);
    pegar("Ana");
    teclas("ArrowRight");
    rerender(<Kanban {...base} items={iniciais.slice(1)} />);
    expect(nomes("Em andamento")).toEqual([]);
    pegar("Bruno");
    teclas("ArrowRight");
    expect(nomes("Em andamento")).toEqual(["Bruno"]);
  });
});
