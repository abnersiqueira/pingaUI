import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Sidebar, SidebarContent, SidebarGroup, SidebarItem, SidebarProvider, SidebarSubmenu, SidebarTrigger } from "../src";

const Menu = ({ atual = "/conversas", onSelect }: { atual?: string; onSelect?: () => void }) => (
  <Sidebar label="Sistema">
    <SidebarContent>
      <SidebarGroup label="Atendimento">
        <SidebarItem icon={<i />} href="/conversas" active={atual === "/conversas"} badge={3}>Conversas</SidebarItem>
        <SidebarItem icon={<i />} onSelect={onSelect}>Novo contato</SidebarItem>
        <SidebarSubmenu icon={<i />} label="Relatórios">
          <SidebarItem href="/vendas" active={atual === "/vendas"}>Vendas</SidebarItem>
        </SidebarSubmenu>
      </SidebarGroup>
    </SidebarContent>
  </Sidebar>
);
const submenu = () => screen.getByRole("button", { name: "Relatórios" });
const recolhida = () => document.querySelector("[data-collapsed]") !== null;
const atalho = (alvo: Element | Window = window) => fireEvent.keyDown(alvo, { key: "b", ctrlKey: true });

describe("Sidebar", () => {
  afterEach(() => { vi.unstubAllGlobals(); });

  it("é uma navegação com nome; diz o item atual e a contagem", () => {
    render(<SidebarProvider><Menu /></SidebarProvider>);
    const nav = screen.getByRole("navigation", { name: "Sistema" });
    expect(within(nav).getByRole("list", { name: "Atendimento" })).toBeVisible();
    expect(within(nav).getByRole("link", { name: "Conversas, 3" })).toHaveAttribute("aria-current", "page");
  });

  it("o submenu abre e fecha, e já vem aberto quando contém o item atual", () => {
    const { rerender } = render(<SidebarProvider><Menu /></SidebarProvider>);
    expect(submenu()).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("link", { name: "Vendas" })).toBeNull();
    fireEvent.click(submenu());
    expect(screen.getByRole("link", { name: "Vendas" })).toBeVisible();
    fireEvent.click(submenu());
    expect(submenu()).toHaveAttribute("aria-expanded", "false");
    rerender(<SidebarProvider><Menu atual="/vendas" /></SidebarProvider>);
    expect(submenu()).toHaveAttribute("aria-expanded", "true");
  });

  it("recolhida, o nome continua para o leitor de tela, e o submenu abre a barra", () => {
    render(<SidebarProvider defaultOpen={false}><SidebarTrigger /><Menu atual="/vendas" /></SidebarProvider>);
    expect(recolhida()).toBe(true);
    expect(screen.getByRole("link", { name: "Conversas, 3" })).toBeInTheDocument();
    expect(submenu()).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(submenu());
    expect(recolhida()).toBe(false);
    expect(submenu()).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(screen.getByRole("button", { name: "Recolher menu" }));
    expect(recolhida()).toBe(true);
    expect(screen.getByRole("button", { name: "Expandir menu" })).toBeVisible();
  });

  it("⌘B recolhe, menos dentro de um campo, onde é negrito", () => {
    render(<SidebarProvider><input aria-label="Nota" /><Menu /></SidebarProvider>);
    atalho(screen.getByLabelText("Nota"));
    expect(recolhida()).toBe(false);
    atalho();
    expect(recolhida()).toBe(true);
    fireEvent.keyDown(window, { key: "b" });
    expect(recolhida()).toBe(true);
  });

  it("shortcut={false} deixa ⌘B para o sistema", () => {
    render(<SidebarProvider shortcut={false}><Menu /></SidebarProvider>);
    expect(atalho()).toBe(true);
    expect(recolhida()).toBe(false);
  });

  it("controlada, só muda quando o sistema aceita", () => {
    const pedir = vi.fn();
    render(<SidebarProvider open onOpenChange={pedir}><SidebarTrigger /><Menu /></SidebarProvider>);
    fireEvent.click(screen.getByRole("button", { name: "Recolher menu" }));
    expect(pedir).toHaveBeenCalledWith(false);
    expect(recolhida()).toBe(false);
  });

  it("em tela estreita é uma gaveta, que fecha ao escolher e devolve o foco", async () => {
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: query.includes("max-width"), media: query, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));
    const escolher = vi.fn();
    render(<SidebarProvider><SidebarTrigger /><Menu onSelect={escolher} /></SidebarProvider>);
    expect(screen.queryByRole("navigation")).toBeNull();
    const botao = screen.getByRole("button", { name: "Abrir menu" });
    botao.focus();
    fireEvent.click(botao);
    const gaveta = await screen.findByRole("dialog", { name: "Sistema" });
    await act(async () => { fireEvent.click(within(gaveta).getByRole("button", { name: "Novo contato" })); });
    expect(escolher).toHaveBeenCalledTimes(1);
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull(), 3000);
    // O foco volta um instante depois de a gaveta sair da página.
    await vi.waitFor(() => expect(botao).toHaveFocus(), 3000);
  });

  it("sem o provedor, o erro diz o que falta", () => {
    const silencio = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<Menu />)).toThrow("SidebarProvider");
    silencio.mockRestore();
  });
});
