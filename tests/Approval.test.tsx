import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { StrictMode, useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Approval, type ApprovalProps, type ApprovalStatus } from "../src/componentes/approval/Approval";
import { destacar } from "../src/componentes/approval/destacar";
import { VozContexto } from "../src/ia/voz";
import { provarContrato } from "./apoio-contrato";

const base: ApprovalProps = {
  status: "waiting", title: "Enviar lembrete para 3 clientes", requestedBy: "Assistente de cobrança", reversible: true,
  confirmLabel: "Enviar lembrete", onApprove: () => {}, onDeny: () => {},
};
const Pedido = (props: Partial<ApprovalProps>) => <Approval {...base} {...props} />;
const aprovar = () => screen.getByRole("button", { name: "Enviar lembrete" });
const recusar = () => screen.getByRole("button", { name: "Recusar" });
const adiado = () => { let ok!: () => void, falhar!: (e: unknown) => void; const promessa = new Promise<void>((a, b) => { ok = a; falhar = b; }); return { promessa, ok, falhar }; };
const espera = (ms: number) => act(() => new Promise(r => setTimeout(r, ms)));

afterEach(() => { vi.useRealTimers(); });

describe("decidir", () => {
  it("clique duplo aprova uma vez, e o foco fica no botão durante o envio", async () => {
    const { promessa } = adiado(), onApprove = vi.fn(() => promessa);
    render(<Pedido onApprove={onApprove} />);
    act(() => aprovar().focus());
    fireEvent.click(aprovar());
    fireEvent.click(aprovar());
    fireEvent.click(recusar());
    expect(onApprove).toHaveBeenCalledOnce();
    expect(aprovar()).toHaveFocus();
    expect(aprovar()).toHaveAttribute("aria-disabled", "true");
    expect(recusar()).toHaveAttribute("aria-disabled", "true");
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("não diz que foi aprovada antes da resposta, mesmo com a situação adiantada ou o prazo vencido no meio", async () => {
    const { promessa, ok } = adiado(), onApprove = () => promessa;
    const { rerender } = render(<Pedido onApprove={onApprove} expiresAt={new Date(Date.now() + 80)} />);
    fireEvent.click(aprovar());
    await espera(200);
    expect(screen.queryByText(/pode ter vencido/)).toBeNull();
    rerender(<Pedido onApprove={onApprove} status="approved" decidedBy="Marina" />);
    expect(screen.queryByText(/Aprovada/)).toBeNull();
    // O servidor recusou: a tela nunca chegou a dizer "aprovada".
    rerender(<Pedido onApprove={onApprove} status="expired" />);
    expect(screen.queryByText(/venceu/)).toBeNull();
    await act(async () => ok());
    await waitFor(() => expect(screen.getAllByText(/O prazo venceu sem decisão/).length).toBeGreaterThan(0));
    expect(screen.queryByText(/Aprovada/)).toBeNull();
  });

  it("com a resposta dada e a situação ainda parada, continua travado até ela mudar", async () => {
    const onApprove = vi.fn(async () => {});
    const { rerender } = render(<Pedido onApprove={onApprove} />);
    fireEvent.click(aprovar());
    await espera(600);
    fireEvent.click(aprovar());
    expect(onApprove).toHaveBeenCalledOnce();
    expect(screen.getAllByText(/Esperando a confirmação/).length).toBeGreaterThan(0);
    rerender(<Pedido onApprove={onApprove} error="O servidor não aceitou." />);
    fireEvent.click(aprovar());
    expect(onApprove).toHaveBeenCalledTimes(2);
  });

  it("depois da decisão, o foco vai ao recibo; quem estava fora não é puxado", async () => {
    const { rerender } = render(<><button>Fora</button><Pedido /></>);
    act(() => aprovar().focus());
    rerender(<><button>Fora</button><Pedido status="approved" decidedBy="Marina" /></>);
    expect(document.activeElement).toHaveTextContent("Aprovada por Marina");
    rerender(<><button>Fora</button><Pedido /></>);
    act(() => screen.getByRole("button", { name: "Fora" }).focus());
    rerender(<><button>Fora</button><Pedido status="denied" /></>);
    expect(screen.getByRole("button", { name: "Fora" })).toHaveFocus();
  });

  it("busy de fora trava os botões", () => {
    const onApprove = vi.fn();
    render(<Pedido busy onApprove={onApprove} />);
    fireEvent.click(aprovar());
    expect(onApprove).not.toHaveBeenCalled();
  });

  it("clique em um bloco que acabou de aparecer não aprova e explica; o teclado não depende do lugar", async () => {
    const onApprove = vi.fn();
    render(<Pedido onApprove={onApprove} />);
    fireEvent.click(aprovar(), { detail: 1 });
    expect(onApprove).not.toHaveBeenCalled();
    expect(screen.getAllByText(/mudou de lugar/).length).toBeGreaterThan(0);
    await espera(400);
    fireEvent.click(aprovar(), { detail: 1 });
    expect(onApprove).toHaveBeenCalledOnce();
  });
});

describe("recusar", () => {
  it("pede o motivo, e a falha o mantém digitado", async () => {
    const onDeny = vi.fn(() => Promise.reject(new Error("ECONNRESET")));
    render(<Pedido onDeny={onDeny} />);
    fireEvent.click(recusar());
    const motivo = screen.getByRole("textbox", { name: /Motivo da recusa/ });
    expect(motivo).toHaveFocus();
    fireEvent.change(motivo, { target: { value: "  Cliente já pagou  " } });
    fireEvent.click(screen.getByRole("button", { name: "Confirmar recusa" }));
    expect(onDeny).toHaveBeenCalledWith("Cliente já pagou");
    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível confirmar sua decisão");
    expect(screen.getByRole("alert")).not.toHaveTextContent("ECONNRESET");
    expect(motivo).toHaveValue("  Cliente já pagou  ");
  });

  it("Voltar e Esc guardam o texto e devolvem o foco", () => {
    render(<Pedido />);
    fireEvent.click(recusar());
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "Falta o valor" } });
    fireEvent.keyDown(screen.getByRole("textbox"), { key: "Escape" });
    expect(recusar()).toHaveFocus();
    fireEvent.click(recusar());
    expect(screen.getByRole("textbox")).toHaveValue("Falta o valor");
    fireEvent.click(screen.getByRole("button", { name: "Voltar" }));
    expect(recusar()).toHaveFocus();
  });

  it("sem motivo quando dispensado; exigido, diz o que falta e leva o foco", () => {
    const onDeny = vi.fn();
    const { unmount } = render(<Pedido onDeny={onDeny} denyReason="none" />);
    fireEvent.click(recusar());
    expect(onDeny).toHaveBeenCalledWith(undefined);
    unmount();
    onDeny.mockClear();
    render(<Pedido onDeny={onDeny} denyReason="required" />);
    fireEvent.click(recusar());
    fireEvent.click(screen.getByRole("button", { name: "Confirmar recusa" }));
    expect(onDeny).not.toHaveBeenCalled();
    expect(screen.getByRole("textbox")).toBeInvalid();
    expect(screen.getByRole("textbox")).toHaveAccessibleDescription("Conte o motivo para recusar.");
  });
});

