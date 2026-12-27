import { act, createEvent, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useRef, useState, type ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { DataTable, Peek, type Column, type PeekProps } from "../src";
import { provarContrato } from "./apoio-contrato";

interface Pedido { id: string; nome: string }
const pedidos: Pedido[] = ["Ana", "Bruno", "Carla", "Davi"].map((nome, i) => ({ id: String(1040 + i), nome }));
const nomeDe = (id: string) => (pedidos.some(p => p.id === id) ? `Pedido ${id}` : undefined);
const previa = () => document.querySelector<HTMLElement>("[data-testid=previa]");
const aberta = () => (previa()?.dataset.state === "open" ? previa() : null);
const linha = (id: string) => document.querySelector<HTMLElement>(`[data-row-id="${id}"]`)!;
const focar = (id: string) => act(() => linha(id).focus());
const tecla = (key: string, code = key) => ({ key, code });
const espaco = tecla(" ", "Space");
const bater = (alvo: Element, t: { key: string; code: string }) => { const livre = fireEvent.keyDown(alvo, t); fireEvent.keyUp(alvo, t); return livre; };

/** O evento com a hora em que a tecla foi de fato apertada. */
const na = (ms: number, tipo: "keyDown" | "keyUp" | "blur", alvo: Element | Window, t: object = {}) => {
  const e = createEvent[tipo](alvo as Element, t);
  Object.defineProperty(e, "timeStamp", { value: ms });
  return fireEvent(alvo as Element, e);
};

type Extras = Omit<Partial<PeekProps<never>>, "children"> & { "data-testid"?: string };
/** Uma lista que não sabe do Peek: só tem `data-row-id`. */
function Lista({ itens = pedidos, desenhar, multipla, children, ...p }: { itens?: Pedido[]; desenhar?: (p: Pedido) => ReactNode; multipla?: boolean; children?: ReactNode } & Extras) {
  const caixa = useRef<HTMLDivElement>(null);
  return (
    <>
      <button type="button">fora</button>
      <div ref={caixa} data-testid="caixa">
        <ul aria-multiselectable={multipla}>{itens.map(i => <li key={i.id} data-row-id={i.id} tabIndex={0}>{desenhar ? desenhar(i) : i.nome}</li>)}</ul>
      </div>
      <Peek container={caixa} title={nomeDe} data-testid="previa" {...(p as object)}>{(children as never) ?? ((id: string) => <p>corpo de {id} <a href="#x">Rastrear</a></p>)}</Peek>
    </>
  );
}
/** A prévia vai atrás do foco assim que as teclas dão folga. */
const alcancar = () => act(() => new Promise(r => setTimeout(r, 1)));
afterEach(() => { vi.useRealTimers(); });

provarContrato("Peek", extras => <Lista {...(extras as Extras)} onOpen={() => {}} defaultItemId="1041" />, ["header", "title", "position", "body"], { camada: true });

describe("Peek", () => {
  it("Espaço abre a prévia da linha, sem tirar o foco dela, e fecha de novo", () => {
    render(<Lista />);
    focar("1041");
    expect(bater(linha("1041"), espaco)).toBe(false); // a página não rola
    expect(aberta()).toHaveAccessibleName("Pedido 1041");
    expect(aberta()).toHaveTextContent("2 de 4");
    expect(aberta()).toHaveTextContent("corpo de 1041");
    expect(linha("1041")).toHaveFocus();
    expect(linha("1041").dataset.peek).toBe("open");
    bater(linha("1041"), espaco);
    expect(aberta()).toBeNull();
    expect(linha("1041").dataset.peek).toBeUndefined();
  });

  it("segurar: some ao soltar; toque curto: fica; a repetição da tecla não pisca", () => {
    render(<Lista />);
    focar("1040");
    na(1000, "keyDown", linha("1040"), espaco);
    for (let i = 0; i < 5; i++) expect(na(1200 + i * 30, "keyDown", linha("1040"), { ...espaco, repeat: true })).toBe(false);
    expect(aberta()).not.toBeNull();
    na(1400, "keyUp", linha("1040"), espaco);
    expect(aberta()).toBeNull();

    na(2000, "keyDown", linha("1040"), espaco);
    na(2250, "keyUp", linha("1040"), espaco);
    expect(aberta()).not.toBeNull();
  });

  it("num aparelho lento, o toque curto que chega atrasado continua curto", async () => {
    render(<Lista />);
    focar("1040");
    na(1000, "keyDown", linha("1040"), espaco);
    await act(() => new Promise(pronto => setTimeout(pronto, 350)));
    na(1080, "keyUp", linha("1040"), espaco);
    expect(aberta()).not.toBeNull();
  });

  it("segurando, a janela que perde o foco não deixa a prévia para trás", () => {
    render(<Lista />);
    focar("1040");
    na(1000, "keyDown", linha("1040"), espaco);
    na(1400, "blur", window);
    expect(aberta()).toBeNull();
  });

  it.each([
    ["botão", <button key="a" type="button">Pagar</button>],
    ["caixa de marcar", <input key="b" type="checkbox" aria-label="Marcar" />],
    ["campo de texto", <input key="c" aria-label="Nota" />],
    ["papel de botão", <div key="d" role="button" tabIndex={0}>Pagar</div>],
    ["texto editável", <div key="e" contentEditable suppressContentEditableWarning tabIndex={0}>Nota</div>],
  ])("o Espaço continua de quem já o usa: %s dentro da linha", (_nome, controle) => {
    render(<Lista itens={pedidos.slice(0, 1)} desenhar={() => controle} />);
    const alvo = linha("1040").firstElementChild as HTMLElement;
    act(() => alvo.focus());
    expect(bater(alvo, espaco)).toBe(true);
    expect(aberta()).toBeNull();
  });

  it("nem o Espaço de uma lista de seleção múltipla, nem o que a lista já tratou", () => {
    const { rerender } = render(<Lista multipla />);
    focar("1040");
    bater(linha("1040"), espaco);
    expect(aberta()).toBeNull();
    rerender(<Lista desenhar={p => <span>{p.nome}</span>} />);
    linha("1040").addEventListener("keydown", e => e.preventDefault(), { once: true });
    bater(linha("1040"), espaco);
    expect(aberta()).toBeNull();
    // Fora da linha, nada.
    screen.getByRole("button", { name: "fora" }).focus();
    expect(bater(document.activeElement!, espaco)).toBe(true);
    expect(aberta()).toBeNull();
  });

  it("outro atalho convive com a seleção, e null desliga", () => {
    const { rerender } = render(<Lista multipla shortcut="p" />);
    focar("1040");
    bater(linha("1040"), espaco);
    expect(aberta()).toBeNull();
    bater(linha("1040"), tecla("p", "KeyP"));
    expect(aberta()).not.toBeNull();
    bater(linha("1040"), tecla("p", "KeyP"));
    rerender(<Lista shortcut={null} />);
    bater(linha("1040"), espaco);
    expect(aberta()).toBeNull();
  });

  it("as setas trocam o item numa lista que não trata setas; nas pontas, ficam", async () => {
    render(<Lista />);
    focar("1040");
    fireEvent.keyDown(linha("1040"), tecla("ArrowDown"));
    expect(linha("1040")).toHaveFocus(); // fechada, a seta não é daqui
    bater(linha("1040"), espaco);
    for (const id of ["1041", "1042", "1043", "1043"]) {
      expect(fireEvent.keyDown(document.activeElement!, tecla("ArrowDown"))).toBe(false);
      expect(linha(id)).toHaveFocus();
      await alcancar();
      expect(aberta()).toHaveAccessibleName(`Pedido ${id}`);
      expect(document.querySelectorAll("[data-peek=open]")).toHaveLength(1);
      expect(linha(id).dataset.peek).toBe("open");
    }
    expect(aberta()).toHaveTextContent("4 de 4");
    fireEvent.keyDown(document.activeElement!, tecla("ArrowUp"));
    await alcancar();
    expect(aberta()).toHaveAccessibleName("Pedido 1042");
  });

  it("setas em rajada montam só a linha em que o foco parou; Enter e Espaço valem para ela, mesmo antes", async () => {
    const onOpen = vi.fn(), montadas: string[] = [];
    render(<Lista onOpen={onOpen}>{((id: string) => { if (montadas.at(-1) !== id) montadas.push(id); return id; }) as never}</Lista>);
    focar("1040");
    bater(linha("1040"), espaco);
    for (let i = 0; i < 3; i++) fireEvent.keyDown(document.activeElement!, tecla("ArrowDown"));
    await alcancar();
    expect(montadas).toEqual(["1040", "1043"]);
    fireEvent.keyDown(document.activeElement!, tecla("ArrowUp"));
    fireEvent.keyDown(document.activeElement!, tecla("Enter"));
    expect(onOpen.mock.calls).toEqual([["1042"]]);
    await alcancar();
    expect(aberta()).toBeNull();
    bater(linha("1042"), espaco);
    fireEvent.keyDown(document.activeElement!, tecla("ArrowUp"));
    bater(linha("1041"), espaco);
    expect(aberta()).toBeNull();
    await alcancar();
    expect(aberta()).toBeNull();
  });

  it("Enter abre de verdade e fecha a prévia; fechada, o Enter é da lista", () => {
    const onOpen = vi.fn();
    render(<Lista onOpen={onOpen} />);
    focar("1042");
    expect(bater(linha("1042"), tecla("Enter"))).toBe(true);
    expect(onOpen).not.toHaveBeenCalled();
    bater(linha("1042"), espaco);
    bater(linha("1042"), tecla("Enter"));
    expect(onOpen).toHaveBeenCalledExactlyOnceWith("1042");
    expect(aberta()).toBeNull();
    expect(linha("1042")).toHaveFocus();
  });

  it("Esc fecha a prévia, e a janela em volta não o recebe", () => {
    const janela = vi.fn();
    document.addEventListener("keydown", janela);
    render(<Lista />);
    focar("1040");
    bater(linha("1040"), espaco);
    janela.mockClear();
    fireEvent.keyDown(linha("1040"), tecla("Escape"));
    expect(aberta()).toBeNull();
    expect(janela).not.toHaveBeenCalled();
    fireEvent.keyDown(linha("1040"), tecla("Escape"));
    expect(janela).toHaveBeenCalledOnce();
    document.removeEventListener("keydown", janela);
  });

  it("Tab entra na prévia e sai dela: o foco não fica preso", async () => {
    // O jsdom não lê o CSS que esconde os botões do toque.
    HTMLElement.prototype.checkVisibility = function () { return !this.matches("[class*=troca] *"); };
    onTestFinished(() => { delete (HTMLElement.prototype as Partial<HTMLElement>).checkVisibility; });
    render(<Lista onOpen={() => {}} />);
    focar("1041");
    bater(linha("1041"), espaco);
    await userEvent.tab();
    const corpo = within(aberta()!).getByRole("group", { name: "Pedido 1041" });
    expect(corpo).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole("link", { name: "Rastrear" })).toHaveFocus();
    await userEvent.tab();
    expect(previa()).not.toContainElement(document.activeElement as HTMLElement);
    expect(linha("1042")).toHaveFocus();
    // Esc de dentro devolve à linha.
    await userEvent.tab();
    expect(aberta()).toContainElement(document.activeElement as HTMLElement);
    await userEvent.keyboard("{Escape}");
    expect(aberta()).toBeNull();
    expect(linha("1042")).toHaveFocus();
  });

  it("clicar ou focar fora fecha; clicar em outra linha troca", async () => {
    render(<Lista />);
    focar("1040");
    bater(linha("1040"), espaco);
    await userEvent.click(linha("1042"));
    expect(aberta()).toHaveAccessibleName("Pedido 1042");
    act(() => screen.getByRole("button", { name: "fora" }).focus());
    await waitFor(() => expect(aberta()).toBeNull());
  });

  it("o item que sai da lista leva a prévia embora, e o foco vai para quem ficou no lugar", async () => {
    const { rerender } = render(<Lista />);
    focar("1041");
    bater(linha("1041"), espaco);
    rerender(<Lista itens={pedidos.filter(p => p.id !== "1041")} />);
    await waitFor(() => expect(aberta()).toBeNull());
    expect(linha("1042")).toHaveFocus();
  });

  it("reordenar mantém o item e atualiza a posição", async () => {
    const { rerender } = render(<Lista />);
    focar("1040");
    bater(linha("1040"), espaco);
    rerender(<Lista itens={[...pedidos].reverse()} />);
    await waitFor(() => expect(aberta()).toHaveTextContent("4 de 4"));
    expect(aberta()).toHaveAccessibleName("Pedido 1040");
    expect(linha("1040").dataset.peek).toBe("open");
  });

  it("o título que não existe mais não mostra uma prévia vazia, nem quebra", () => {
    render(<Lista title={(() => undefined) as never} />);
    focar("1040");
    bater(linha("1040"), espaco);
    expect(aberta()).toBeNull();
  });

  it("controlado: quem usa decide", () => {
    const onItemIdChange = vi.fn(), { rerender } = render(<Lista itemId="1041" onItemIdChange={onItemIdChange} />);
    expect(aberta()).toHaveAccessibleName("Pedido 1041");
    focar("1041");
    fireEvent.keyDown(linha("1041"), tecla("Escape"));
    expect(onItemIdChange).toHaveBeenCalledExactlyOnceWith(null);
    expect(aberta()).not.toBeNull();
    rerender(<Lista itemId={null} onItemIdChange={onItemIdChange} />);
    expect(aberta()).toBeNull();
  });

  it("o leitor de tela ouve título e posição, e só o último item de uma passada rápida", () => {
    vi.useFakeTimers({ toFake: ["performance", "setTimeout", "clearTimeout"] });
    render(<Lista />);
    const voz = screen.getByRole("status");
    expect(voz).toBeEmptyDOMElement();
    focar("1040");
    bater(linha("1040"), espaco);
    act(() => { vi.advanceTimersByTime(400); });
    expect(voz).toHaveTextContent("Pedido 1040, 1 de 4. Tab entra na prévia.");
    const ditos: string[] = [], olho = new MutationObserver(() => { ditos.push(voz.textContent!); });
    olho.observe(voz, { childList: true, characterData: true, subtree: true });
    for (let i = 0; i < 3; i++) { fireEvent.keyDown(document.activeElement!, tecla("ArrowDown")); act(() => { vi.advanceTimersByTime(30); }); }
    act(() => { vi.advanceTimersByTime(400); });
    olho.takeRecords().forEach(() => ditos.push(voz.textContent!));
    olho.disconnect();
    expect(new Set(ditos)).toEqual(new Set(["Pedido 1043, 4 de 4"]));
  });

  it("no servidor, fechada, não desenha nada além da região de voz", () => {
    expect(renderToString(<Peek container={{ current: null }} title={() => "x"}>{() => null}</Peek>)).toMatch(/^<span role="status"[^>]*><\/span>$/);
  });
});

