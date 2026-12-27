import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ButtonGroup, DropdownMenu, FloatingButtonGroup, HoldToConfirm, HoverCard, HoverCardProfile, IconMorph, LogoMarquee, SplitButton, UserMenu } from "../src";

afterEach(() => { vi.useRealTimers(); });

describe("menus", () => {
  it("DropdownMenu e SplitButton: teclado, item desligado e ação principal à parte", async () => {
    const editar = vi.fn(), publicar = vi.fn(), agendar = vi.fn();
    render(<><DropdownMenu label="Opções" items={[{ label: "Editar", onSelect: editar }, { label: "Excluir", disabled: true }]} /><SplitButton label="Publicar" onClick={publicar} actions={[{ label: "Agendar", onSelect: agendar }]} /></>);
    screen.getByRole("button", { name: "Opções" }).focus();
    await userEvent.keyboard("{Enter}");
    expect(screen.getByRole("menuitem", { name: "Excluir" })).toHaveAttribute("aria-disabled", "true");
    await userEvent.keyboard("{Enter}");
    expect(editar).toHaveBeenCalledOnce();
    await userEvent.click(screen.getByRole("button", { name: "Publicar" }));
    expect(publicar).toHaveBeenCalledOnce();
    screen.getByRole("button", { name: "Mais opções de Publicar" }).focus();
    await userEvent.keyboard("{Enter}{Enter}");
    expect(agendar).toHaveBeenCalledOnce();
  });
  it("UserMenu: tema e situação não fecham; sair espera a resposta e conta a falha", async () => {
    let falhar!: () => void;
    const tema = vi.fn(), situacao = vi.fn();
    render(<UserMenu defaultOpen user={{ name: "Ana", email: "a@b.c" }} onThemeChange={tema} onStatusChange={situacao} onSignOut={() => new Promise((_, r) => { falhar = r; })} />);
    fireEvent.click(screen.getByRole("menuitemradio", { name: "Escuro" }));
    fireEvent.click(screen.getByRole("menuitemradio", { name: "Ocupado" }));
    expect([tema.mock.calls, situacao.mock.calls]).toEqual([[["dark"]], [["busy"]]]);
    fireEvent.click(screen.getByRole("menuitem", { name: "Sair" }));
    expect(screen.getByRole("menuitem", { name: "Saindo…" })).toHaveAttribute("aria-disabled", "true");
    await act(async () => falhar());
    expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível sair. Tente de novo.");
  });
});

describe("grupos", () => {
  it("ButtonGroup: link, botão desligado e nome mesmo sem texto", async () => {
    const copiar = vi.fn();
    render(<ButtonGroup label="Edição" items={[{ id: "a", label: "Copiar", icon: <svg />, iconOnly: true, onSelect: copiar }, { id: "b", label: "Abrir", href: "/x" }, { id: "c", label: "Mover", href: "/y", disabled: true }]} />);
    await userEvent.click(screen.getByRole("button", { name: "Copiar" }));
    expect(copiar).toHaveBeenCalledOnce();
    expect(screen.getByRole("link", { name: "Abrir" })).toHaveAttribute("href", "/x");
    expect(screen.getByRole("button", { name: "Mover" })).toBeDisabled();
  });
  it("FloatingButtonGroup: uma parada do Tab, setas dentro, e desligado não aciona", async () => {
    const acao = vi.fn();
    render(<FloatingButtonGroup label="Formato" iconOnly onAction={acao} items={[{ id: "n", label: "Negrito", icon: <svg />, pressed: true }, { type: "separator" }, { id: "l", label: "Link", icon: <svg />, disabled: true }]} />);
    await userEvent.tab();
    const negrito = screen.getByRole("button", { name: "Negrito" }), link = screen.getByRole("button", { name: "Link" });
    expect(negrito).toHaveFocus();
    expect(negrito).toHaveAttribute("aria-pressed", "true");
    await userEvent.keyboard("{ArrowLeft}");
    expect(link).toHaveFocus();
    await userEvent.keyboard("{Enter}{Home}{Enter}");
    expect(acao.mock.calls).toEqual([["n"]]);
  });
});

describe("HoldToConfirm", () => {
  it("só confirma quem segura até o fim, com o mouse ou o teclado", () => {
    vi.useFakeTimers();
    const confirmar = vi.fn(), segurou = vi.fn();
    render(<HoldToConfirm label="Segure" onConfirm={confirmar} onHoldChange={segurou} duration={1000} />);
    const botao = screen.getByRole("button");
    fireEvent.pointerDown(botao, { button: 0 });
    act(() => { vi.advanceTimersByTime(900); });
    fireEvent.pointerUp(botao);
    act(() => { vi.advanceTimersByTime(900); });
    expect(confirmar).not.toHaveBeenCalled();
    fireEvent.keyDown(botao, { key: " " });
    act(() => { vi.advanceTimersByTime(1000); });
    expect(confirmar).toHaveBeenCalledOnce();
    expect(segurou.mock.calls.flat()).toEqual([true, false, true, false]);
    expect(botao).toHaveTextContent("Feito");
  });
  it("pelo leitor de tela, que só clica, vale acionar duas vezes", () => {
    const confirmar = vi.fn();
    render(<HoldToConfirm label="Segure" onConfirm={confirmar} />);
    fireEvent.click(screen.getByRole("button"));
    expect(confirmar).not.toHaveBeenCalled();
    expect(screen.getByRole("status")).toHaveTextContent("Acione de novo para confirmar.");
    fireEvent.click(screen.getByRole("button"));
    expect(confirmar).toHaveBeenCalledOnce();
  });
});

describe("HoverCard, IconMorph e LogoMarquee", () => {
  it("a prévia espera o ponteiro parado, não abre no toque, e o Esc fecha", async () => {
    vi.useFakeTimers();
    render(<HoverCard openDelay={300} content={<HoverCardProfile name="Ana" stats={[{ label: "Conversas", value: 1280 }]} />}><a href="/ana">Ana Souza</a></HoverCard>);
    const link = screen.getByRole("link");
    fireEvent.pointerEnter(link, { pointerType: "touch" });
    act(() => { vi.advanceTimersByTime(1000); });
    expect(screen.queryByText("1.280")).toBeNull();
    fireEvent.pointerEnter(link, { pointerType: "mouse" });
    act(() => { vi.advanceTimersByTime(300); });
    expect(screen.getByText("1.280")).toBeInTheDocument();
    vi.useRealTimers();
    fireEvent.keyDown(document.body, { key: "Escape" });
    await waitFor(() => expect(screen.queryByText("1.280")).toBeNull());
  });
  it("o ícone é enfeite, a não ser com nome; a faixa de marcas é lida uma vez e para", async () => {
    const { container, rerender } = render(<IconMorph name="bell" state />);
    expect(container.firstChild).toHaveAttribute("aria-hidden", "true");
    rerender(<IconMorph name="bell" aria-label="Avisos" role="img" />);
    expect(screen.getByRole("img", { name: "Avisos" })).toBeInTheDocument();
    render(<LogoMarquee brands={[{ name: "Acme" }]} />);
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
    await userEvent.click(screen.getByRole("button", { name: "Parar o movimento" }));
    expect(screen.getByRole("button", { name: "Continuar o movimento" })).toBeInTheDocument();
  });
});