describe("risco e prazo", () => {
  it("prazo passado na tela só avisa, e o botão continua", () => {
    const onApprove = vi.fn();
    render(<Pedido expiresAt={new Date(Date.now() - 1000)} onApprove={onApprove} />);
    expect(screen.getByText(/O prazo pode ter vencido/)).toBeInTheDocument();
    fireEvent.click(aprovar());
    expect(onApprove).toHaveBeenCalledOnce();
  });

  it("o aviso de prazo aparece sozinho na hora, e data inválida não derruba a tela", () => {
    vi.useFakeTimers({ now: new Date(2026, 11, 26, 14, 0) });
    const { rerender } = render(<Pedido expiresAt={new Date(2026, 11, 26, 14, 2)} />);
    expect(screen.getByText(/Vence às 14:02/)).toHaveTextContent("em 2 min");
    act(() => { vi.advanceTimersByTime(61_000); });
    expect(screen.getByText(/Vence às 14:02/)).toHaveTextContent("em 1 min");
    act(() => { vi.advanceTimersByTime(60_000); });
    expect(screen.getByText(/O prazo pode ter vencido/)).toBeInTheDocument();
    rerender(<Pedido expiresAt={new Date(Number.NaN)} />);
    expect(screen.queryByText(/venc/i)).toBeNull();
  });

  it("diz se dá para desfazer", () => {
    const { rerender } = render(<Pedido reversible={false} />);
    expect(screen.getByText("Não dá para desfazer")).toBeInTheDocument();
    rerender(<Pedido reversible />);
    expect(screen.getByText("Dá para desfazer")).toBeInTheDocument();
    rerender(<Pedido reversible="Dá para cancelar em até 10 s" risk="high" />);
    expect(screen.getByText("Dá para cancelar em até 10 s")).toBeInTheDocument();
    expect(screen.getByText("Risco alto")).toBeInTheDocument();
  });

  it("só o risco alto troca a cor do botão de aprovar", () => {
    const { rerender } = render(<Pedido risk="medium" />);
    expect(aprovar().className).toContain("primary");
    rerender(<Pedido risk="high" />);
    expect(aprovar().className).toContain("danger-solid");
  });

  it("confirmação extra: sem marcar, não aprova e leva o foco à caixa", () => {
    const onApprove = vi.fn();
    render(<Pedido reversible={false} confirmation="Entendi que os dados serão apagados" onApprove={onApprove} />);
    fireEvent.click(aprovar());
    expect(onApprove).not.toHaveBeenCalled();
    const caixa = screen.getByRole("checkbox", { name: "Entendi que os dados serão apagados" });
    expect(caixa).toHaveFocus();
    expect(caixa).toBeInvalid();
    fireEvent.click(caixa);
    fireEvent.click(aprovar());
    expect(onApprove).toHaveBeenCalledOnce();
  });

  it("outro controle pode aprovar, e o que falta para aprovar aparece em texto", () => {
    const onApprove = vi.fn();
    const { rerender } = render(<Pedido onApprove={onApprove} renderApprove={({ approve, label, busy }) => <button onClick={approve} disabled={busy}>Segure: {label}</button>} />);
    fireEvent.click(screen.getByRole("button", { name: "Segure: Enviar lembrete" }));
    expect(onApprove).toHaveBeenCalledOnce();
    rerender(<Pedido requestId="b" onApprove={onApprove} blockedReason="Escolha um cliente" />);
    fireEvent.click(aprovar());
    expect(onApprove).toHaveBeenCalledOnce();
    expect(aprovar()).toHaveAccessibleDescription("Escolha um cliente");
  });
});

