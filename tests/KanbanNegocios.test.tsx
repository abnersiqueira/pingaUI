import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { Kanban, KanbanCard, type KanbanMove, type KanbanProps, type KanbanSuggestion } from "../src";
import { provarContrato } from "./apoio-contrato";

interface Negocio { id: string; nome: string; valor: number; etapa: string }
const iniciais: Negocio[] = [
  { id: "a", nome: "Ana", valor: 100, etapa: "novo" }, { id: "b", nome: "Bruno", valor: 200, etapa: "novo" }, { id: "c", nome: "Carla", valor: 700, etapa: "feito" },
];
const colunas = [{ id: "novo", title: "Novo" }, { id: "andamento", title: "Em andamento", color: "tomato" }, { id: "feito", title: "Feito", limit: 2 }];
const comuns = {
  label: "Negócios", columns: colunas, items: iniciais, getItemId: (i: Negocio) => i.id, getItemColumn: (i: Negocio) => i.etapa, getItemLabel: (i: Negocio) => i.nome,
  renderItem: (i: Negocio) => <p>{i.nome}</p>, onMove: () => {},
};
type Salvar = (m: KanbanMove<Negocio>) => void | Promise<void>;

/** O sistema: guarda os negócios e aplica a mudança quando `salvar` aceita. */
function Quadro({ salvar, itens = iniciais, ...props }: Partial<KanbanProps<Negocio>> & { salvar?: Salvar; itens?: Negocio[] }) {
  const [items, setItems] = useState(itens);
  const aplicar = ({ item, to }: KanbanMove<Negocio>) => setItems(atuais => {
    const resto = atuais.filter(i => i.id !== item.id), naColuna = resto.filter(i => i.etapa === to.column);
    naColuna.splice(to.index, 0, { ...item, etapa: to.column });
    return [...resto.filter(i => i.etapa !== to.column), ...naColuna];
  });
  return <Kanban {...comuns} items={items} onMove={m => { const r = salvar?.(m); if (r) return r.then(() => aplicar(m)); aplicar(m); }} {...props} />;
}
const coluna = (nome: string) => screen.getByRole("region", { name: new RegExp(`^${nome}`) });
const nomes = (nome: string) => within(coluna(nome)).queryAllByRole("listitem").map(li => li.querySelector("p")!.textContent);
const alca = (nome: string) => screen.getByRole("button", { name: `Mover ${nome}` });
const teclas = (...lista: string[]) => { for (const key of lista) fireEvent.keyDown(document.activeElement!, { key }); };
const pegar = (nome: string) => { alca(nome).focus(); fireEvent.click(alca(nome)); };
const levarDireita = (nome: string) => { pegar(nome); teclas("ArrowRight"); fireEvent.click(alca(nome)); };
const situacao = () => screen.getByRole("status").textContent;
const botao = (nome: string | RegExp) => screen.getByRole("button", { name: nome });

const sugestao: KanbanSuggestion = { itemId: "a", to: "andamento", reason: "Pediu preço ontem." };
provarContrato("Kanban", extras => (
  <Kanban {...comuns} appearance="panel" collapsible onAddItem={() => {}} suggestions={[{ ...sugestao, to: "feito" }]} onSuggestionReject={() => {}} columnSummary={() => ({ value: "R$ 1", share: 0.5 })} renderColumnFooter={() => "rodapé"} {...extras} />
), ["columns", "column", "header", "title", "count", "summary", "list", "card", "suggestion", "ghost", "empty", "footer", "add"]);
provarContrato("KanbanCard", extras => <KanbanCard title="Ana" value="R$ 10" owner="Lívia Melo" tags={["Anual"]} due="Amanhã" status="Em revisão" {...extras} />, ["title", "value", "owner", "tags", "due", "status"]);

