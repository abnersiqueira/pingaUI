import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Vao } from "../src/pecas/Vao";

describe("Vao", () => {
  afterEach(() => { delete (Element.prototype as Partial<Element>).getAnimations; });

  it("fechado de início não existe na página; aberto de início não se move", () => {
    const { container, rerender } = render(<Vao open={false}>Oi</Vao>);
    expect(container).toBeEmptyDOMElement();
    rerender(<Vao key="outro" open>Oi</Vao>);
    expect(container.firstElementChild).not.toHaveAttribute("data-moving");
  });

  it("ao fechar, guarda o último conteúdo e sai do alcance; no fim da saída, deixa a página", async () => {
    let terminar!: () => void;
    const { container, rerender } = render(<Vao open>Falhou</Vao>);
    Element.prototype.getAnimations = vi.fn(() => [{ finished: new Promise<void>(r => { terminar = r; }) }] as unknown as Animation[]);
    rerender(<Vao open={false}>{null}</Vao>);
    expect(screen.getByText("Falhou").parentElement).toHaveAttribute("inert");
    const primeira = terminar;
    // Reaberto no meio: o fim da saída antiga não vale mais.
    rerender(<Vao open>De novo</Vao>);
    await act(async () => primeira());
    expect(screen.getByText("De novo").parentElement).not.toHaveAttribute("inert");
    rerender(<Vao open={false}>{null}</Vao>);
    await act(async () => terminar());
    expect(container).toBeEmptyDOMElement();
  });

  it("sem animação no navegador, sai na hora", () => {
    const { container, rerender } = render(<Vao open>Oi</Vao>);
    rerender(<Vao open={false}>Oi</Vao>);
    expect(container).toBeEmptyDOMElement();
  });
});
