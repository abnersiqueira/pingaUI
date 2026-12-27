import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Item, ItemGroup } from "../src";

describe("Item", () => {
  it("é link com href, botão com onSelect e texto sem os dois", () => {
    const { rerender } = render(<Item title="Ana" href="/ana" description="Cliente" />);
    expect(screen.getByRole("link", { name: "Ana" })).toHaveAttribute("href", "/ana");
    expect(screen.getByRole("link")).toHaveAccessibleDescription("Cliente");
    rerender(<Item title="Ana" onSelect={() => {}} />);
    expect(screen.getByRole("button", { name: "Ana" })).toHaveAttribute("type", "button");
    rerender(<Item title="Ana" />);
    expect(screen.queryByRole("link") ?? screen.queryByRole("button")).toBeNull();
  });

  it("a ação fica fora do alvo da linha e não o aciona", () => {
    const abrir = vi.fn(), excluir = vi.fn();
    render(<Item title="Ana" onSelect={abrir} actions={<button onClick={excluir}>Excluir</button>} />);
    const acao = screen.getByRole("button", { name: "Excluir" });
    expect(screen.getByRole("button", { name: "Ana" })).not.toContainElement(acao);
    fireEvent.click(acao);
    expect(excluir).toHaveBeenCalledTimes(1);
    expect(abrir).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Ana" }));
    expect(abrir).toHaveBeenCalledTimes(1);
  });

  it("desativado não chama onSelect nem leva a lugar nenhum", () => {
    const abrir = vi.fn();
    const { rerender } = render(<Item title="Ana" disabled onSelect={abrir} />);
    fireEvent.click(screen.getByRole("button"));
    expect(abrir).not.toHaveBeenCalled();
    rerender(<Item title="Ana" disabled href="/ana" />);
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.getByText("Ana")).toBeVisible();
  });

  it("a seleção é dita no link e no botão", () => {
    const { rerender } = render(<Item title="Ana" href="/ana" selected />);
    expect(screen.getByRole("link")).toHaveAttribute("aria-current", "true");
    rerender(<Item title="Ana" onSelect={() => {}} selected={false} />);
    expect(screen.getByRole("button")).toHaveAttribute("aria-pressed", "false");
    rerender(<Item title="Ana" onSelect={() => {}} />);
    expect(screen.getByRole("button")).not.toHaveAttribute("aria-pressed");
  });

  it("linkAs recebe o link do roteador", () => {
    const Link = ({ href, ...p }: { href: string }) => <a data-roteador="" href={`/app${href}`} {...p} />;
    render(<Item title="Ana" href="/ana" linkAs={Link} />);
    expect(screen.getByRole("link")).toHaveAttribute("href", "/app/ana");
  });
});

describe("ItemGroup", () => {
  it("é uma lista com nome, um item por filho, sem linha para filho nulo", () => {
    render(<ItemGroup label="Equipe"><Item title="Ana" />{null}<Item title="Bruno" /></ItemGroup>);
    expect(within(screen.getByRole("list", { name: "Equipe" })).getAllByRole("listitem")).toHaveLength(2);
  });
});