describe("Peek com dado que demora", () => {
  const espera = () => { const fila = new Map<string, { certo: (v: unknown) => void; errado: (e: unknown) => void; sinal: AbortSignal; vezes: number }>();
    const getItem = vi.fn((id: string, sinal: AbortSignal) => new Promise((certo, errado) => { fila.set(id, { certo, errado, sinal, vezes: (fila.get(id)?.vezes ?? 0) + 1 }); }));
    return { fila, getItem: getItem as never, pedidos: getItem };
  };
  const mostra = (item: { valor: string } | null) => (item ? <p>{item.valor}</p> : null);

  it("nunca mostra o conteúdo do item anterior, nem quando a resposta dele chega depois", async () => {
    const { fila, getItem } = espera();
    render(<Lista getItem={getItem}>{mostra as never}</Lista>);
    focar("1040");
    bater(linha("1040"), espaco);
    expect(aberta()).toHaveAttribute("data-status", "loading");
    expect(aberta()).toHaveAccessibleName("Pedido 1040"); // o título não espera
    await act(async () => fila.get("1040")!.certo({ valor: "R$ 40" }));
    expect(aberta()).toHaveTextContent("R$ 40");
    fireEvent.keyDown(document.activeElement!, tecla("ArrowDown"));
    await alcancar();
    expect(aberta()).not.toHaveTextContent("R$ 40");
    expect(aberta()).toHaveAttribute("data-status", "loading");
    await waitFor(() => expect(fila.has("1041")).toBe(true));
    fireEvent.keyDown(document.activeElement!, tecla("ArrowDown"));
    await waitFor(() => expect(fila.has("1042")).toBe(true));
    expect(fila.get("1041")!.sinal.aborted).toBe(true);
    await act(async () => fila.get("1042")!.certo({ valor: "R$ 42" }));
    await act(async () => fila.get("1041")!.certo({ valor: "R$ 41" }));
    expect(aberta()).toHaveTextContent("R$ 42");
    expect(aberta()).not.toHaveTextContent("R$ 41");
  });

  it("segurar a seta não pede um dado por linha", async () => {
    const { pedidos: chamadas, getItem } = espera();
    render(<Lista getItem={getItem}>{mostra as never}</Lista>);
    focar("1040");
    bater(linha("1040"), espaco);
    for (let i = 0; i < 3; i++) fireEvent.keyDown(document.activeElement!, tecla("ArrowDown"));
    await waitFor(() => expect(chamadas.mock.calls.at(-1)![0]).toBe("1043"));
    expect(chamadas.mock.calls.map(c => c[0])).not.toContain("1042");
  });

  it("falha oferece repetir, pelo teclado; vazio e sem permissão têm texto próprio", async () => {
    const { fila, getItem } = espera();
    render(<Lista getItem={getItem}>{mostra as never}</Lista>);
    focar("1040");
    bater(linha("1040"), espaco);
    await act(async () => fila.get("1040")!.errado(new TypeError("Failed to fetch")));
    expect(aberta()).toHaveAttribute("data-status", "error");
    expect(aberta()).toHaveTextContent("Não foi possível carregar a prévia.");
    await userEvent.tab();
    expect(screen.getByRole("button", { name: "Tentar de novo" })).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    expect(fila.get("1040")!.vezes).toBe(2);
    expect(aberta()).toHaveAttribute("data-status", "loading");
    expect(aberta()).toContainElement(document.activeElement as HTMLElement); // o botão sumiu, e o foco não caiu na página
    await act(async () => fila.get("1040")!.certo(null));
    expect(aberta()).toHaveTextContent("Nada para mostrar aqui.");
    fireEvent.keyDown(document.activeElement!, tecla("Escape"));
    fireEvent.keyDown(linha("1040"), tecla("ArrowDown"));
    focar("1041");
    bater(linha("1041"), espaco);
    await waitFor(() => expect(fila.has("1041")).toBe(true));
    await act(async () => fila.get("1041")!.errado(Object.assign(new Error("Forbidden"), { status: 403 })));
    expect(aberta()).toHaveAttribute("data-status", "denied");
    expect(aberta()).toHaveTextContent("Você não tem acesso a este item.");
    expect(screen.queryByRole("button", { name: "Tentar de novo" })).toBeNull();
  });

  it("dado que já está na mão aparece sem esqueleto", () => {
    const vistos: (string | undefined)[] = [];
    render(<Lista getItem={((id: string) => ({ valor: `R$ ${id}` })) as never}>{mostra as never}</Lista>);
    focar("1040");
    const olho = new MutationObserver(() => vistos.push(aberta()?.dataset.status));
    olho.observe(document.body, { childList: true, subtree: true });
    bater(linha("1040"), espaco);
    olho.disconnect();
    expect(aberta()).toHaveTextContent("R$ 1040");
    expect(vistos).not.toContain("loading");
  });
});

