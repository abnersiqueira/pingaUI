import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Toaster, toast } from "../src";

beforeEach(() => vi.useFakeTimers());
afterEach(() => { act(() => { toast.dismiss(); vi.runAllTimers(); }); vi.useRealTimers(); });
const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
const titles = () => [...document.querySelectorAll("li [data-title]")].map(n => n.textContent);

describe("toast", () => {
  it("chamado fora do React, mostra o aviso", () => {
    render(<Toaster />);
    act(() => { toast({ title: "Salvo", description: "Tudo certo" }); });
    expect(titles()).toEqual(["Salvo"]);
  });

  it("chamado antes do Toaster montar, aparece na montagem", () => {
    toast({ title: "Antes" });
    render(<Toaster />);
    expect(titles()).toEqual(["Antes"]);
  });

  it("danger não some sozinho; os outros somem", async () => {
    render(<Toaster />);
    act(() => { toast({ title: "Falhou", tone: "danger" }); toast({ title: "Ok", tone: "success" }); });
    await wait(10_000);
    expect(titles()).toEqual(["Falhou"]);
  });

  it("sem fila: o quarto aviso comum aparece na hora, e o mais antigo sai", async () => {
    render(<Toaster />);
    act(() => { for (const title of ["1", "2", "3", "4"]) toast({ title }); });
    await wait(300);
    expect(titles()).toEqual(["2", "3", "4"]);
  });

  it("quem dá lugar é o mais antigo sem ação; se todos têm ação, o mais antigo", async () => {
    const action = { label: "Desfazer", onAction: () => {} };
    render(<Toaster />);
    act(() => { toast({ title: "1", action }); toast({ title: "2" }); toast({ title: "3", action }); toast({ title: "4", action }); });
    await wait(300);
    expect(titles()).toEqual(["1", "3", "4"]);
    act(() => { toast({ title: "5", action }); });
    await wait(300);
    expect(titles()).toEqual(["3", "4", "5"]);
  });

  it("erro, espera e aviso fixo não contam nem dão lugar", async () => {
    render(<Toaster />);
    act(() => {
      for (const title of ["e1", "e2", "e3", "e4"]) toast({ title, tone: "danger" });
      toast({ title: "Enviando", tone: "loading" });
      toast({ title: "Fixo", durationMs: 0 });
      for (const title of ["1", "2", "3", "4"]) toast({ title });
    });
    await wait(300);
    expect(titles()).toEqual(["e1", "e2", "e3", "e4", "Enviando", "Fixo", "2", "3", "4"]);
    await wait(60_000);
    expect(titles()).toEqual(["e1", "e2", "e3", "e4", "Enviando", "Fixo"]);
  });

  it.each(["info", "success", "warning", "danger", "loading"] as const)("o tom %s tem ícone", tone => {
    render(<Toaster />);
    act(() => { toast({ title: tone, tone }); });
    expect(document.querySelector(`li[data-tone="${tone}"] [data-icon]`)).not.toBeNull();
  });

  it("durationMs define o tempo na tela, e 0 mantém o aviso", async () => {
    render(<Toaster />);
    act(() => { toast({ title: "Curto", durationMs: 1000 }); toast({ title: "Fixo", durationMs: 0 }); });
    await wait(1300);
    expect(titles()).toEqual(["Fixo"]);
    await wait(60_000);
    expect(titles()).toEqual(["Fixo"]);
  });

  it("a ação do aviso roda e fecha o aviso", async () => {
    const onAction = vi.fn();
    render(<Toaster />);
    act(() => { toast({ title: "Arquivada", action: { label: "Desfazer", onAction } }); });
    fireEvent.click(screen.getByRole("button", { name: "Desfazer" }));
    await wait(300);
    expect(onAction).toHaveBeenCalledTimes(1);
    expect(titles()).toEqual([]);
  });

  it("monta e mostra avisos onde não há ResizeObserver, como nos testes de quem usa", () => {
    vi.stubGlobal("ResizeObserver", undefined);
    render(<Toaster />);
    act(() => { toast({ title: "Salvo" }); });
    expect(titles()).toEqual(["Salvo"]);
    vi.unstubAllGlobals();
  });

  it("duplo clique numa ação que fecha o próprio aviso não aciona o que está atrás", async () => {
    const atras = vi.fn();
    render(<><button onClick={atras}>Atrás</button><Toaster /></>);
    const id = toast({ title: "Arquivada", action: { label: "Desfazer", onAction: () => toast.dismiss(id) } });
    await wait(0);
    const ponto = { clientX: 50, clientY: 50, detail: 1 }, clicar = (el: Element) => act(() => { fireEvent.pointerDown(el, ponto); fireEvent.click(el, ponto); });
    clicar(screen.getByRole("button", { name: "Desfazer" }));
    clicar(screen.getByText("Atrás"));
    expect(atras).not.toHaveBeenCalled();
    await wait(600);
    clicar(screen.getByText("Atrás"));
    expect(atras).toHaveBeenCalledTimes(1);
  });

  it("mexer o mouse e clicar num aviso não fabrica eventos para o resto da página", () => {
    const visto = vi.fn();
    render(<div onPointerUp={visto} onClickCapture={visto}><Toaster /></div>);
    act(() => { toast({ title: "Salvo" }); });
    const aviso = document.querySelector("li")!;
    fireEvent.pointerMove(aviso, { pointerType: "mouse", buttons: 0 });
    fireEvent.pointerDown(aviso, { pointerType: "mouse", button: 0 });
    expect(visto).not.toHaveBeenCalled();
  });

  it("com a pessoa em outra janela do navegador, o tempo para", async () => {
    render(<Toaster />);
    const foco = vi.spyOn(document, "hasFocus").mockReturnValue(false);
    act(() => { toast({ title: "Salvo" }); });
    await wait(20_000);
    expect(titles()).toEqual(["Salvo"]);
    foco.mockRestore();
    await wait(5400);
    expect(titles()).toEqual([]);
  });

  it("a ação que cria outro aviso não tira um vizinho: o acionado já vai sair", async () => {
    render(<Toaster />);
    act(() => { for (const title of ["A", "B", "C"]) toast({ title, action: { label: `Desfazer ${title}`, onAction: () => toast({ title: `${title} de volta` }) } }); });
    act(() => { fireEvent.click(screen.getByRole("button", { name: "Desfazer C" })); });
    await wait(300);
    expect(titles()).toEqual(["A", "B", "C de volta"]);
  });

  it("o tempo só começa com o Toaster na tela", async () => {
    toast({ title: "Cedo" });
    await wait(10_000);
    render(<Toaster />);
    await wait(4900);
    expect(titles()).toEqual(["Cedo"]);
    await wait(500);
    expect(titles()).toEqual([]);
  });

  describe("update", () => {
    const falas = (tom: string) => [...document.querySelectorAll(`[aria-live="${tom}"] > p`)].map(p => p.textContent);

    it("troca o aviso no lugar, reinicia o tempo e anuncia cada troca, mesmo repetida", async () => {
      render(<Toaster />);
      let a = "", b = "";
      act(() => { a = toast({ title: "Enviando contrato", tone: "loading" }); b = toast({ title: "Enviando boleto", tone: "loading" }); });
      const antes = document.querySelector(`[data-toast-id="${a}"]`);
      await wait(20_000);
      act(() => { toast.update(a, { title: "Enviado", tone: "success" }); toast.update(b, { title: "Enviado", tone: "success" }); });
      expect(document.querySelector(`[data-toast-id="${a}"]`)).toBe(antes);
      expect(titles()).toEqual(["Enviado", "Enviado"]);
      expect(falas("polite")).toEqual(["Enviado", "Enviado"]);
      await wait(4900);
      act(() => toast.update(a, { title: "Não enviado", description: "Tente de novo", tone: "danger" }));
      expect(falas("assertive")).toEqual(["Não enviado Tente de novo"]);
      await wait(1000);
      expect(titles()).toEqual(["Não enviado"]);
      expect(falas("assertive")).toEqual([]);
    });

    it("de um aviso que a pessoa já fechou, mostra o resultado mesmo assim", async () => {
      render(<Toaster />);
      let id = "";
      act(() => { id = toast({ title: "Enviando", tone: "loading" }); });
      act(() => toast.dismiss(id));
      await wait(300);
      expect(titles()).toEqual([]);
      act(() => toast.update(id, { title: "Enviado", tone: "success" }));
      expect(titles()).toEqual(["Enviado"]);
      // Aviso novo na tela: quem anuncia é o Radix, e a nossa região leria em dobro.
      expect(falas("polite")).toEqual([]);
    });

    it("durante a saída, volta, e a retirada marcada antes não o leva", async () => {
      render(<Toaster />);
      let id = "";
      act(() => { id = toast({ title: "Enviando", tone: "loading" }); });
      act(() => toast.dismiss(id));
      await wait(100);
      act(() => toast.update(id, { title: "Enviado", durationMs: 0 }));
      await wait(1000);
      expect(titles()).toEqual(["Enviado"]);
    });

    it("a idade conta da última vez que o aviso mudou: um resultado novo não sai antes dos velhos", async () => {
      render(<Toaster />);
      const ids: string[] = [];
      act(() => { for (const n of [1, 2]) ids.push(toast({ title: `Enviando ${n}`, tone: "loading" })); for (const title of ["v1", "v2", "v3"]) toast({ title }); });
      act(() => { ids.forEach((id, i) => toast.update(id, { title: `Resultado ${i + 1}` })); });
      await wait(300);
      expect(titles()).toEqual(["Resultado 1", "Resultado 2", "v3"]);
    });

    it("espera fechada pela pessoa não volta com o progresso, só com o resultado", async () => {
      render(<Toaster />);
      let id = "";
      act(() => { id = toast({ title: "Enviando", tone: "loading" }); });
      fireEvent.click(screen.getByRole("button", { name: "Fechar" }));
      act(() => toast.update(id, { title: "Enviando", description: "45%", tone: "loading" }));
      await wait(300);
      expect(titles()).toEqual([]);
      act(() => toast.update(id, { title: "Enviado" }));
      expect(titles()).toEqual(["Enviado"]);
    });

    it("resultado imediato é falado depois do anúncio de nascimento, que o Radix atrasa", async () => {
      render(<Toaster />);
      let id = "";
      act(() => { id = toast({ title: "Enviando", tone: "loading" }); });
      act(() => toast.update(id, { title: "Não enviado", tone: "danger" }));
      expect(falas("assertive")).toEqual([]);
      await wait(100);
      expect(falas("assertive")).toEqual(["Não enviado"]);
    });

    it("o título que não mudou não entra de novo", () => {
      render(<Toaster />);
      let id = "";
      act(() => { id = toast({ title: "Enviando", description: "10%", tone: "loading" }); });
      const titulo = document.querySelector("[data-title]");
      act(() => toast.update(id, { title: "Enviando", description: "20%", tone: "loading" }));
      expect(document.querySelector("[data-title]")).toBe(titulo);
      expect(screen.getByText("20%")).toBeInTheDocument();
    });

    it("quando a espera vira o quarto comum, o mais antigo sai", async () => {
      render(<Toaster />);
      let id = "";
      act(() => { id = toast({ title: "Enviando", tone: "loading" }); for (const title of ["1", "2", "3"]) toast({ title }); });
      act(() => toast.update(id, { title: "Enviado" }));
      await wait(300);
      expect(titles()).toEqual(["Enviado", "2", "3"]);
    });

    it("chamada pela ação do próprio aviso, ele continua aberto", async () => {
      render(<Toaster />);
      const id = toast({ title: "Não enviado", tone: "danger", action: { label: "Tentar de novo", onAction: () => toast.update(id, { title: "Enviando", tone: "loading" }) } });
      await wait(0);
      const botao = screen.getByRole("button", { name: "Tentar de novo" });
      act(() => botao.focus());
      act(() => { fireEvent.click(botao); });
      await wait(1000);
      expect(titles()).toEqual(["Enviando"]);
      // O botão em foco sumiu: o foco fica no aviso.
      expect(document.querySelector(`[data-toast-id="${id}"]`)).toHaveFocus();
    });
  });
});