describe("Kanban sem as propriedades novas", () => {
  it("não ganha botão, faixa nem aparência; a falha só volta e anuncia", async () => {
    render(<Quadro salvar={() => Promise.reject(new Error("503"))} />);
    const raiz = screen.getByRole("group", { name: "Negócios" });
    levarDireita("Ana");
    await act(async () => {});
    expect(nomes("Novo")).toEqual(["Ana", "Bruno"]);
    expect(raiz.dataset.appearance).toBeUndefined();
    expect(within(raiz).getAllByRole("button").map(b => b.getAttribute("aria-label"))).toEqual(["Mover Ana", "Mover Bruno", "Mover Carla"]);
  });
});

describe("Kanban: colunas", () => {
  it("o resumo é de quem usa, e acompanha o cartão na mão", () => {
    render(<Quadro columnSummary={(_, itens) => { const soma = itens.reduce((t, i) => t + i.valor, 0); return { value: `R$ ${soma}`, share: soma / 1000 }; }} />);
    const barra = (nome: string) => coluna(nome).querySelector<HTMLElement>("[data-parte]")!.style.transform;
    expect(within(coluna("Novo")).getByText("R$ 300")).toBeInTheDocument();
    expect(barra("Novo")).toBe("scaleX(0.3)");
    pegar("Ana");
    teclas("ArrowRight");
    expect(within(coluna("Em andamento")).getByText("R$ 100")).toBeInTheDocument();
    expect(barra("Em andamento")).toBe("scaleX(0.1)");
  });

  it("uma parte fora de 0 a 1, ou sem conta, não quebra a barra", () => {
    render(<Quadro columnSummary={c => ({ value: "x", share: c.id === "novo" ? 7 : c.id === "feito" ? -1 : 0 / 0 })} />);
    expect([...document.querySelectorAll<HTMLElement>("[data-parte]")].map(e => e.style.transform)).toEqual(["scaleX(1)", "scaleX(0)", "scaleX(0)"]);
  });

  it("cabeçalho e rodapé próprios recebem a coluna e os cartões dela", () => {
    render(<Quadro renderColumnHeader={(c, itens) => <b>{c.title}: {itens.map(i => i.nome).join(" e ")}</b>} renderColumnFooter={(c, itens) => <em>{itens.length} em {c.title}</em>} />);
    expect(screen.getByText("Novo: Ana e Bruno")).toBeInTheDocument();
    expect(screen.getByText("1 em Feito")).toBeInTheDocument();
  });

  it("a cor da coluna vira variável", () => {
    render(<Quadro />);
    expect(coluna("Em andamento").style.getPropertyValue("--g-kanban-color")).toBe("tomato");
    expect(coluna("Novo").style.getPropertyValue("--g-kanban-color")).toBe("");
  });

  it("vazia: a mensagem pode mudar por coluna", () => {
    render(<Quadro itens={[]} emptyMessage={c => `Nada em ${c.title}`} />);
    expect(screen.getByText("Nada em Feito")).toBeInTheDocument();
  });

  it("carregando: diz que carrega, não diz que está vazia, e os cartões que já existem ficam", () => {
    const { rerender } = render(<Kanban {...comuns} items={[]} loading />);
    expect(screen.getByRole("group", { name: "Negócios" })).toHaveAttribute("aria-busy", "true");
    expect(situacao()).toBe("Carregando");
    expect(screen.queryByText("Nenhum cartão")).toBeNull();
    expect(document.querySelectorAll("[data-espera]").length).toBeGreaterThan(0);
    rerender(<Kanban {...comuns} loading />);
    expect(nomes("Novo")).toEqual(["Ana", "Bruno"]);
    expect(document.querySelectorAll("[data-espera]")).toHaveLength(0);
  });

  it("adicionar no pé diz em qual coluna, e para no limite sem perder o foco", () => {
    const onAddItem = vi.fn();
    render(<Quadro onAddItem={onAddItem} itens={[...iniciais, { id: "d", nome: "Davi", valor: 1, etapa: "feito" }]} />);
    fireEvent.click(botao("Adicionar cartão em Novo"));
    expect(onAddItem).toHaveBeenCalledWith(colunas[0]);
    expect(botao("Adicionar cartão em Feito")).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(botao("Adicionar cartão em Feito"));
    expect(onAddItem).toHaveBeenCalledTimes(1);
  });
});

