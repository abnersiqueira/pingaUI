import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Separator, Spinner } from "../src";

describe("Spinner", () => {
  it("sem rótulo é decoração, e vários na tela não falam nada", () => {
    const { container } = render(<><Spinner /><Spinner size="lg" /></>);
    expect(screen.queryByRole("status")).toBeNull();
    for (const el of container.children) expect(el).toHaveAttribute("aria-hidden", "true");
  });

  it("com rótulo é uma região de situação, com o texto dentro", () => {
    render(<Spinner label="Carregando clientes" />);
    expect(screen.getByRole("status")).toHaveTextContent("Carregando clientes");
  });
});

describe("Separator", () => {
  it("por padrão é decoração; sem ela, separa também para o leitor de tela", () => {
    const { container, rerender } = render(<Separator />);
    expect(screen.queryByRole("separator")).toBeNull();
    expect(container.firstChild).toHaveAttribute("aria-hidden", "true");
    rerender(<Separator decorative={false} orientation="vertical" />);
    expect(screen.getByRole("separator")).toHaveAttribute("aria-orientation", "vertical");
  });

  it("o texto do meio continua sendo lido", () => {
    render(<Separator>ou</Separator>);
    expect(screen.getByText("ou").closest("[aria-hidden]")).toBeNull();
    expect(screen.queryByRole("separator")).toBeNull();
  });
});