describe("o que muda", () => {
  it("Antes e Depois sempre com as palavras, e valor vazio escrito", () => {
    render(<Pedido changes={[{ label: "Plano", before: "Profissional", after: "Essencial" }, { label: "Telefone", before: null, after: "(11) 90000-0000" }, { label: "Bairro", before: "Centro", after: "" }]} />);
    const linhas = screen.getAllByRole("listitem").filter(li => li.textContent!.includes("Antes"));
    expect(linhas.map(li => li.textContent)).toEqual(["PlanoAntes ProfissionalDepois Essencial", "TelefoneAntes vazioDepois (11) 90000-0000", "BairroAntes CentroDepois vazio"]);
  });

  it("destaca só o miolo que mudou", () => {
    expect(destacar("vence dia 10 de janeiro", "vence dia 15 de janeiro")).toEqual([["vence dia ", "10", " de janeiro"], ["vence dia ", "15", " de janeiro"]]);
    expect(destacar("Básico", "Completo")).toBeNull();
    expect(destacar("igual aqui", "igual aqui")).toBeNull();
    expect(destacar("um dois", "um novo dois")).toEqual([["um ", "", "dois"], ["um ", "novo", " dois"]]);
  });

  it("lista longa abre com a quantidade certa", () => {
    render(<Pedido maxChanges={2} changes={Array.from({ length: 5 }, (_, i) => ({ label: `Campo ${i}`, before: "a", after: "b" }))} />);
    expect(screen.queryByText("Campo 3")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Mostrar mais 3" }));
    expect(screen.getByText("Campo 4")).toBeInTheDocument();
  });

  it("editar antes de aprovar entrega só o que mudou, e a falha não perde o texto", async () => {
    const onApprove = vi.fn(() => Promise.reject(new Error()));
    render(<Pedido onApprove={onApprove} changes={[{ id: "msg", label: "Mensagem", after: "Olá!", editable: true }, { label: "Assunto", after: "Aviso", editable: true }]} />);
    fireEvent.change(screen.getByRole("textbox", { name: "Mensagem" }), { target: { value: "Oi, tudo bem?" } });
    fireEvent.click(aprovar());
    expect(onApprove).toHaveBeenCalledWith({ edits: { msg: "Oi, tudo bem?" } });
    await screen.findByRole("alert");
    expect(screen.getByRole("textbox", { name: "Mensagem" })).toHaveValue("Oi, tudo bem?");
  });
});

describe("recibo", () => {
  const quando = new Date(2026, 11, 26, 14, 32);
  it.each<[ApprovalStatus, string]>([
    ["approved", "Aprovada por Marina às 14:32"], ["denied", "Recusada por Marina às 14:32"], ["expired", "O prazo venceu sem decisão"],
    ["superseded", "Substituída por um pedido mais novo"], ["failed", "Aprovada por Marina às 14:32, mas a ação falhou"], ["undone", "Desfeita por Marina às 14:32"],
  ])("%s diz quem e quando, sem botão de decidir", (status, texto) => {
    vi.useFakeTimers({ now: new Date(2026, 11, 26, 18, 0) });
    render(<Pedido status={status} decidedBy="Marina" decidedAt={quando} />);
    expect(screen.getByRole("group", { name: base.title })).toHaveTextContent(texto);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("de outro dia leva a data, e o motivo e o erro aparecem", () => {
    vi.useFakeTimers({ now: new Date(2026, 11, 28, 9, 0) });
    const { rerender } = render(<Pedido status="denied" decidedAt={quando} decisionNote="Cliente já pagou" />);
    expect(screen.getByText(/Recusada em 26\/12 às 14:32/)).toBeInTheDocument();
    expect(screen.getByText("Cliente já pagou")).toBeInTheDocument();
    rerender(<Pedido status="failed" error="O WhatsApp não respondeu." />);
    expect(screen.getByText("O WhatsApp não respondeu.")).toBeInTheDocument();
    expect(screen.getByText("Aprovada, mas a ação falhou")).toBeInTheDocument();
  });

  it("desfazer some no prazo, salvo se estiver em foco", () => {
    vi.useFakeTimers({ now: quando });
    const onUndo = vi.fn(), ate = new Date(quando.getTime() + 5000);
    const { unmount } = render(<Pedido status="approved" onUndo={onUndo} undoUntil={ate} />);
    act(() => { vi.advanceTimersByTime(5100); });
    expect(screen.queryByRole("button", { name: "Desfazer" })).toBeNull();
    unmount();
    vi.setSystemTime(quando);
    render(<Pedido status="approved" onUndo={onUndo} undoUntil={ate} />);
    const botao = screen.getByRole("button", { name: "Desfazer" });
    act(() => botao.focus());
    act(() => { vi.advanceTimersByTime(5100); });
    expect(botao).toHaveFocus();
    fireEvent.click(botao);
    expect(onUndo).toHaveBeenCalledOnce();
  });

  it("falha ao desfazer avisa e deixa tentar de novo", async () => {
    const onUndo = vi.fn(() => Promise.reject(new Error()));
    render(<Pedido status="approved" onUndo={onUndo} />);
    fireEvent.click(screen.getByRole("button", { name: "Desfazer" }));
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Desfazer" }));
    expect(onUndo).toHaveBeenCalledTimes(2);
  });
});

describe("aparecer e trocar", () => {
  it("não rouba o foco e fala uma vez só, também no StrictMode", async () => {
    const falas: string[] = [];
    const Tela = () => {
      const [n, setN] = useState(0);
      return <><button onClick={() => setN(n + 1)}>Token</button>{n > 0 ? <Pedido /> : null}</>;
    };
    render(<StrictMode><Tela /></StrictMode>);
    const token = screen.getByRole("button", { name: "Token" });
    act(() => token.focus());
    fireEvent.click(token);
    const regiao = screen.getByRole("status");
    expect(regiao).toBeEmptyDOMElement();
    new MutationObserver(() => falas.push(regiao.textContent!)).observe(regiao, { childList: true, characterData: true, subtree: true });
    for (let i = 0; i < 5; i++) { fireEvent.click(token); await espera(60); }
    expect(falas).toEqual([`Esperando sua aprovação: ${base.title}`]);
    expect(token).toHaveFocus();
  });

  it("fica calado ao aparecer quando alguém acima já anuncia; recibo antigo também não fala", async () => {
    render(<><VozContexto.Provider value><Pedido /></VozContexto.Provider><Pedido status="approved" /></>);
    await espera(200);
    for (const regiao of screen.getAllByRole("status")) expect(regiao).toBeEmptyDOMElement();
  });

  it("pedido novo no mesmo lugar: nada do anterior passa adiante, e o segundo Enter não aprova", async () => {
    const { promessa } = adiado(), onApprove = vi.fn(() => promessa), onDeny = vi.fn();
    const { rerender } = render(<Pedido requestId="a" onApprove={onApprove} onDeny={onDeny} />);
    fireEvent.click(recusar());
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "Motivo do primeiro" } });
    fireEvent.click(screen.getByRole("button", { name: "Voltar" }));
    act(() => aprovar().focus());
    fireEvent.click(aprovar());
    rerender(<Pedido requestId="b" title="Excluir 40 contatos" onApprove={onApprove} onDeny={onDeny} />);
    expect(document.activeElement).toHaveTextContent("Excluir 40 contatos");
    expect(document.activeElement!.tagName).not.toBe("BUTTON");
    // O envio do primeiro ainda corre, mas não trava o segundo.
    expect(aprovar()).not.toHaveAttribute("aria-disabled");
    fireEvent.click(recusar());
    expect(screen.getByRole("textbox")).toHaveValue("");
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Excluir 40 contatos"));
  });
});