describe("Kanban: colunas recolhíveis", () => {
  it("recolhe e abre com o foco no mesmo botão; os cartões saem do Tab", () => {
    const onCollapsedChange = vi.fn();
    render(<Quadro collapsible onCollapsedChange={onCollapsedChange} />);
    const b = botao("Recolher Novo");
    b.focus();
    fireEvent.click(b);
    expect(onCollapsedChange).toHaveBeenCalledWith(["novo"]);
    expect(botao("Abrir Novo")).toHaveFocus();
    expect(botao("Abrir Novo")).toHaveAttribute("aria-expanded", "false");
    expect(coluna("Novo")).toHaveAccessibleName("Novo, 2");
    expect(nomes("Novo")).toEqual([]);
    fireEvent.click(botao("Abrir Novo"));
    expect(nomes("Novo")).toEqual(["Ana", "Bruno"]);
  });

  it("controlada: só muda quando o sistema muda", () => {
    render(<Quadro collapsible collapsed={["feito"]} />);
    fireEvent.click(botao("Abrir Feito"));
    expect(nomes("Feito")).toEqual([]);
  });

  it("pelo teclado, a coluna recolhida abre enquanto o cartão passa, e ao soltar o foco fica no botão dela", () => {
    render(<Quadro collapsible defaultCollapsed={["andamento"]} />);
    pegar("Ana");
    teclas("ArrowRight");
    expect(nomes("Em andamento")).toEqual(["Ana"]);
    expect(alca("Ana")).toHaveFocus();
    fireEvent.click(alca("Ana"));
    expect(coluna("Em andamento")).toHaveAccessibleName("Em andamento, 1");
    expect(botao("Abrir Em andamento")).toHaveFocus();
  });
});

describe("Kanban: sugestão", () => {
  const lugar = () => coluna("Em andamento").querySelector("[data-lugar]");

  it("mostra o motivo e o lugar na coluna de destino, sem contar como cartão", () => {
    render(<Quadro suggestions={[sugestao]} />);
    expect(within(alca("Ana").closest("li")!).getByText("Pediu preço ontem.")).toBeInTheDocument();
    expect(lugar()).toHaveTextContent("Ana");
    expect(coluna("Em andamento")).toHaveAccessibleName("Em andamento, 0");
    expect(nomes("Em andamento")).toEqual([]);
  });

  it("aceitar move como qualquer outro, diz de qual sugestão veio, e o foco fica no cartão", () => {
    const salvar = vi.fn();
    render(<Quadro suggestions={[sugestao]} salvar={salvar} />);
    botao(/^Mover para Em andamento/).focus();
    fireEvent.click(botao(/^Mover para Em andamento/));
    expect(salvar.mock.calls[0]![0]).toMatchObject({ itemId: "a", from: { column: "novo", index: 0 }, to: { column: "andamento", index: 0 }, suggestion: sugestao });
    expect(nomes("Em andamento")).toEqual(["Ana"]);
    expect(lugar()).toBeNull();
    expect(alca("Ana")).toHaveFocus();
    expect(situacao()).toBe("Ana solto em Em andamento.");
  });

  it("recusar só avisa: quem tira a sugestão é o sistema, e o foco não cai no body", () => {
    const recusar = vi.fn(), salvar = vi.fn();
    function Tela() {
      const [lista, setLista] = useState([sugestao]);
      return <Quadro suggestions={lista} salvar={salvar} onSuggestionReject={s => { recusar(s); setLista([]); }} />;
    }
    render(<Tela />);
    botao(/^Agora não/).focus();
    fireEvent.click(botao(/^Agora não/));
    expect(recusar).toHaveBeenCalledWith(sugestao);
    expect(salvar).not.toHaveBeenCalled();
    expect(lugar()).toBeNull();
    expect(alca("Ana")).toHaveFocus();
  });

  it("coluna que não aceita: o botão diz e não move; cartão ou coluna que não existe não quebra", () => {
    const salvar = vi.fn();
    render(<Quadro suggestions={[sugestao, { itemId: "zz", to: "feito" }, { itemId: "b", to: "sumiu" }]} canMove={(_, c) => c !== "andamento"} salvar={salvar} />);
    const b = botao(/^Mover para Em andamento/);
    expect(b).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByText("Em andamento não aceita este cartão agora.")).toBeInTheDocument();
    fireEvent.click(b);
    expect(salvar).not.toHaveBeenCalled();
    expect(lugar()).toBeNull();
  });
});

