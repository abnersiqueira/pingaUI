import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef, useState } from "react";
import { beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { Approval, Conversation, MessageInput, type ConversationHandle, type ConversationMessage, type ConversationMoment, type ConversationProps } from "../src";
import { falaDe, herdar } from "../src/componentes/conversation/linhas";
import { agrupar, type Momento } from "../src/componentes/conversation/Trilho";
import { provarContrato } from "./apoio-contrato";

const HOJE = new Date(2026, 11, 26, 15);
const msg = (i: number, extra: Partial<ConversationMessage> = {}): ConversationMessage =>
  ({ id: `m${i}`, role: i % 2 ? "assistant" : "user", content: `Mensagem número ${i}`, createdAt: new Date(HOJE.getTime() - (5000 - i) * 1000), ...extra });
const gerar = (n: number, de = 0) => Array.from({ length: n }, (_, i) => msg(de + i));
const Peca = (props: Partial<ConversationProps>) => <Conversation conversationId="c1" messages={gerar(4)} {...props} />;
const linhas = () => document.querySelectorAll("[role=listitem]");
const linha = (texto: string) => screen.getByText(texto).closest<HTMLElement>("[role=listitem]")!;

beforeEach(() => {
  vi.useFakeTimers({ now: HOJE, toFake: ["Date"] });
  // O jsdom não mede nada: com linhas de altura 0, todas caberiam na tela.
  Object.defineProperty(HTMLElement.prototype, "offsetHeight", { configurable: true, get: () => 60 });
  return () => { vi.useRealTimers(); delete (HTMLElement.prototype as { offsetHeight?: number }).offsetHeight; };
});

/** Tudo o que o leitor de tela ouviu desde que a função foi chamada. */
function ouvir() {
  const falas: string[] = [], voz = screen.getByRole("status");
  new MutationObserver(() => { if (voz.textContent?.trim()) falas.push(voz.textContent.trim()); }).observe(voz, { childList: true, characterData: true, subtree: true });
  return async () => { await act(async () => { await Promise.resolve(); }); return falas; };
}

provarContrato("Conversation", extras => (
  <Conversation {...extras} conversationId="c" title="Cobranças" search avatars hasOlder onLoadOlder={() => {}} composer={<textarea aria-label="Mensagem" />} error="x"
    messages={[msg(1, { author: { name: "Ana Souza" }, createdAt: new Date(2026, 11, 24) }), msg(2)]} />
), ["header", "list", "older", "day", "message", "avatar", "author", "content", "footer", "notice", "composer"]);

describe("herdar: a linha é a mesma quando só o id muda", () => {
  const de = (ids: string[], papel: ConversationMessage["role"] = "user") => ids.map(id => ({ id, role: papel, content: "", createdAt: 0 }));
  const seguir = (...listas: ConversationMessage[][]) => listas.reduce<ReturnType<typeof herdar> | null>((antes, lista) => herdar(antes, lista, false), null)!;

  it("troca o id provisório pelo definitivo no mesmo lugar", () => {
    const depois = seguir(de(["a", "tmp"]), de(["a", "b"]));
    expect(depois.chaves).toEqual(["a", "tmp"]);
    expect(depois.novas.size).toBe(0);
  });
  it("trocar o id e receber a resposta na mesma mudança: só a resposta é nova", () => {
    const depois = seguir(de(["a", "tmp"]), [...de(["a", "b"]), ...de(["r"], "assistant")]);
    expect(depois.chaves).toEqual(["a", "tmp", "r"]);
    expect([...depois.novas]).toEqual(["r"]);
  });
  it("mensagens antigas no começo não são novas", () => {
    const depois = seguir(de(["c", "d"]), de(["a", "b", "c", "d"]));
    expect(depois.chaves).toEqual(["a", "b", "c", "d"]);
    expect(depois.novas.size).toBe(0);
  });
  it("quem reaproveita o mesmo id provisório não ganha duas linhas com a mesma chave", () => {
    const { chaves } = seguir(de(["tmp"]), de(["a"]), de(["a", "tmp"]));
    expect(new Set(chaves).size).toBe(2);
  });
  it("papel diferente no mesmo lugar é outra mensagem", () => {
    expect(seguir(de(["a", "b"]), [...de(["a"]), ...de(["x"], "assistant")]).chaves).toEqual(["a", "x"]);
  });
});

describe("falaDe", () => {
  it("até 280 letras, inteira; acima, o primeiro parágrafo e o aviso de pronta; sem as marcas do Markdown", () => {
    expect(falaDe("Faltam **R$ 5.320**, veja [a lista](https://x.com).", "Resposta pronta.")).toBe("Faltam R$ 5.320, veja a lista.");
    expect(falaDe(`Primeiro.\n\n${"a ".repeat(200)}`, "Resposta pronta.")).toBe("Primeiro. Resposta pronta.");
    expect(falaDe("palavra ".repeat(100), "Resposta pronta.").length).toBeLessThan(310);
  });
});

describe("lista", () => {
  it("5.000 mensagens: até 40 linhas montadas, e abre no fim", () => {
    render(<Peca messages={gerar(5000)} />);
    expect(linhas().length).toBeGreaterThan(5);
    expect(linhas().length).toBeLessThanOrEqual(40);
    expect(screen.getByText("Mensagem número 4999")).toBeInTheDocument();
    expect(linha("Mensagem número 4999")).toHaveAttribute("aria-posinset", "5000");
  });
  it("até 100, todas ficam na página, para o Ctrl+F", () => {
    render(<Peca messages={gerar(100)} />);
    expect(linhas()).toHaveLength(100);
    expect(screen.queryByRole("button", { name: "Buscar na conversa" })).toBeNull();
  });
  it("um token redesenha 1 linha, mesmo com funções e textos escritos no lugar", () => {
    const desenhou = vi.fn(), desenhar = (m: ConversationMessage) => { desenhou(m.id); return m.content; };
    const Tela = ({ lista }: { lista: ConversationMessage[] }) => (
      <Peca messages={lista} renderMessage={desenhar} onEdit={() => {}} onRegenerate={() => {}} labels={{ copy: "Copiar" }} classNames={{ message: "x" }} sides={{ operator: "end" }} composer={<i />} />
    );
    const base = gerar(200);
    const { rerender } = render(<Tela lista={[...base, msg(200, { role: "assistant", content: "Olá", status: "running" })]} />);
    desenhou.mockClear();
    rerender(<Tela lista={[...base, msg(200, { role: "assistant", content: "Olá, tudo", status: "running" })]} />);
    expect(desenhou.mock.calls).toEqual([["m200"]]);
  });
  it("trocar o id mantém a mesma linha e o foco nela", () => {
    const base = gerar(2), { rerender } = render(<Peca messages={[...base, msg(2, { id: "tmp" })]} />);
    const antes = linha("Mensagem número 2"), copiar = within(antes).getByRole("button", { name: "Copiar" });
    act(() => copiar.focus());
    rerender(<Peca messages={[...base, msg(2, { id: "definitivo" })]} />);
    expect(linha("Mensagem número 2")).toBe(antes);
    expect(copiar).toHaveFocus();
  });
  it("trocar de conversa começa outra lista, e o foco não cai no body", () => {
    const { rerender } = render(<Peca />), copiar = within(linha("Mensagem número 1")).getByRole("button", { name: "Copiar" });
    act(() => copiar.focus());
    rerender(<Peca conversationId="c2" messages={gerar(2, 50)} />);
    expect(screen.queryByText("Mensagem número 1")).toBeNull();
    expect(document.body).not.toHaveFocus();
  });
});

describe("barras", () => {
  const entrada = () => document.querySelector("[data-mode]")!;
  it("o MessageInput vira vidro sozinho; presas ou com a aparência pedida, não", () => {
    const { rerender } = render(<Peca composer={<MessageInput onSend={() => {}} />} />), campo = screen.getByRole("textbox");
    expect(entrada()).toHaveAttribute("data-appearance", "glass");
    expect(entrada()).toHaveAttribute("data-weight", "thick");
    rerender(<Peca chrome="docked" composer={<MessageInput onSend={() => {}} />} />);
    expect(entrada()).toHaveAttribute("data-appearance", "panel");
    expect(document.querySelector("[data-weight]")).toBeNull();
    // Trocar as barras não apaga o que foi digitado.
    expect(screen.getByRole("textbox")).toBe(campo);
    rerender(<Peca composer={<MessageInput onSend={() => {}} appearance="flat" />} />);
    expect(entrada()).toHaveAttribute("data-appearance", "flat");
  });
  it("focus() vai ao campo; sem um que aceite texto, às mensagens", () => {
    const controles = createRef<ConversationHandle>(), { rerender } = render(<Peca controls={controles} composer={<MessageInput onSend={() => {}} onUpload={async () => 1} />} />);
    act(() => controles.current!.focus());
    expect(screen.getByRole("textbox")).toHaveFocus();
    rerender(<Peca controls={controles} composer={<MessageInput onSend={() => {}} closed={{ reason: "Encerrada" }} />} />);
    act(() => controles.current!.focus());
    expect(screen.getByRole("group", { name: "Mensagens" })).toHaveFocus();
  });
});

describe("momentos", () => {
  const moments: ConversationMoment[] = [
    { id: "b", messageId: "m2", kind: "approval", label: "Reembolso espera aprovação" }, { id: "a", messageId: "m0", kind: "handoff", label: "A IA passou para Ana" }, { id: "c", messageId: "fora", kind: "note", label: "Nota" },
  ];
  it("junta os próximos, sem duas marcas a menos de 24 px nem fora do trilho", () => {
    const itens = [0, 0.01, 0.5, 0.52, 0.99].map((v, i) => ({ id: String(i), chave: String(v), label: "", kind: "note" }) as Momento), marcas = agrupar(itens, 400, Number);
    expect(marcas.map(m => [m.y, m.itens.length])).toEqual([[12, 2], [200, 2], [388, 1]]);
  });
  it("o botão lista na ordem da conversa só os que já estão nela; Esc fecha e devolve o foco", () => {
    const { rerender } = render(<Peca />);
    expect(screen.queryByRole("button", { name: "Momentos da conversa" })).toBeNull();
    rerender(<Peca moments={moments} />);
    const abrir = screen.getByRole("button", { name: "Momentos da conversa" });
    fireEvent.click(abrir);
    const lista = screen.getByRole("list", { name: "Momentos da conversa" });
    expect(within(lista).getAllByRole("button").map(b => b.textContent)).toEqual([expect.stringMatching(/^A IA passou para AnaHoje, /), expect.stringMatching(/^Reembolso espera aprovaçãoHoje, /)]);
    act(() => within(lista).getAllByRole("button")[0]!.focus());
    fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    expect(screen.queryByRole("list", { name: "Momentos da conversa" })).toBeNull();
    expect(abrir).toHaveFocus();
    fireEvent.click(abrir);
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole("list", { name: "Momentos da conversa" })).toBeNull();
  });
});

