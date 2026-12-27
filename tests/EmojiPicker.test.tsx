import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const falha = vi.hoisted(() => ({ ligada: false }));
vi.mock("../src/componentes/emoji-picker/emojis", () => ({
  get default() {
    if (falha.ligada) throw new Error("sem rede");
    return ["😀|rosto risonho|feliz|\n😂|rosto chorando de rir|kkk|", "👋|mão acenando|oi,olá|1\n👪|família||", "🐶|rosto de cachorro|au|"];
  },
}));
const montar = async (props = {}) => {
  // Os dados ficam guardados no módulo: cada teste começa sem eles.
  vi.resetModules();
  const { EmojiPicker } = await import("../src/componentes/emoji-picker/EmojiPicker");
  const onSelect = vi.fn();
  render(<EmojiPicker onSelect={onSelect} {...props} />);
  return onSelect;
};
const busca = () => screen.getByRole("searchbox", { name: "Buscar emoji" });

describe("EmojiPicker", () => {
  beforeEach(() => { falha.ligada = false; });

  it("mostra as categorias e devolve o emoji com o nome", async () => {
    const onSelect = await montar();
    await userEvent.click(await screen.findByRole("option", { name: "mão acenando" }));
    expect(onSelect).toHaveBeenCalledExactlyOnceWith("👋", { name: "mão acenando" });
    expect(screen.getByRole("group", { name: "Pessoas" })).toBeInTheDocument();
  });

  it("busca sem acento; Enter escolhe o primeiro; sem nada, diz", async () => {
    const onSelect = await montar();
    await screen.findByRole("option", { name: "família" });
    await userEvent.type(busca(), "familia{Enter}");
    expect(onSelect).toHaveBeenCalledWith("👪", { name: "família" });
    expect(screen.getByRole("status")).toHaveTextContent("1 emoji");
    await userEvent.clear(busca());
    await userEvent.type(busca(), "zzz{Enter}");
    expect(screen.getByRole("status")).toHaveTextContent("Nenhum emoji encontrado");
    expect(onSelect).toHaveBeenCalledTimes(1);
    await userEvent.keyboard("{Escape}");
    expect(busca()).toHaveValue("");
    expect(screen.getAllByRole("option")).toHaveLength(5);
  });

  it("o tom de pele vale só para quem aceita, e avisa", async () => {
    const onSkinToneChange = vi.fn(), onSelect = await montar({ onSkinToneChange });
    await screen.findByRole("option", { name: "família" });
    await userEvent.click(screen.getByRole("radio", { name: "Pele morena" }));
    expect(onSkinToneChange).toHaveBeenCalledWith(3);
    await userEvent.click(screen.getByRole("option", { name: "mão acenando" }));
    await userEvent.click(screen.getByRole("option", { name: "família" }));
    expect(onSelect.mock.calls.map(c => c[0])).toEqual(["👋🏽", "👪"]);
  });

  it("os usados há pouco vêm primeiro, com o tom usado, e ignoram o que não conhece", async () => {
    const onSelect = await montar({ recent: ["👋🏿", "👋🏿", ":logo:"] });
    const grupo = await screen.findByRole("group", { name: "Usados há pouco" });
    expect(grupo.querySelectorAll("[role=option]")).toHaveLength(1);
    await userEvent.click(grupo.querySelector("[role=option]")!);
    expect(onSelect).toHaveBeenCalledWith("👋🏿", { name: "mão acenando" });
  });

  it("um só emoji entra no Tab; as setas saem da busca e voltam a ela; uma letra volta a buscar", async () => {
    await montar();
    const primeiro = await screen.findByRole("option", { name: "rosto risonho" });
    expect(document.querySelectorAll("[role=option][tabindex='0']")).toHaveLength(1);
    await userEvent.click(busca());
    await userEvent.keyboard("{ArrowDown}");
    expect(primeiro).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}");
    expect(screen.getByRole("option", { name: "rosto chorando de rir" })).toHaveFocus();
    expect(primeiro).toHaveAttribute("tabindex", "-1");
    await userEvent.keyboard("{ArrowLeft}{ArrowUp}");
    expect(busca()).toHaveFocus();
    await userEvent.keyboard("{ArrowDown}c");
    expect(busca()).toHaveFocus();
    expect(busca()).toHaveValue("c");
  });

  it("dentro de um Popover, Esc limpa a busca e só depois fecha", async () => {
    vi.resetModules();
    const { EmojiPicker } = await import("../src/componentes/emoji-picker/EmojiPicker");
    const { Popover, PopoverContent } = await import("../src/componentes/popover/popover");
    render(<Popover defaultOpen><PopoverContent><EmojiPicker onSelect={() => {}} /></PopoverContent></Popover>);
    await userEvent.type(busca(), "mao");
    await userEvent.keyboard("{Escape}");
    expect(busca()).toHaveValue("");
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("searchbox")).toBeNull();
  });

  it("não envia o formulário em volta", async () => {
    const enviar = vi.fn(e => e.preventDefault());
    vi.resetModules();
    const { EmojiPicker } = await import("../src/componentes/emoji-picker/EmojiPicker");
    render(<form onSubmit={enviar}><EmojiPicker onSelect={() => {}} /></form>);
    await screen.findByRole("option", { name: "família" });
    await userEvent.type(busca(), "{Enter}");
    fireEvent.click(screen.getByRole("option", { name: "família" }));
    expect(enviar).not.toHaveBeenCalled();
  });

  it("se os dados não chegam, diz e deixa tentar de novo", async () => {
    falha.ligada = true;
    await montar();
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Não foi possível carregar os emojis."));
    falha.ligada = false;
    await userEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));
    expect(await screen.findAllByRole("option")).toHaveLength(5);
  });
});
