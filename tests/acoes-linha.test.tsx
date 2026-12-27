import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Heart, ThumbsUp } from "lucide-react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ConfirmMorph, Reactions, SwipeActions, SwipeActionsRow } from "../src";

afterEach(() => { vi.useRealTimers(); });
const passar = (ms: number) => act(async () => { vi.advanceTimersByTime(ms); });

describe("Reactions", () => {
  it("soma, tira e some quando ninguém mais reagiu", async () => {
    const mudou = vi.fn();
    render(<Reactions options={[{ id: "c", label: "Curtir", icon: ThumbsUp }, { id: "a", label: "Amar", icon: Heart }]} defaultValue={[{ id: "c", count: 4, reacted: true }]} onValueChange={mudou} />);
    await userEvent.click(screen.getByRole("button", { name: "Curtir, 4" }));
    expect(mudou).toHaveBeenLastCalledWith([{ id: "c", count: 3, reacted: false }], { id: "c", reacted: false });
    await userEvent.click(screen.getByRole("button", { name: "Adicionar reação" }));
    await userEvent.click(screen.getByRole("button", { name: "Amar" }));
    expect(mudou).toHaveBeenLastCalledWith([{ id: "c", count: 3, reacted: false }, { id: "a", count: 1, reacted: true }], { id: "a", reacted: true });
    await userEvent.click(screen.getByRole("button", { name: "Amar, 1" }));
    expect(screen.queryByRole("button", { name: /^Amar,/ })).toBeNull();
  });
});

describe("ConfirmMorph", () => {
  const abrir = () => { const b = screen.getByRole("button", { name: "Excluir cliente" }); act(() => b.focus()); fireEvent.click(b); };
  it("pergunta, leva o foco, confirma, mostra o resultado e desfaz", async () => {
    vi.useFakeTimers();
    const estados: string[] = [], desfazer = vi.fn();
    render(<ConfirmMorph label="Excluir cliente" onConfirm={() => new Promise(r => setTimeout(r, 500))} onUndo={desfazer} onStateChange={s => estados.push(s)} />);
    abrir();
    expect(screen.getByRole("button", { name: "Excluir" })).toHaveFocus();
    fireEvent.click(screen.getByRole("button", { name: "Excluir" }));
    expect(screen.getByRole("status")).toHaveTextContent("Excluindo");
    await passar(500);
    expect(screen.getByRole("status")).toHaveTextContent("Excluído. Desfazer está disponível.");
    fireEvent.click(screen.getByRole("button", { name: "Desfazer" }));
    await passar(0);
    expect(desfazer).toHaveBeenCalledOnce();
    expect(estados).toEqual(["confirming", "pending", "done", "idle"]);
  });
  it("desiste sozinho, com Esc e com o clique fora; na falha, oferece de novo", async () => {
    vi.useFakeTimers();
    const desistiu = vi.fn();
    render(<ConfirmMorph label="Excluir cliente" onCancel={desistiu} onConfirm={() => Promise.reject(new Error("x"))} />);
    abrir();
    await passar(6000);
    abrir();
    fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    abrir();
    fireEvent.pointerDown(document.body);
    expect(desistiu).toHaveBeenCalledTimes(3);
    abrir();
    fireEvent.click(screen.getByRole("button", { name: "Excluir" }));
    await passar(0);
    expect(screen.getByRole("status")).toHaveTextContent("Não foi possível concluir");
    expect(screen.getByRole("button", { name: "Tentar de novo" })).toHaveFocus();
  });
  it("com contagem, o botão só aceita depois dela", async () => {
    vi.useFakeTimers();
    const confirmar = vi.fn();
    render(<ConfirmMorph label="Excluir cliente" confirmMode="countdown" countdown={2} onConfirm={confirmar} />);
    abrir();
    const botao = () => screen.getByRole("button", { name: /^Excluir/ });
    fireEvent.click(botao());
    expect(confirmar).not.toHaveBeenCalled();
    for (let i = 0; i < 2; i++) await passar(1000);
    fireEvent.click(botao());
    expect(confirmar).toHaveBeenCalledOnce();
  });
});

describe("SwipeActions", () => {
  const excluir = vi.fn(), abrir = vi.fn();
  const montar = () => render(<SwipeActions label="Conversas"><SwipeActionsRow label="Ana" trailing={[{ label: "Excluir", icon: null, tone: "danger", onSelect: excluir }]}><button onClick={abrir}>Ana</button></SwipeActionsRow></SwipeActions>);
  const arrastar = (de: number, ate: number) => {
    const alvo = screen.getByRole("button", { name: "Ana" }), p = { isPrimary: true, button: 0, clientY: 5, pointerId: 1 };
    fireEvent.pointerDown(alvo, { ...p, clientX: de }); fireEvent.pointerMove(alvo, { ...p, clientX: (de + ate) / 2 }); fireEvent.pointerMove(alvo, { ...p, clientX: ate }); fireEvent.pointerUp(alvo, { ...p, clientX: ate }); fireEvent.click(alvo);
  };
  it("arrastar revela, o clique seguinte só fecha, e arrastar até o fim aciona", () => {
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(300);
    excluir.mockClear();
    montar();
    const linha = screen.getByRole("listitem");
    arrastar(200, 140);
    expect(linha.style.getPropertyValue("--_x")).toBe("-76px");
    fireEvent.click(screen.getByRole("button", { name: "Ana" }));
    expect(linha.style.getPropertyValue("--_x")).toBe("0px");
    expect(abrir).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Ana" }));
    expect(abrir).toHaveBeenCalledOnce();
    arrastar(280, 60);
    expect(excluir).toHaveBeenCalledOnce();
    expect(linha).toHaveAttribute("data-saiu");
  });
  it("pelo teclado, as mesmas ações estão no menu da linha", async () => {
    excluir.mockClear();
    montar();
    screen.getByRole("button", { name: "Ações de Ana" }).focus();
    await userEvent.keyboard("{Enter}{Enter}");
    expect(excluir).toHaveBeenCalledOnce();
  });
});