describe("leitor de tela", () => {
  it("o Approval e o MessageInput de dentro falam pela voz da conversa, e só por ela", async () => {
    const pedido = (status: "waiting" | "approved") => () => <Approval status={status} title="Reembolsar R$ 90" requestedBy="IA" reversible confirmLabel="Reembolsar" onApprove={() => {}} onDeny={() => {}} />;
    const Tela = ({ status }: { status: "waiting" | "approved" }) => <Peca messages={[msg(1)]} renderMessage={pedido(status)} composer={<MessageInput onSend={() => {}} responding onStop={() => {}} />} />;
    const { rerender } = render(<Tela status="waiting" />), vozes = screen.getAllByRole("status"), voz = vozes.at(-1)!;
    // A função mudou de identidade: a linha continua a mesma, e o recibo é a novidade.
    rerender(<Tela status="approved" />);
    await waitFor(() => expect(voz).toHaveTextContent("Reembolsar R$ 90: Aprovada"));
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "oi" } });
    fireEvent.keyDown(screen.getByRole("textbox"), { key: "Enter" });
    await waitFor(() => expect(voz).toHaveTextContent("Pare a resposta ou espere terminar para enviar"));
    for (const outra of screen.getAllByRole("status")) if (outra !== voz) expect(outra).toBeEmptyDOMElement();
  });
  it("a resposta que chega de uma vez é dita uma vez; a própria mensagem não é dita", async () => {
    const { rerender } = render(<Peca messages={gerar(2)} />), falas = ouvir();
    rerender(<Peca messages={gerar(3)} />);
    rerender(<Peca messages={gerar(4)} />);
    rerender(<Peca messages={gerar(4)} />);
    expect(await falas()).toEqual(["IA: Mensagem número 3"]);
  });
  it("com streaming, diz que começou e lê a resposta pronta, sem repetir a cada token", async () => {
    const base = gerar(3), { rerender } = render(<Peca messages={base} />), falas = ouvir();
    for (let i = 0; i < 20; i++) { rerender(<Peca messages={[...base, msg(3, { content: "oi ".repeat(i), status: "running" })]} />); await falas(); }
    rerender(<Peca messages={[...base, msg(3, { content: "Pronto, enviei." })]} />);
    expect(await falas()).toEqual(["Respondendo", "IA: Pronto, enviei."]);
  });
  it("cinco juntas viram uma contagem", async () => {
    const { rerender } = render(<Peca messages={gerar(4)} />), falas = ouvir();
    rerender(<Peca messages={[...gerar(4), ...[4, 5, 6, 7, 8].map(i => msg(i, { role: "operator" }))]} />);
    expect(await falas()).toEqual(["5 novas mensagens"]);
  });
  it("histórico, primeira carga e troca de versão não são novidade", async () => {
    const { rerender } = render(<Peca messages={[]} loading />), falas = ouvir();
    rerender(<Peca messages={gerar(4, 10)} />);
    rerender(<Peca messages={gerar(14)} />);
    const versoes = (n: number) => [msg(0), msg(1, { id: `v${n}`, content: `Versão ${n}`, version: { index: n, count: 2 } }), ...(n ? gerar(2, 2) : [])];
    rerender(<Peca conversationId="v" messages={versoes(0)} onVersionChange={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: "Próxima versão" }));
    rerender(<Peca conversationId="v" messages={versoes(1)} onVersionChange={() => {}} />);
    expect(await falas()).toEqual([]);
  });
  it("resposta interrompida é dita com o motivo", async () => {
    const base = gerar(3), { rerender } = render(<Peca messages={[...base, msg(3, { status: "running" })]} />), falas = ouvir();
    rerender(<Peca messages={[...base, msg(3, { status: "cancelled" })]} />);
    expect(await falas()).toEqual(["Você interrompeu a resposta."]);
  });
  it("cada linha diz quem falou", () => {
    render(<Peca messages={[msg(0), msg(1), msg(2, { role: "operator", author: { name: "Ana Souza" } })]} />);
    expect([...linhas()].map(l => l.textContent)).toEqual([expect.stringMatching(/^Você/), expect.stringMatching(/^IA/), expect.stringMatching(/^Ana Souza/)]);
  });
});