describe("Kanban: desfazer", () => {
  it("a ação volta o cartão ao lugar de antes, e o foco vai para ele", () => {
    const salvar = vi.fn();
    render(<Quadro undoable salvar={salvar} />);
    levarDireita("Ana");
    expect(screen.getByText("Ana foi para Em andamento")).toBeInTheDocument();
    botao("Desfazer").focus();
    fireEvent.click(botao("Desfazer"));
    expect(salvar.mock.calls[1]![0]).toMatchObject({ itemId: "a", from: { column: "andamento", index: 0 }, to: { column: "novo", index: 0 }, undo: true });
    expect(nomes("Novo")).toEqual(["Ana", "Bruno"]);
    expect(alca("Ana")).toHaveFocus();
    expect(screen.queryByRole("button", { name: "Desfazer" })).toBeNull();
    expect(situacao()).toBe("Ana voltou para Novo.");
  });

  it("Ctrl+Z dentro do quadro desfaz uma vez; em um campo, é do campo", () => {
    render(<Quadro undoable renderColumnFooter={c => <input aria-label={`Filtro ${c.id}`} />} />);
    levarDireita("Ana");
    fireEvent.keyDown(screen.getByLabelText("Filtro novo"), { key: "z", ctrlKey: true });
    expect(nomes("Em andamento")).toEqual(["Ana"]);
    fireEvent.keyDown(alca("Ana"), { key: "z", ctrlKey: true });
    expect(nomes("Novo")).toEqual(["Ana", "Bruno"]);
    fireEvent.keyDown(alca("Ana"), { key: "z", ctrlKey: true });
    expect(nomes("Novo")).toEqual(["Ana", "Bruno"]);
  });

  it("não prende o quadro: com a ação à vista, outro cartão se move, e ela passa a valer para ele", () => {
    render(<Quadro undoable />);
    levarDireita("Ana");
    levarDireita("Bruno");
    expect(nomes("Em andamento")).toEqual(["Bruno", "Ana"]);
    fireEvent.click(botao("Desfazer"));
    expect(nomes("Novo")).toEqual(["Bruno"]);
    expect(nomes("Em andamento")).toEqual(["Ana"]);
  });

  it("só oferece depois que o sistema salvou, e não oferece volta que canMove recusa", async () => {
    let salvo!: () => void;
    const { unmount } = render(<Quadro undoable salvar={() => new Promise<void>(r => { salvo = r; })} />);
    levarDireita("Ana");
    expect(screen.queryByRole("button", { name: "Desfazer" })).toBeNull();
    await act(async () => salvo());
    expect(botao("Desfazer")).toBeInTheDocument();
    unmount();
    render(<Quadro undoable canMove={(_, c) => c !== "novo"} />);
    levarDireita("Ana");
    expect(screen.queryByRole("button", { name: "Desfazer" })).toBeNull();
  });

  it("fechar leva o foco ao cartão", () => {
    render(<Quadro undoable />);
    levarDireita("Ana");
    botao("Fechar").focus();
    fireEvent.click(botao("Fechar"));
    expect(screen.queryByRole("button", { name: "Desfazer" })).toBeNull();
    expect(alca("Ana")).toHaveFocus();
  });
});