describe("Peek no toque", () => {
  const dedo = (tipo: string, alvo: Element, x = 100, y = 100) => fireEvent(alvo, Object.assign(new MouseEvent(tipo, { bubbles: true, cancelable: true, clientX: x, clientY: y }), { pointerType: "touch", pointerId: 1 }));
  it("segurar 450 ms abre e fixa, sem o menu do sistema e sem clicar na linha; mover 10 px cancela", () => {
    vi.useFakeTimers({ toFake: ["performance", "setTimeout", "clearTimeout"] });
    render(<Lista />);
    const clicou = vi.fn();
    linha("1041").addEventListener("click", clicou);
    dedo("pointerdown", linha("1041"));
    act(() => { vi.advanceTimersByTime(300); });
    dedo("pointermove", linha("1041"), 100, 112);
    act(() => { vi.advanceTimersByTime(400); });
    expect(aberta()).toBeNull();
    dedo("pointerup", linha("1041"));

    dedo("pointerdown", linha("1041"));
    act(() => { vi.advanceTimersByTime(300); });
    dedo("pointermove", linha("1041"), 104, 104);
    act(() => { vi.advanceTimersByTime(160); });
    expect(aberta()).toHaveAccessibleName("Pedido 1041");
    expect(dedo("contextmenu", linha("1041"))).toBe(false);
    dedo("pointerup", linha("1041"));
    fireEvent.click(linha("1041"), { detail: 1 });
    expect(clicou).not.toHaveBeenCalled();
    expect(aberta()).not.toBeNull();
    // Passado o gesto, o clique volta a ser da linha, e o menu do mouse nunca foi tocado.
    act(() => { vi.advanceTimersByTime(1000); });
    fireEvent.click(linha("1041"), { detail: 1 });
    expect(clicou).toHaveBeenCalledOnce();
    expect(fireEvent.contextMenu(linha("1041"))).toBe(true);
  });
});

