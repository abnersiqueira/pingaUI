import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Dialog, Slider } from "../src";

const tecla = (key: string) => fireEvent.keyDown(screen.getByRole("slider"), { key });
const valor = () => screen.getByRole("slider").getAttribute("aria-valuenow");
const volta = () => screen.queryByRole("button", { name: /^Voltar a/ });

describe("Slider: voltar ao valor de antes", () => {
  it("mudou: oferece o valor de antes, devolve o exato, e o foco fica no controle", () => {
    const mudou = vi.fn(), firmou = vi.fn();
    render(<Slider label="Volume" defaultValue={60} format={v => `${v}%`} onValueChange={mudou} onValueCommit={firmou} />);
    screen.getByRole("slider").focus();
    expect(volta()).toBeNull();
    tecla("ArrowRight"); tecla("ArrowRight");
    expect(valor()).toBe("62");
    expect(volta()).toHaveTextContent("Voltar a 60%");
    fireEvent.click(volta()!);
    expect(valor()).toBe("60");
    expect(volta()).toBeNull();
    expect(screen.getByRole("slider")).toHaveFocus();
    expect(mudou).toHaveBeenLastCalledWith(60);
    expect(firmou).toHaveBeenLastCalledWith(60);
  });

  it("voltar pelas setas, ou sair do controle, tira a oferta", () => {
    render(<><Slider label="Volume" defaultValue={60} restoreLabel={v => `Era ${v}`} /><button>fora</button></>);
    screen.getByRole("slider").focus();
    tecla("ArrowRight");
    expect(screen.getByRole("button", { name: "Era 60" })).toBeVisible();
    tecla("ArrowLeft");
    expect(screen.queryByRole("button", { name: "Era 60" })).toBeNull();
    tecla("ArrowRight");
    fireEvent.blur(screen.getByRole("slider"), { relatedTarget: screen.getByText("fora") });
    expect(screen.queryByRole("button", { name: "Era 60" })).toBeNull();
    expect(valor()).toBe("61");
  });

  it("faixa: devolve os dois valores", () => {
    const mudou = vi.fn();
    render(<Slider label="Faixa" defaultValue={[20, 70]} onValueChange={mudou} />);
    const [a, b] = screen.getAllByRole("slider");
    a!.focus(); fireEvent.keyDown(a!, { key: "ArrowRight" });
    fireEvent.blur(a!, { relatedTarget: b }); b!.focus(); fireEvent.keyDown(b!, { key: "ArrowRight" });
    fireEvent.click(screen.getByRole("button", { name: "Voltar a 20 – 70" }));
    expect(mudou).toHaveBeenLastCalledWith([20, 70]);
  });

  it("Esc no meio do arraste desiste dele, sem fechar a janela em volta", () => {
    const abriu = vi.fn(), firmou = vi.fn();
    render(<Dialog open onOpenChange={abriu} title="Ajustes"><Slider label="Volume" defaultValue={60} onValueCommit={firmou} /></Dialog>);
    const botao = screen.getByRole("slider"), pista = botao.closest<HTMLElement>("[data-slider]")!;
    pista.setPointerCapture = () => {};
    const ponto = (tipo: string, clientX: number) => fireEvent(pista, Object.assign(new MouseEvent(tipo, { bubbles: true, clientX, button: 0 }), { pointerId: 1, isPrimary: true }));
    ponto("pointerdown", 0); ponto("pointermove", 0);
    expect(valor()).toBe("0");
    fireEvent.keyDown(botao, { key: "Escape" });
    expect(valor()).toBe("60");
    ponto("pointerup", 0);
    expect(valor()).toBe("60");
    expect(firmou).not.toHaveBeenCalled();
    expect(abriu).not.toHaveBeenCalled();
    // Sem arraste, o Esc é da janela.
    fireEvent.keyDown(botao, { key: "Escape" });
    expect(abriu).toHaveBeenCalledWith(false);
  });

  it("a rolagem da página que começa no trilho cancela o gesto: volta ao valor de antes, sem confirmar", () => {
    const mudou = vi.fn(), firmou = vi.fn();
    render(<Slider label="Volume" defaultValue={50} onValueChange={mudou} onValueCommit={firmou} />);
    const trilho = screen.getByRole("slider").closest<HTMLElement>("[data-slider]")!;
    Object.assign(HTMLElement.prototype, { setPointerCapture() {} });
    const ponto = { pointerId: 1, button: 0, isPrimary: true, clientX: 0.8, pointerType: "touch" };
    fireEvent.pointerDown(trilho, ponto);
    expect(valor()).toBe("80");
    fireEvent.pointerCancel(trilho, ponto);
    expect(valor()).toBe("50");
    expect(mudou).toHaveBeenLastCalledWith(50);
    expect(firmou).not.toHaveBeenCalled();
    // O próximo arraste de verdade continua valendo.
    fireEvent.pointerDown(trilho, ponto);
    fireEvent.pointerUp(trilho, ponto);
    expect(firmou).toHaveBeenLastCalledWith(80);
  });
});