describe("Kanban: falha com aviso", () => {
  it("o cartão volta, o aviso espera, e tentar de novo repete o movimento", async () => {
    const salvar = vi.fn<Salvar>().mockRejectedValueOnce(new Error("503")).mockResolvedValue();
    render(<Quadro undoable salvar={salvar} />);
    levarDireita("Ana");
    await act(async () => {});
    expect(nomes("Novo")).toEqual(["Ana", "Bruno"]);
    expect(within(screen.getByRole("group", { name: "Negócios" })).getAllByText("Não foi possível mover Ana. O cartão voltou para Novo.")).toHaveLength(2);
    await act(async () => fireEvent.click(botao("Tentar de novo")));
    expect(salvar.mock.calls[1]![0]).toMatchObject({ itemId: "a", to: { column: "andamento", index: 0 } });
    expect(nomes("Em andamento")).toEqual(["Ana"]);
  });
});

describe("Kanban: mover sem arrastar", () => {
  it("com o cartão pego, a faixa lista só as colunas que o aceitam", () => {
    render(<Quadro appearance="flat" canMove={(_, c) => c !== "andamento"} />);
    pegar("Ana");
    const faixa = screen.getByRole("group", { name: "Mover Ana para" });
    expect(within(faixa).getAllByRole("button").map(b => b.textContent)).toEqual(["Feito", "Cancelar"]);
    act(() => within(faixa).getByRole("button", { name: "Feito" }).focus());
    fireEvent.pointerDown(within(faixa).getByRole("button", { name: "Feito" }));
    fireEvent.click(within(faixa).getByRole("button", { name: "Feito" }));
    expect(nomes("Feito")).toEqual(["Carla", "Ana"]);
    expect(alca("Ana")).toHaveFocus();
  });

  it("no toque, encostar para rolar não solta o cartão; tocar na coluna solta", () => {
    render(<Quadro />);
    pegar("Ana");
    fireEvent.pointerDown(coluna("Feito"), { pointerType: "touch" });
    expect(alca("Ana")).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(coluna("Feito"));
    expect(nomes("Feito")).toEqual(["Carla", "Ana"]);
  });
});

describe("Kanban com 1.000 cartões", () => {
  const mil = Array.from({ length: 1000 }, (_, i) => ({ id: `n${i}`, nome: `Negócio ${i}`, valor: i, etapa: colunas[i % 2]!.id }));
  it("todos chegam à tela, e mover um não redesenha os outros", () => {
    const desenhar = vi.fn((i: Negocio) => <p>{i.nome}</p>);
    render(<Kanban {...comuns} items={mil} renderItem={desenhar} />);
    expect(document.querySelectorAll("[data-cartao]")).toHaveLength(1000);
    alca("Negócio 0").focus();
    fireEvent.click(alca("Negócio 0"));
    desenhar.mockClear();
    teclas("ArrowDown", "ArrowDown");
    expect(nomes("Novo").slice(0, 3)).toEqual(["Negócio 2", "Negócio 4", "Negócio 0"]);
    expect(desenhar.mock.calls.length).toBeLessThan(5);
  }, 20_000);
});

describe("KanbanCard", () => {
  it("diz o responsável por extenso, e a situação tem ícone além da cor", () => {
    render(<KanbanCard title="Rede Bom Pão" value="R$ 18.400" owner={{ name: "Lívia da Costa Melo", color: "#38b6ff" }} tags={["Anual", { label: "Indicação", color: "green" }]} due={{ label: "Vence hoje", tone: "warning" }} status={{ label: "Parado há 9 dias", tone: "danger" }} />);
    expect(screen.getByRole("img", { name: "Lívia da Costa Melo" })).toHaveTextContent("LM");
    expect(screen.getByText("Parado há 9 dias").closest("[data-tone]")).toHaveAttribute("data-tone", "danger");
    expect(screen.getByText("Parado há 9 dias").parentElement!.querySelector("svg")).not.toBeNull();
    expect(screen.getAllByRole("listitem").map(l => l.textContent)).toEqual(["Anual", "Indicação"]);
  });
  it("só com título, não deixa linha vazia", () => {
    const { container } = render(<KanbanCard title="Ana" />);
    expect(container.firstElementChild!.childElementCount).toBe(1);
  });
});
