import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ChatThread, ContextMenu, DatePicker, NotificationCenter, SignupForm, type ChatMessage, type NotificationItem } from "../src";

afterEach(() => vi.useRealTimers());

describe("ContextMenu", () => {
  const montar = (clicou = vi.fn()) => {
    render(<ContextMenu label="Linha" items={[{ id: "a", label: "Abrir" }]}><input aria-label="Nome" /><button onClick={clicou}>Salvar</button></ContextMenu>);
    return clicou;
  };

  it("não toma o teclado nem o clique de quem está dentro", async () => {
    const clicou = montar();
    await userEvent.type(screen.getByLabelText("Nome"), "a b c");
    expect(screen.getByLabelText("Nome")).toHaveValue("a b c");
    screen.getByRole("button", { name: "Salvar" }).focus();
    await userEvent.keyboard("{Enter}");
    expect(clicou).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("item sem ícone não ganha um de enfeite", () => {
    montar();
    fireEvent.contextMenu(screen.getByLabelText("Nome"));
    expect(screen.getByRole("menuitem", { name: "Abrir" }).querySelector("svg")).toBeNull();
  });

  it("abre com o botão direito e, com o foco na área, com Enter", async () => {
    montar();
    fireEvent.contextMenu(screen.getByLabelText("Nome"));
    expect(screen.getByRole("menuitem", { name: "Abrir" })).toHaveFocus();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    await waitFor(() => expect(screen.getByRole("group", { name: "Linha" })).toHaveFocus());
    await userEvent.keyboard("{Enter}");
    expect(screen.getByRole("menu")).toBeInTheDocument();
  });

  it("abre ao segurar o dedo, e rolar com o dedo não abre", () => {
    vi.useFakeTimers();
    montar();
    const area = screen.getByLabelText("Linha");
    const dedo = { pointerType: "touch", pointerId: 1, isPrimary: true, button: 0 };
    fireEvent.pointerDown(area, { ...dedo, clientX: 10, clientY: 10 });
    fireEvent.pointerMove(area, { ...dedo, clientX: 10, clientY: 40 });
    act(() => { vi.advanceTimersByTime(1000); });
    expect(screen.queryByRole("menu")).toBeNull();
    fireEvent.pointerUp(area, dedo);
    fireEvent.pointerDown(area, { ...dedo, clientX: 10, clientY: 10 });
    act(() => { vi.advanceTimersByTime(1000); });
    expect(screen.getByRole("menu")).toBeInTheDocument();
  });
});

describe("NotificationCenter", () => {
  const um: NotificationItem = { id: "1", title: "Primeiro", time: "1 min" };
  const dois: NotificationItem = { id: "2", title: "Segundo", time: "agora" };
  const sino = (n: number) => screen.getByRole("button", { name: n ? `Notificações, ${n} ${n === 1 ? "não lida" : "não lidas"}` : "Notificações", hidden: true });

  it("mostra o aviso que chega depois, sem perder o que a pessoa já fez", async () => {
    const { rerender } = render(<NotificationCenter notifications={[um]} />);
    await userEvent.click(sino(1));
    await userEvent.click(screen.getByRole("button", { name: "Marcar todas como lidas" }));
    expect(sino(0)).toBeInTheDocument();
    rerender(<NotificationCenter notifications={[dois, um]} />);
    expect(sino(1)).toBeInTheDocument();
    expect(screen.getByText("Segundo")).toBeInTheDocument();
    expect(screen.getByText("lida")).toBeInTheDocument();
  });

  it("diz quantas faltam ler em um lugar só, e conta para o leitor de tela", () => {
    render(<NotificationCenter notifications={[um, dois, { ...um, id: "3", title: "Terceiro" }]} open />);
    expect(screen.getAllByText("3")).toHaveLength(1);
    expect(sino(3)).toContainElement(screen.getByText("3"));
    expect(screen.getByText("3 novidades esperam por você")).toHaveAttribute("aria-live", "polite");
  });

  it("o que o sistema manda depois vence, e um aviso dispensado pode voltar", async () => {
    const { rerender } = render(<NotificationCenter notifications={[um]} open />);
    await userEvent.click(screen.getByRole("button", { name: /^Primeiro/ }));
    await userEvent.click(screen.getByRole("button", { name: "Marcar como lida" }));
    rerender(<NotificationCenter notifications={[{ ...um, read: true }]} open />);
    rerender(<NotificationCenter notifications={[um]} open />);
    expect(sino(1)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Dispensar" }));
    expect(sino(0)).toBeInTheDocument();
    rerender(<NotificationCenter notifications={[]} open />);
    rerender(<NotificationCenter notifications={[um]} open />);
    expect(sino(1)).toBeInTheDocument();
  });
});

describe("DatePicker", () => {
  it("escolher o dia fecha na hora e devolve o foco uma vez só", async () => {
    function Tela() {
      const [dia, setDia] = useState<Date | undefined>(new Date(2026, 11, 10));
      return <><DatePicker label="Dia" value={dia} onChange={setDia} /><input aria-label="Depois" /></>;
    }
    render(<Tela />);
    await userEvent.click(screen.getByLabelText("Dia"));
    await userEvent.keyboard("{ArrowRight}{Enter}");
    expect(screen.getByLabelText("Dia")).toHaveFocus();
    expect(screen.getByLabelText("Dia")).toHaveAttribute("aria-expanded", "false");
    screen.getByLabelText("Depois").focus();
    await new Promise(r => setTimeout(r, 300));
    expect(screen.getByLabelText("Depois")).toHaveFocus();
  });
});

describe("SignupForm", () => {
  it("entrar por provedor não diz que a conta existe nem inventa dados", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const escolheu = vi.fn();
    render(<SignupForm onProvider={escolheu} />);
    fireEvent.click(screen.getByRole("button", { name: "Criar conta com Google" }));
    await act(() => vi.advanceTimersByTimeAsync(2000));
    expect(escolheu).toHaveBeenCalledWith("Google");
    expect(screen.queryByText(/Sua conta está pronta/)).toBeNull();
    expect(screen.getByLabelText("Nome completo")).toHaveValue("");
    expect(screen.getByRole("button", { name: "Criar conta com Google" })).not.toHaveAttribute("aria-busy");
  });

  it("mostra o erro quando o provedor falha", async () => {
    render(<SignupForm onProvider={() => Promise.reject(new Error("O Google não respondeu."))} />);
    await userEvent.click(screen.getByRole("button", { name: "Criar conta com Google" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("O Google não respondeu.");
  });

  it("não espera além do envio de verdade", async () => {
    render(<SignupForm onSubmit={async () => {}} />);
    await userEvent.type(screen.getByLabelText("Nome completo"), "Ana Souza");
    await userEvent.type(screen.getByLabelText("E-mail de trabalho"), "ana@exemplo.com.br");
    await userEvent.type(screen.getByLabelText("Senha"), "Senha-forte-123");
    const antes = performance.now();
    await userEvent.click(screen.getByRole("button", { name: "Criar conta" }));
    await screen.findByText("Boas-vindas, Ana");
    expect(performance.now() - antes).toBeLessThan(600);
  });
});

describe("ChatThread", () => {
  const pessoas = [{ id: "eu", name: "Você" }, { id: "ana", name: "Ana" }];
  const conversa = (de: number, ate: number, quem = "ana"): ChatMessage[] =>
    Array.from({ length: ate - de }, (_, k) => ({ id: `m${de + k}`, authorId: quem, text: `Mensagem ${de + k}`, createdAt: "2026-12-23T14:00:00Z" }));
  const linha = (texto: string) => screen.getByText(texto).closest("li")!;
  const Tela = ({ m }: { m: ChatMessage[] }) => <ChatThread currentUserId="eu" participants={pessoas} messages={m} />;

  it("histórico entra parado; mensagem nova entra com movimento", () => {
    const { rerender } = render(<Tela m={conversa(10, 12)} />);
    rerender(<Tela m={conversa(8, 12)} />);
    expect(linha("Mensagem 8")).not.toHaveAttribute("data-entra");
    rerender(<Tela m={conversa(8, 13)} />);
    expect(linha("Mensagem 12")).toHaveAttribute("data-entra");
  });

  it("trocar de conversa troca tudo de uma vez", () => {
    const { rerender } = render(<Tela m={conversa(0, 3)} />);
    rerender(<Tela m={conversa(50, 53)} />);
    expect(screen.queryByText("Mensagem 1")).toBeNull();
    expect(linha("Mensagem 50")).not.toHaveAttribute("data-entra");
  });
});
