import { act, fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionButton, type ActionButtonHandle } from "../src";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());
const click = async () => act(async () => { fireEvent.click(screen.getByRole("button")); });
const visible = () => [...screen.getByRole("button").querySelectorAll("[data-label]")].filter(n => !n.getAttribute("aria-hidden")).map(n => n.textContent);

describe("ActionButton", () => {
  it("mantém os quatro textos empilhados e mostra só o atual", async () => {
    render(<ActionButton onAction={() => {}}>Salvar</ActionButton>);
    const button = screen.getByRole("button");
    expect(button.querySelectorAll("[data-label]")).toHaveLength(4);
    expect(button).toHaveAttribute("data-state", "idle");
    expect(visible()).toEqual(["Salvar"]);
    await click();
    expect(button).toHaveAttribute("data-state", "success");
    expect(visible()).toEqual(["Pronto"]);
    expect(button).toHaveAccessibleName("Pronto");
  });

  it("reserveWidth guarda o lugar de todos os textos", () => {
    const { rerender } = render(<ActionButton onAction={() => {}}>Salvar</ActionButton>);
    const faces = () => document.querySelector("[data-label]")!.parentElement!;
    expect(faces()).not.toHaveAttribute("data-reserve");
    rerender(<ActionButton reserveWidth onAction={() => {}}>Salvar</ActionButton>);
    expect(faces()).toHaveAttribute("data-reserve");
  });

  it("iconOnly mostra só ícones, e o nome diz o estado", async () => {
    render(<ActionButton iconOnly aria-label="Excluir Ana" onAction={() => { throw new Error("Sem conexão"); }}><svg /></ActionButton>);
    const button = screen.getByRole("button", { name: "Excluir Ana" });
    await click();
    expect(button).toHaveAccessibleName("Tentar de novo Excluir Ana");
    expect(button.textContent).toBe("");
    expect(button.querySelectorAll("[data-label=idle] > svg")).toHaveLength(1);
    expect(screen.getByRole("status")).toHaveTextContent("Sem conexão");
  });

  it("o ícone vem depois do texto em todos os estados, e icon troca a seta", () => {
    const { rerender } = render(<ActionButton onAction={() => {}}>Salvar</ActionButton>);
    const faces = [...document.querySelectorAll("[data-label]")];
    expect(faces.map(f => [...f.children].map(c => c.hasAttribute("data-text")))).toEqual(Array(4).fill([true, false]));
    rerender(<ActionButton icon={<svg data-testid="lixeira" />} onAction={() => {}}>Excluir</ActionButton>);
    expect([...faces[0]!.children].map(c => c.getAttribute("data-testid"))).toEqual([null, "lixeira"]);
  });

  it("anuncia o erro e oferece nova tentativa", async () => {
    render(<ActionButton onAction={() => { throw new Error("Sem conexão"); }}>Salvar</ActionButton>);
    await click();
    expect(visible()).toEqual(["Tentar de novo"]);
    expect(screen.getByRole("status")).toHaveTextContent("Sem conexão");
  });

  it("dentro de um formulário, o erro some quando um campo muda", async () => {
    render(<form><input aria-label="nome" /><ActionButton onAction={() => Promise.reject(new Error("x"))}>Salvar</ActionButton></form>);
    await click();
    expect(screen.getByRole("button")).toHaveAttribute("data-state", "error");
    act(() => { fireEvent.input(screen.getByLabelText("nome"), { target: { value: "a" } }); });
    expect(screen.getByRole("button")).toHaveAttribute("data-state", "idle");
  });

  it("actionRef.cancel() volta a parado", async () => {
    const ref = createRef<ActionButtonHandle>();
    render(<ActionButton actionRef={ref} onAction={() => new Promise<void>(() => {})}>Salvar</ActionButton>);
    await click();
    expect(screen.getByRole("button")).toHaveAttribute("data-state", "pending");
    act(() => ref.current!.cancel());
    expect(screen.getByRole("button")).toHaveAttribute("data-state", "idle");
  });

  it("anuncia o sucesso", async () => {
    render(<ActionButton successLabel="Salvo" onAction={() => {}}>Salvar</ActionButton>);
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    await click();
    expect(screen.getByRole("status")).toHaveTextContent("Salvo");
  });

  it("type=submit: campo obrigatório vazio não chama a ação", async () => {
    const onAction = vi.fn();
    render(<form><input required aria-label="nome" /><ActionButton type="submit" onAction={onAction}>Salvar</ActionButton></form>);
    await click();
    expect(onAction).not.toHaveBeenCalled();
    fireEvent.input(screen.getByLabelText("nome"), { target: { value: "Ana" } });
    await click();
    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it("type=submit: Enter segurado num campo não repete o envio", () => {
    render(<form><input aria-label="nome" /><textarea aria-label="obs" /><ActionButton type="submit" onAction={() => {}}>Salvar</ActionButton></form>);
    expect(fireEvent.keyDown(screen.getByLabelText("nome"), { key: "Enter", repeat: true })).toBe(false);
    expect(fireEvent.keyDown(screen.getByLabelText("nome"), { key: "Enter" })).toBe(true);
    expect(fireEvent.keyDown(screen.getByLabelText("obs"), { key: "Enter", repeat: true })).toBe(true);
  });
});
