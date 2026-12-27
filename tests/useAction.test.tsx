import { act, renderHook } from "@testing-library/react";
import { Activity, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useAction, type UseActionOptions } from "../src/ganchos/useAction";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
const after = (ms: number) => () => new Promise<void>(r => setTimeout(r, ms));
const setup = (o: UseActionOptions) => renderHook(() => useAction(o));

describe("useAction", () => {
  it("o relógio do sistema volta depois de um sucesso, e o clique seguinte ainda vale", async () => {
    const onAction = vi.fn(async () => {}), { result } = setup({ onAction, resetAfterMs: 0 });
    act(() => result.current.run());
    await wait(600);
    expect(result.current.status).toBe("success");
    vi.setSystemTime(Date.now() - 3_600_000);
    act(() => result.current.run());
    expect(onAction).toHaveBeenCalledTimes(2);
  });

  it("duas chamadas no mesmo tique rodam onAction uma vez", async () => {
    const onAction = vi.fn(after(10));
    const { result } = setup({ onAction });
    act(() => { result.current.run(); result.current.run(); });
    expect(onAction).toHaveBeenCalledTimes(1);
    await wait(10);
  });

  it.each([
    ["throw síncrono", () => { throw new Error("x"); }],
    ["promessa rejeitada", () => Promise.reject(new Error("x"))],
  ])("%s vira estado de erro e chama onError", async (_n, onAction) => {
    const onError = vi.fn();
    const { result } = setup({ onAction, onError });
    await act(async () => result.current.run());
    expect(result.current.status).toBe("error");
    expect((result.current.error as Error).message).toBe("x");
    expect(onError).toHaveBeenCalledTimes(1);
  });

  it("resposta em 100 ms nunca liga o indicador", async () => {
    const { result } = setup({ onAction: after(100) });
    act(() => result.current.run());
    await wait(99);
    expect(result.current.busy).toBe(false);
    await wait(1);
    expect(result.current).toMatchObject({ status: "success", busy: false });
  });

  it("resposta em 200 ms mantém o indicador até 550 ms", async () => {
    const { result } = setup({ onAction: after(200) });
    act(() => result.current.run());
    await wait(150);
    expect(result.current.busy).toBe(true);
    await wait(399);
    expect(result.current).toMatchObject({ status: "pending", busy: true });
    await wait(1);
    expect(result.current).toMatchObject({ status: "success", busy: false });
  });

  it("sucesso volta a parado em 2400 ms", async () => {
    const { result } = setup({ onAction: () => {} });
    await act(async () => result.current.run());
    await wait(2399);
    expect(result.current.status).toBe("success");
    await wait(1);
    expect(result.current.status).toBe("idle");
  });

  it("cancel() aborta o signal e volta a parado, ignorando a resposta atrasada", async () => {
    let signal!: AbortSignal;
    const onError = vi.fn();
    const { result } = setup({ onError, onAction: c => { signal = c.signal; return after(300)(); } });
    act(() => result.current.run());
    await wait(200);
    act(() => result.current.cancel());
    expect(signal.aborted).toBe(true);
    expect(result.current).toMatchObject({ status: "idle", busy: false });
    await wait(1000);
    expect(result.current.status).toBe("idle");
    expect(onError).not.toHaveBeenCalled();
  });

  it("signal externo cancela, e já abortado nem chama onAction", async () => {
    const controller = new AbortController();
    const onAction = vi.fn(after(300));
    const { result } = setup({ onAction, signal: controller.signal });
    act(() => result.current.run());
    act(() => controller.abort());
    expect(result.current.status).toBe("idle");
    act(() => result.current.run());
    expect(onAction).toHaveBeenCalledTimes(1);
    await wait(300);
  });

  it("desmontar não aborta o envio e não deixa temporizadores", async () => {
    let signal!: AbortSignal;
    const done = vi.fn();
    const { result, unmount } = setup({ onAction: async c => { signal = c.signal; await after(300)(); done(); } });
    act(() => result.current.run());
    unmount();
    expect(signal.aborted).toBe(false);
    await wait(300);
    expect(done).toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("signal externo ainda cancela o envio depois que o botão sai da tela", async () => {
    let signal!: AbortSignal;
    const external = new AbortController();
    const { result, unmount } = setup({ signal: external.signal, onAction: c => { signal = c.signal; return after(300)(); } });
    act(() => result.current.run());
    unmount();
    external.abort();
    expect(signal.aborted).toBe(true);
    await wait(300);
  });

  it("trocar o signal durante o envio não perde o cancelamento do primeiro nem do novo", async () => {
    for (const which of ["primeiro", "novo", "já abortado"]) {
      let signal!: AbortSignal;
      const first = new AbortController(), second = new AbortController();
      const onAction = (c: { signal: AbortSignal }) => { signal = c.signal; return after(300)(); };
      const { result, rerender, unmount } = renderHook((o: UseActionOptions) => useAction(o), { initialProps: { onAction, signal: first.signal } });
      act(() => result.current.run());
      if (which === "já abortado") second.abort();
      rerender({ onAction, signal: second.signal });
      act(() => { if (which === "primeiro") first.abort(); if (which === "novo") second.abort(); });
      expect(signal.aborted, which).toBe(true);
      expect(result.current.status, which).toBe("idle");
      await wait(300);
      unmount();
    }
  });

  it("cancelar o segundo envio funciona depois de um primeiro que cumpriu o tempo mínimo", async () => {
    const signals: AbortSignal[] = [];
    const { result } = setup({ resetAfterMs: 100, onAction: c => { signals.push(c.signal); return after(200)(); } });
    act(() => result.current.run());
    await wait(700);
    act(() => result.current.run());
    await wait(50);
    act(() => result.current.cancel());
    expect(signals[1]!.aborted).toBe(true);
    expect(result.current.status).toBe("idle");
    await wait(300);
  });

  it("cancelar depois da resposta mostra o resultado, não parado", async () => {
    const { result } = setup({ onAction: after(200) });
    act(() => result.current.run());
    await wait(250);
    expect(result.current.status).toBe("pending");
    act(() => result.current.cancel());
    expect(result.current).toMatchObject({ status: "success", busy: false });
  });
});

describe("useAction em tela ocultada e reexibida (Activity)", () => {
  const start = (onAction: UseActionOptions["onAction"]) => {
    let mode: "visible" | "hidden" = "visible";
    const wrapper = ({ children }: { children: ReactNode }) => <Activity mode={mode}>{children}</Activity>;
    const view = renderHook(() => useAction({ onAction }), { wrapper });
    const show = (next: typeof mode) => { mode = next; view.rerender(); };
    return { result: view.result, show };
  };

  it("oculta no sucesso: volta a parado e aceita novo clique", async () => {
    const onAction = vi.fn();
    const { result, show } = start(onAction);
    await act(async () => result.current.run());
    show("hidden"); await wait(5000); show("visible");
    await wait(2400);
    expect(result.current.status).toBe("idle");
    await act(async () => result.current.run());
    expect(onAction).toHaveBeenCalledTimes(2);
  });

  it.each([["durante o envio", 50, 300], ["no tempo mínimo do indicador", 250, 200]])("oculta %s: não fica presa em enviando", async (_n, hideAt, takes) => {
    const { result, show } = start(after(takes));
    act(() => result.current.run());
    await wait(hideAt); show("hidden"); await wait(1000); show("visible");
    await wait(2400);
    expect(result.current).toMatchObject({ status: "idle", busy: false });
  });

  it("reexibida ainda enviando: o indicador aparece", async () => {
    const { result, show } = start(after(1000));
    act(() => result.current.run());
    await wait(50); show("hidden"); await wait(50); show("visible"); await wait(150);
    expect(result.current).toMatchObject({ status: "pending", busy: true });
    await wait(2000);
  });
});