describe("editar", () => {
  const abrir = async (onEdit: ConversationProps["onEdit"]) => {
    render(<Peca messages={gerar(3)} onEdit={onEdit} />);
    await userEvent.click(within(linha("Mensagem número 2")).getByRole("button", { name: "Editar" }));
    return screen.getByRole("textbox", { name: "Editar mensagem" });
  };
  it("só a própria mensagem; Esc cancela e devolve o foco ao botão", async () => {
    const onEdit = vi.fn(), campo = await abrir(onEdit);
    expect(within(linha("Mensagem número 1")).queryByRole("button", { name: "Editar" })).toBeNull();
    expect(campo).toHaveFocus();
    await userEvent.type(campo, " mudou{Escape}");
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(within(linha("Mensagem número 2")).getByRole("button", { name: "Editar" })).toHaveFocus();
    expect(onEdit).not.toHaveBeenCalled();
  });
  it("salvar que falha mantém o texto e diz o que houve; dando certo, fecha", async () => {
    let falhar = true;
    const onEdit = vi.fn(async () => { if (falhar) throw new Error("rede"); }), campo = await abrir(onEdit);
    await userEvent.clear(campo);
    await userEvent.type(campo, "Texto novo");
    await userEvent.click(screen.getByRole("button", { name: "Salvar" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível salvar. Seu texto continua aqui.");
    expect(campo).toHaveValue("Texto novo");
    falhar = false;
    await userEvent.keyboard("{Control>}{Enter}{/Control}");
    expect(onEdit).toHaveBeenLastCalledWith("m2", "Texto novo");
    await waitFor(() => expect(screen.queryByRole("textbox")).toBeNull());
  });
  it("texto vazio ou igual não é enviado", async () => {
    const onEdit = vi.fn(), campo = await abrir(onEdit);
    await userEvent.clear(campo);
    await userEvent.click(screen.getByRole("button", { name: "Salvar" }));
    expect(onEdit).not.toHaveBeenCalled();
    expect(campo).toBeInTheDocument();
  });
});

describe("ações", () => {
  it("'2 de 3' troca pelo teclado, e o foco fica no botão mesmo com outro id", async () => {
    function Tela() {
      const [n, setN] = useState(1);
      return <Peca messages={[msg(0), msg(1, { id: `v${n}`, content: `Versão ${n + 1}`, version: { index: n, count: 3 } })]} onVersionChange={(_, i) => setN(i)} />;
    }
    render(<Tela />);
    expect(screen.getByText("2 de 3")).toBeInTheDocument();
    const proxima = screen.getByRole("button", { name: "Próxima versão" });
    act(() => proxima.focus());
    await userEvent.keyboard("{Enter}");
    expect(screen.getByText("Versão 3")).toBeInTheDocument();
    expect(proxima).toHaveFocus();
    expect(proxima).toHaveAttribute("aria-disabled", "true");
    await userEvent.keyboard("{Enter}");
    expect(screen.getByText("3 de 3")).toBeInTheDocument();
  });
  it("cada situação tem texto e saída próprios", async () => {
    const onRegenerate = vi.fn(), onContinue = vi.fn(), onResend = vi.fn();
    render(<Peca {...{ onRegenerate, onContinue, onResend }} messages={[
      msg(0, { status: "error" }), msg(1, { status: "error" }), msg(2, { role: "assistant", status: "truncated" }), msg(3, { status: "interrupted" }), msg(4, { status: "pending" }), msg(5, { status: "pending", content: "" }),
    ]} />);
    for (const t of ["Não foi enviada.", "A resposta falhou.", "A resposta chegou ao limite de tamanho.", "A resposta parou no meio.", "Enviando…", "Respondendo"]) expect(screen.getByText(t)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Enviar de novo" }));
    await userEvent.click(screen.getByRole("button", { name: "Continuar" }));
    await userEvent.click(screen.getAllByRole("button", { name: "Tentar de novo" })[1]!);
    expect([onResend.mock.calls, onContinue.mock.calls, onRegenerate.mock.calls]).toEqual([[["m0"]], [["m2"]], [["m3"]]]);
  });
  it("avaliar marca o botão, e a pessoa pode pôr ações próprias", async () => {
    const onFeedback = vi.fn();
    render(<Peca messages={[msg(1, { feedback: "up" })]} onFeedback={onFeedback} renderActions={m => <button>Encaminhar {m.id}</button>} />);
    expect(screen.getByRole("button", { name: "Boa resposta" })).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(screen.getByRole("button", { name: "Resposta ruim" }));
    expect(onFeedback).toHaveBeenCalledWith("m1", "down");
    expect(screen.getByRole("button", { name: "Encaminhar m1" })).toBeInTheDocument();
  });
});

describe("busca", () => {
  it("acha sem acento, começa pela mais recente, leva à mensagem e devolve o foco ao fechar", async () => {
    // O jsdom não rola nem tem altura de conteúdo.
    vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(1e6);
    HTMLElement.prototype.scrollTo = function (this: HTMLElement, onde: ScrollToOptions) { this.scrollTop = onde.top!; this.dispatchEvent(new Event("scroll")); } as typeof HTMLElement.prototype.scrollTo;
    onTestFinished(() => { delete (HTMLElement.prototype as Partial<HTMLElement>).scrollTo; });
    const lista = gerar(300).map((m, i) => (i === 10 || i === 280 ? { ...m, content: `Emissão da nota ${i}` } : m));
    render(<Peca messages={lista} />);
    const botao = screen.getByRole("button", { name: "Buscar na conversa" });
    await userEvent.click(botao);
    const campo = screen.getByRole("searchbox", { name: "Buscar na conversa" });
    expect(campo).toHaveFocus();
    await userEvent.type(campo, "emissao");
    expect(await screen.findByText("2 de 2", { selector: "span" })).toBeInTheDocument();
    expect(linha("Emissão da nota 280")).toHaveAttribute("data-found");
    await userEvent.keyboard("{Enter}");
    expect(await screen.findByText("1 de 2", { selector: "span" })).toBeInTheDocument();
    await userEvent.clear(campo);
    await userEvent.type(campo, "xyz");
    expect(await screen.findByText("Nada encontrado", { selector: "span" })).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("searchbox")).toBeNull();
    expect(screen.getByRole("button", { name: "Buscar na conversa" })).toHaveFocus();
  });
  it("abre por fora, com controls", () => {
    const controles = createRef<ConversationHandle>();
    render(<Peca controls={controles} />);
    act(() => controles.current!.openSearch());
    expect(screen.getByRole("searchbox")).toHaveFocus();
  });
});

describe("estados", () => {
  it("vazia, carregando e erro", async () => {
    const onRetry = vi.fn(), { rerender } = render(<Peca messages={[]} />);
    expect(screen.getByText("Nenhuma mensagem ainda")).toBeInTheDocument();
    rerender(<Peca messages={[]} empty={<p>Comece por aqui</p>} />);
    expect(screen.getByText("Comece por aqui")).toBeInTheDocument();
    rerender(<Peca messages={[]} loading />);
    expect(screen.getByText("Carregando a conversa…")).toBeInTheDocument();
    rerender(<Peca messages={[]} error={new Error("500")} onRetry={onRetry} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível carregar a conversa.");
    await userEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));
    expect(onRetry).toHaveBeenCalledOnce();
  });
  it("erro com mensagens na tela não esconde a conversa", () => {
    render(<Peca error="x" onRetry={() => {}} />);
    expect(screen.getByText("Mensagem número 3")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível atualizar a conversa.");
  });
  it("antigas: carregar, carregando, erro só nelas e começo da conversa", async () => {
    const onLoadOlder = vi.fn(), { rerender } = render(<Peca hasOlder onLoadOlder={onLoadOlder} messages={gerar(120)} />);
    await userEvent.click(screen.getByRole("button", { name: "Carregar anteriores" }));
    expect(onLoadOlder).toHaveBeenCalledTimes(1);
    rerender(<Peca hasOlder loadingOlder onLoadOlder={onLoadOlder} messages={gerar(120)} />);
    expect(screen.getByText("Carregando anteriores…")).toBeInTheDocument();
    rerender(<Peca hasOlder olderError="x" onLoadOlder={onLoadOlder} messages={gerar(120)} />);
    expect(screen.getByText("Falha ao carregar.")).toBeInTheDocument();
    expect(screen.getByText("Mensagem número 119")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));
    expect(onLoadOlder).toHaveBeenCalledTimes(2);
    rerender(<Peca hasOlder={false} onLoadOlder={onLoadOlder} messages={gerar(120)} />);
    expect(screen.getByText("Começo da conversa")).toBeInTheDocument();
  });
  it("separa os dias, e não escreve 'Hoje' quando a conversa toda é de hoje", () => {
    const { rerender } = render(<Peca />);
    expect(screen.queryByText("Hoje")).toBeNull();
    rerender(<Peca messages={[msg(1, { createdAt: new Date(2025, 11, 24, 9) }), msg(2, { createdAt: new Date(2026, 11, 25, 9) }), msg(3)]} />);
    for (const t of ["24 de dezembro de 2025", "Ontem", "Hoje"]) expect(screen.getByText(t)).toBeInTheDocument();
  });
});

describe("personalizar", () => {
  it("lados, dono das mensagens e forma", () => {
    render(<Peca ownRole="operator" sides={{ assistant: "end" }} variant="bubbles" appearance="flat" messages={[msg(0), msg(1), msg(2, { role: "operator" })]} />);
    expect([...linhas()].map(l => (l as HTMLElement).dataset.side)).toEqual(["start", "end", "end"]);
    expect(screen.getByRole("region", { name: "Conversa" })).toHaveAttribute("data-appearance", "flat");
  });
  it("cada parte tem o próprio render", () => {
    render(<Peca messages={[msg(1, { author: { name: "Ana" }, createdAt: new Date(2026, 11, 25) }), msg(2)]}
      renderMessage={m => <b>{m.content.toUpperCase()}</b>} renderAvatar={m => <i>av-{m.id}</i>} renderDay={d => <span>dia {d.getDate()}</span>} />);
    for (const t of ["MENSAGEM NÚMERO 1", "av-m1", "dia 25", "dia 26"]) expect(screen.getByText(t)).toBeInTheDocument();
  });
});
