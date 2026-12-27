import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AnnouncementBar, clearAnnouncementDismissal, CookieConsent, OnboardingChecklist, readCookieConsent, Stepper, ToastStack, ToastStackProvider, UsageMeter, useToastStack, type CookieConsentHandle, type ToastStackApi } from "../src";

const passar = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
const clicar = (nome: string | RegExp) => act(async () => { fireEvent.click(screen.getByRole("button", { name: nome })); });
beforeEach(() => { vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date", "performance"] }); });
afterEach(() => { vi.useRealTimers(); localStorage.clear(); });

describe("Stepper", () => {
  const etapas = [{ id: "a", label: "Dados" }, { id: "b", label: "Canais" }, { id: "c", label: "Equipe" }];
  it("só volta às etapas feitas, e diz onde a pessoa está", () => {
    const ir = vi.fn(), { rerender } = render(<Stepper steps={etapas} current={1} onStepSelect={ir} />);
    for (const b of screen.getAllByRole("button")) fireEvent.click(b);
    expect(ir.mock.calls).toEqual([[0]]);
    expect(screen.getByRole("button", { name: /Canais/ })).toHaveAttribute("aria-current", "step");
    expect(screen.getByText("Etapa 2 de 3: Canais")).toBeInTheDocument();
    rerender(<Stepper steps={etapas} current={3} />);
    expect(screen.getAllByText("Todas as etapas concluídas")).toHaveLength(2);
  });
});

describe("AnnouncementBar", () => {
  const avisos = [{ id: "1", message: "Um" }, { id: "2", message: "Dois" }];
  it("gira sozinha, e para com o mouse em cima ou no pausar", async () => {
    const mudou = vi.fn();
    render(<AnnouncementBar messages={avisos} interval={1000} controls onIndexChange={mudou} />);
    await passar(1000);
    expect(mudou).toHaveBeenLastCalledWith(1);
    const faixa = screen.getByRole("region");
    fireEvent.pointerEnter(faixa, { pointerType: "mouse" });
    await passar(5000);
    expect(mudou).toHaveBeenCalledTimes(1);
    fireEvent.pointerLeave(faixa);
    await clicar("Pausar avisos");
    await passar(5000);
    expect(mudou).toHaveBeenCalledTimes(1);
    await clicar("Próximo aviso");
    expect(mudou).toHaveBeenLastCalledWith(0);
  });
  it("dispensada, não volta até limpar", async () => {
    const primeira = render(<AnnouncementBar id="x" messages={avisos} />);
    await clicar("Dispensar");
    expect(screen.queryByText("Um")).toBeNull();
    primeira.unmount();
    const segunda = render(<AnnouncementBar id="x" messages={avisos} />);
    expect(screen.queryByText("Um")).toBeNull();
    segunda.unmount();
    clearAnnouncementDismissal("x");
    render(<AnnouncementBar id="x" messages={avisos} />);
    expect(screen.getByText("Um")).toBeInTheDocument();
  });
  it("a contagem avisa quando acaba", async () => {
    const fim = vi.fn();
    render(<AnnouncementBar messages={[{ id: "1", message: "Promoção", countdown: { to: Date.now() + 1500, label: "Termina em" } }]} onCountdownEnd={fim} />);
    expect(screen.getByRole("timer", { name: "Termina em" })).toHaveTextContent("2 segundos");
    await passar(2000);
    expect(fim).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("Termina em")).toBeNull();
  });
});

describe("UsageMeter", () => {
  const partes = [{ id: "a", label: "Arquivos", value: 12 }, { id: "b", label: "Conversas", value: 6 }];
  it("limite zero não vira NaN nem Infinity", () => {
    const { container, rerender } = render(<UsageMeter label="Espaço" limit={0} segments={[]} />);
    expect(container.innerHTML).not.toMatch(/NaN|Infinity/);
    rerender(<UsageMeter label="Espaço" limit={0} segments={partes} />);
    act(() => screen.getByRole("button", { name: /^Conversas/ }).focus());
    expect(container.innerHTML).not.toMatch(/NaN|Infinity/);
    expect(container).toHaveTextContent("18,0 a mais");
  });
  it("com menos categorias, a legenda continua no Tab", () => {
    const { rerender } = render(<UsageMeter label="Espaço" limit={50} segments={partes} />);
    act(() => screen.getByRole("button", { name: /^Conversas/ }).focus());
    rerender(<UsageMeter label="Espaço" limit={50} segments={partes.slice(0, 1)} />);
    expect(screen.getAllByRole("button").map(b => b.tabIndex)).toEqual([0, -1]);
  });
});

describe("CookieConsent", () => {
  it("salva as escolhas, guarda com a versão e leva o foco", async () => {
    const mudou = vi.fn();
    render(<CookieConsent storageKey="ck" onChange={mudou} />);
    expect(document.body).toHaveFocus();
    await clicar("Personalizar");
    expect(screen.getByRole("heading")).toHaveFocus();
    fireEvent.click(screen.getByRole("switch", { name: "Análise" }));
    fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    expect(screen.getByRole("button", { name: "Personalizar" })).toHaveFocus();
    await clicar("Personalizar");
    // O que não foi salvo se perdeu.
    expect(screen.getByRole("switch", { name: "Análise" })).not.toBeChecked();
    fireEvent.click(screen.getByRole("switch", { name: "Análise" }));
    await clicar("Salvar escolhas");
    const escolha = { necessary: true, preferences: false, analytics: true, marketing: false };
    expect(mudou).toHaveBeenCalledWith(escolha, { action: "save", updatedAt: expect.any(Date) });
    expect(readCookieConsent("ck", "1")?.value).toEqual(escolha);
    expect(readCookieConsent("ck", "2")).toBeNull();
    expect(screen.getByRole("button", { name: "Preferências de cookies" })).toHaveFocus();
  });
  it("guardado, não pergunta de novo; reset pergunta", () => {
    localStorage.setItem("ck", JSON.stringify({ value: { necessary: true }, version: "1", updatedAt: "2026-01-01" }));
    const ref = { current: null as CookieConsentHandle | null };
    render(<CookieConsent ref={ref} storageKey="ck" />);
    expect(screen.queryByRole("dialog")).toBeNull();
    act(() => ref.current!.reset());
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(localStorage.getItem("ck")).toBeNull();
    localStorage.setItem("ck", "{quebrado");
    expect(readCookieConsent("ck")).toBeNull();
  });
});

describe("OnboardingChecklist", () => {
  it("a ação pronta marca a etapa, abre a próxima e guarda o foco", async () => {
    const mudou = vi.fn(), acao = vi.fn(() => Promise.resolve());
    render(<OnboardingChecklist title="Passos" defaultCompleted={["a"]} onCompletedChange={mudou} steps={[{ id: "a", title: "Conta" }, { id: "b", title: "Canal", actionLabel: "Conectar", onAction: acao }, { id: "c", title: "Equipe", actionLabel: "Convidar" }]} />);
    const conectar = screen.getByRole("button", { name: "Conectar" });
    act(() => conectar.focus());
    fireEvent.click(conectar);
    await passar(1000);
    expect(mudou.mock.calls).toEqual([[["a", "b"]]]);
    expect(screen.getByRole("button", { name: "Equipe" })).toHaveFocus();
    expect(screen.getByRole("button", { name: "Convidar" })).toBeInTheDocument();
    await clicar("2 concluídas");
    fireEvent.click(screen.getByRole("checkbox", { name: "Conta" }));
    expect(mudou).toHaveBeenLastCalledWith(["b"]);
    fireEvent.click(screen.getByRole("checkbox", { name: "Conta" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Equipe" }));
    expect(screen.getByRole("region", { name: "Tudo pronto" })).toBeInTheDocument();
  });
});

describe("ToastStack", () => {
  let api: ToastStackApi & { count: number };
  const Pegar = () => { api = useToastStack(); return <button>fora</button>; };
  const montar = (props = {}) => render(<ToastStackProvider duration={1000} {...props}><Pegar /><ToastStack /></ToastStackProvider>);
  it("fecha sozinho, menos o que está em andamento, e para com o mouse em cima", async () => {
    montar();
    act(() => { api.toast({ title: "Enviando", type: "loading" }); api.toast({ title: "Pronto" }); });
    const lista = screen.getByRole("list");
    fireEvent.pointerEnter(lista, { pointerType: "mouse" });
    await passar(5000);
    expect(api.count).toBe(2);
    fireEvent.pointerLeave(lista);
    await passar(1000);
    expect(screen.getAllByRole("listitem").map(l => l.textContent)).toEqual(["Em andamento: Enviando"]);
  });
  it("atualiza no lugar, recomeça o tempo e roda a ação uma vez", async () => {
    montar();
    const desfazer = vi.fn();
    let id = "";
    act(() => { id = api.toast({ title: "Um", type: "loading" }); });
    act(() => api.update(id, { title: "Dois", type: "success", action: { label: "Desfazer", onClick: desfazer } }));
    await passar(900);
    act(() => { api.toast({ id, title: "Três", action: { label: "Desfazer", onClick: desfazer } }); });
    await passar(900);
    expect(api.count).toBe(1);
    await clicar("Desfazer");
    expect(desfazer.mock.calls).toEqual([[id]]);
    expect(api.count).toBe(0);
  });
  it("passou do limite, sai o mais antigo; Alt+T traz o foco e Esc devolve", async () => {
    montar({ limit: 2, duration: Infinity });
    act(() => { for (const title of ["1", "2", "3"]) api.toast({ title }); });
    expect(screen.getAllByRole("listitem").map(l => l.textContent)).toEqual(["Informação: 3", "Informação: 2"]);
    act(() => screen.getByText("fora").focus());
    fireEvent.keyDown(document.body, { altKey: true, code: "KeyT", key: "†" });
    const pilha = screen.getByRole("region", { name: "Notificações (Alt+T)" });
    expect(pilha).toHaveFocus();
    act(() => within(pilha).getAllByRole("button")[0]!.focus());
    fireEvent.click(document.activeElement!);
    expect(pilha).toHaveFocus();
    fireEvent.keyDown(pilha, { key: "Escape" });
    expect(screen.getByText("fora")).toHaveFocus();
  });
});
