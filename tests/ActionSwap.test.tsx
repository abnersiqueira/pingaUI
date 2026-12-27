import { act, fireEvent, render, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionSwap, type ActionSwapProps } from "../src";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());
const click = async () => act(async () => { fireEvent.click(screen.getByRole("button")); });
const passar = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
const nome = (texto: string) => expect(screen.getByRole("button")).toHaveAccessibleName(texto);
const robo: ActionSwapProps["states"] = [{ id: "ativo", label: "Pausar robô" }, { id: "pausado", label: "Retomar robô", variant: "soft", pendingLabel: "Pausando…" }];
const convite: ActionSwapProps["states"] = [{ id: "enviar", label: "Enviar convite" }, { id: "enviado", label: "Convite enviado", holdMs: 2000 }];

describe("ActionSwap", () => {
  it("cada clique vai ao próximo estado, dá a volta e anuncia; o duplo clique não desfaz", async () => {
    const onValueChange = vi.fn();
    render(<ActionSwap states={robo} onValueChange={onValueChange} />);
    nome("Pausar robô");
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    await click(); await click();
    nome("Retomar robô");
    expect(screen.getByRole("status")).toHaveTextContent("Retomar robô");
    await passar(600); await click();
    nome("Pausar robô");
    expect(onValueChange.mock.calls).toEqual([["pausado"], ["ativo"]]);
  });

  it("espera a ação e mantém o texto de espera pelo tempo mínimo", async () => {
    let terminar!: () => void;
    render(<ActionSwap states={robo} onAction={() => new Promise<void>(r => { terminar = r; })} />);
    await click(); nome("Pausar robô");
    await passar(150); nome("Pausando…");
    await act(async () => terminar()); nome("Pausando…");
    await passar(400); nome("Retomar robô");
  });

  it("os textos de espera de todos os estados já ocupam lugar antes do clique", () => {
    render(<ActionSwap reserveWidth pendingLabel="Trocando…" states={robo} />);
    expect([...document.querySelectorAll("[data-label^=pending]")].map(n => n.textContent)).toEqual(["Trocando…", "Pausando…"]);
  });

  it("na falha fica no estado atual, anuncia o motivo e tenta a mesma troca de novo", async () => {
    const onError = vi.fn(), onAction = vi.fn().mockRejectedValueOnce(new Error("Sem conexão")).mockResolvedValue(undefined);
    render(<ActionSwap states={robo} aria-label="do suporte" onAction={onAction} onError={onError} />);
    await click();
    nome("Tentar de novo do suporte");
    expect(screen.getByRole("button")).toHaveAttribute("data-value", "ativo");
    expect(screen.getByRole("status")).toHaveTextContent("Sem conexão");
    expect(onError).toHaveBeenCalledOnce();
    await click();
    nome("Retomar robô do suporte");
    expect(onAction.mock.calls.map(c => c[0].id)).toEqual(["pausado", "pausado"]);
  });

  it("holdMs volta sozinho, sem chamar a ação, e ignora o clique até lá", async () => {
    const onAction = vi.fn();
    render(<StrictMode><ActionSwap states={convite} onAction={onAction} /></StrictMode>);
    await click(); nome("Convite enviado");
    expect(screen.getByRole("button")).toHaveAttribute("aria-disabled", "true");
    await passar(1900); await click(); nome("Convite enviado");
    await passar(100); nome("Enviar convite");
    expect(screen.getByRole("button")).not.toHaveAttribute("aria-disabled");
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    expect(onAction).toHaveBeenCalledOnce();
    await click(); nome("Convite enviado");
  });

  it("controlado: só muda com value, e a mudança por fora apaga a falha", async () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<ActionSwap states={robo} value="ativo" onValueChange={onValueChange} />);
    await click();
    nome("Pausar robô");
    expect(onValueChange).toHaveBeenCalledWith("pausado");
    await passar(600);
    rerender(<ActionSwap states={robo} value="ativo" onAction={() => { throw new Error("x"); }} />);
    await click(); nome("Tentar de novo");
    rerender(<ActionSwap states={robo} value="pausado" />);
    nome("Retomar robô");
  });

  it("anuncia a troca pedida no botão, e não a que vem de fora", async () => {
    const { rerender } = render(<ActionSwap states={robo} value="ativo" />);
    await click();
    rerender(<ActionSwap states={robo} value="pausado" />);
    expect(screen.getByRole("status")).toHaveTextContent("Retomar robô");
    rerender(<ActionSwap states={robo} value="ativo" />);
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("um estado chamado error não se confunde com a falha", async () => {
    render(<ActionSwap states={[{ id: "error", label: "A" }, { id: "pending", label: "B" }]} />);
    expect(document.querySelectorAll("[data-current]")).toHaveLength(1);
    await click(); nome("B");
    expect(document.querySelectorAll("[data-current]")).toHaveLength(1);
  });
});
