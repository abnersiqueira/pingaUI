import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CopyButton } from "../src";

const clipboard = (writeText?: (text: string) => Promise<void>) => Object.defineProperty(navigator, "clipboard", { configurable: true, value: writeText && { writeText } });
beforeEach(() => vi.useFakeTimers());
afterEach(() => { vi.useRealTimers(); clipboard(); });
const click = async () => act(async () => { fireEvent.click(screen.getByRole("button")); });
const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

describe("CopyButton", () => {
  it("copia, mostra Copiado e volta em 1,8 s", async () => {
    const writeText = vi.fn(async () => {});
    clipboard(writeText);
    render(<CopyButton text="TK-2041">Copiar código</CopyButton>);
    await click();
    expect(writeText).toHaveBeenCalledWith("TK-2041");
    expect(screen.getByRole("button")).toHaveAccessibleName("Copiado");
    expect(screen.getByRole("status")).toHaveTextContent("Copiado");
    await wait(1700);
    expect(screen.getByRole("button")).toHaveAccessibleName("Copiado");
    await wait(200);
    expect(screen.getByRole("button")).toHaveAccessibleName("Copiar código");
  });
  it("se não copiou, diz e espera nova tentativa", async () => {
    clipboard(async () => { throw new DOMException("denied", "NotAllowedError"); });
    render(<CopyButton text="x">Copiar</CopyButton>);
    await click();
    await wait(10_000);
    expect(screen.getByRole("button")).toHaveAccessibleName("Não copiou");
    expect(screen.getByRole("status")).toHaveTextContent("Não foi possível copiar. Selecione o texto e copie.");
  });
  it("só com ícone, o nome diz o estado e o que foi copiado", async () => {
    clipboard(async () => {});
    render(<CopyButton text="x" aria-label="Copiar código" />);
    expect(screen.getByRole("button", { name: "Copiar código" }).textContent).toBe("");
    await click();
    expect(screen.getByRole("button")).toHaveAccessibleName("Copiado Copiar código");
    // @ts-expect-error sem texto nem nome acessível não compila
    void <CopyButton text="x" />;
  });
});