describe("personalizar", () => {
  provarContrato("Approval esperando", extras => (
    <Approval {...base} {...extras} description="Porque venceu ontem" meta="1 de 3" scope="3 clientes" reversible={false} confirmation="Entendi" actions={<button>Ver conversa</button>} changes={[{ label: "Plano", before: "A", after: "B" }]}>
      <p>Prévia</p>
    </Approval>
  ), ["header", "title", "description", "meta", "body", "changes", "facts", "warning", "actions", "approve", "deny"]);
  provarContrato("Approval decidido", extras => <Approval {...base} {...extras} status="approved" onUndo={() => {}} />, ["receipt", "title", "actions", "undo"]);

  it("aparência, textos e conteúdo próprio; as ações extras também ficam no recibo", () => {
    const { rerender } = render(<Pedido appearance="flat" labels={{ deny: "Não enviar" }} actions={<button>Abrir conversa</button>} data-testid="a">Prévia do texto</Pedido>);
    expect(screen.getByTestId("a").dataset.appearance).toBe("flat");
    expect(screen.getByRole("button", { name: "Não enviar" })).toBeInTheDocument();
    expect(screen.getByText("Prévia do texto")).toBeInTheDocument();
    rerender(<Pedido status="failed" actions={<button>Abrir conversa</button>} data-testid="a" />);
    expect(within(screen.getByTestId("a")).getByRole("button", { name: "Abrir conversa" })).toBeInTheDocument();
  });
});