describe("Peek com DataTable", () => {
  const columns: Column<Pedido>[] = [{ key: "nome", header: "Nome" }], id = (p: Pedido) => p.id;
  const muitos = Array.from({ length: 60 }, (_, i) => ({ id: String(i + 1), nome: `Cliente ${String(60 - i).padStart(2, "0")}` }));
  function Tabela({ selectable = false, shortcut }: { selectable?: boolean; shortcut?: string }) {
    const caixa = useRef<HTMLDivElement>(null), [linhas, setLinhas] = useState(muitos);
    return (
      <div ref={caixa}>
        <DataTable label="Pedidos" columns={columns} rows={linhas} getRowId={id} selectable={selectable} />
        <button type="button" onClick={() => setLinhas(l => l.slice(1))}>tirar</button>
        <Peek container={caixa} title={i => `Pedido ${i}`} shortcut={shortcut} data-testid="previa">{i => <p>corpo de {i}</p>}</Peek>
      </div>
    );
  }
  it("a posição é a da tabela inteira, e não a das linhas desenhadas; as setas são as dela", async () => {
    render(<Tabela />);
    focar("1");
    bater(linha("1"), espaco);
    expect(aberta()).toHaveTextContent("1 de 60");
    fireEvent.keyDown(linha("1"), tecla("End"));
    expect(linha("60")).toHaveFocus();
    await alcancar();
    expect(aberta()).toHaveAccessibleName("Pedido 60");
    expect(aberta()).toHaveTextContent("60 de 60");
  });
  it("com seleção, o Espaço seleciona e não abre", () => {
    render(<Tabela selectable shortcut="p" />);
    focar("1");
    bater(linha("1"), espaco);
    expect(linha("1")).toHaveAttribute("aria-selected", "true");
    expect(aberta()).toBeNull();
    bater(linha("1"), tecla("p", "KeyP"));
    expect(aberta()).toHaveAccessibleName("Pedido 1");
    expect(linha("1")).toHaveAttribute("aria-selected", "true");
  });
  it("perde o item: fecha, e o foco fica na tabela", async () => {
    render(<Tabela />);
    focar("1");
    bater(linha("1"), espaco);
    fireEvent.click(screen.getByRole("button", { name: "tirar" }));
    await waitFor(() => expect(aberta()).toBeNull());
    expect(document.activeElement).toBe(linha("2"));
  });
});
