import { fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { InputGroup } from "../src";

describe("InputGroup", () => {
  it("texto no começo e no fim descreve o campo, junto com a ajuda e o erro; um botão, não", () => {
    const ref = createRef<HTMLInputElement>();
    const { rerender } = render(<InputGroup ref={ref} label="Site" start="https://" end=".com.br" help="Sem www" error="Escreva o endereço" />);
    expect(ref.current).toBe(screen.getByLabelText("Site"));
    expect(ref.current).toHaveAccessibleDescription("https:// .com.br Sem www Escreva o endereço");
    rerender(<InputGroup label="Chave" end={<button>Copiar</button>} />);
    expect(screen.getByLabelText("Chave")).not.toHaveAccessibleDescription();
  });

  it("apertar o texto foca o campo, e o botão fica com o próprio clique", () => {
    const copiar = vi.fn();
    // Dentro de uma janela: o role em volta não pode contar como controle.
    render(<div role="dialog" tabIndex={-1}><InputGroup label="Site" start="https://" end={<button onClick={copiar}>Copiar</button>} /></div>);
    // preventDefault: sem ele, o navegador tiraria o foco do campo logo depois.
    expect(fireEvent.mouseDown(screen.getByText("https://"))).toBe(false);
    expect(screen.getByLabelText("Site")).toHaveFocus();
    screen.getByLabelText("Site").blur();
    expect(fireEvent.mouseDown(screen.getByRole("button"))).toBe(true);
    fireEvent.click(screen.getByRole("button"));
    expect(copiar).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText("Site")).not.toHaveFocus();
  });

  it("desativado marca a caixa toda", () => {
    render(<InputGroup label="Site" start="https://" disabled />);
    expect(screen.getByLabelText("Site").parentElement).toHaveAttribute("data-disabled");
  });
});
