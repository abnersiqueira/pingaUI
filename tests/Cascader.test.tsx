import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Cascader, type CascaderOption } from "../src/componentes/cascader/Cascader";

const opcoes: CascaderOption[] = [
  { value: "sp", label: "São Paulo", options: [{ value: "capital", label: "São Paulo (capital)" }, { value: "campinas", label: "Campinas" }, { value: "santos", label: "Santos", disabled: true }] },
  { value: "mg", label: "Minas Gerais", options: [{ value: "bh", label: "Belo Horizonte" }] },
  { value: "ac", label: "Acre", disabled: true, options: [{ value: "rb", label: "Rio Branco" }] },
  { value: "todo", label: "Todo o país" },
];
const gatilho = () => screen.getByRole("button", { name: /^Região/ });
const abrir = () => userEvent.click(gatilho());
const nomes = () => screen.getAllByRole("option").map(o => o.textContent);
const ativa = () => document.getElementById(screen.getByRole("combobox").getAttribute("aria-activedescendant")!)?.textContent;

describe("Cascader", () => {
  it("entra em um nível, escolhe e devolve o caminho; o foco volta ao campo", async () => {
    const mudou = vi.fn();
    render(<Cascader label="Região" options={opcoes} onValueChange={mudou} />);
    expect(gatilho()).toHaveAccessibleName("Região Selecione");
    await abrir();
    await userEvent.click(screen.getByRole("option", { name: /São Paulo/ }));
    expect(mudou).not.toHaveBeenCalled();
    expect(screen.getByRole("status")).toHaveTextContent("São Paulo, 3 opções");
    await userEvent.click(screen.getByRole("option", { name: "Campinas" }));
    expect(mudou).toHaveBeenCalledExactlyOnceWith(["sp", "campinas"], [opcoes[0], opcoes[0]!.options![1]]);
    expect(gatilho()).toHaveAccessibleName("Região São Paulo / Campinas");
    expect(gatilho()).toHaveFocus();
  });

  it("pelo teclado: entra com a seta, volta ao pai em destaque e pula a desativada", async () => {
    const mudou = vi.fn();
    render(<Cascader label="Região" options={opcoes} onValueChange={mudou} />);
    gatilho().focus();
    await userEvent.keyboard("{ArrowDown}{ArrowDown}");
    expect(ativa()).toContain("Minas Gerais");
    await userEvent.keyboard("{ArrowRight}");
    expect(nomes()).toEqual(["Belo Horizonte"]);
    await userEvent.keyboard("{ArrowLeft}");
    expect(ativa()).toContain("Minas Gerais");
    await userEvent.keyboard("{ArrowDown}");
    expect(ativa()).toContain("Todo o país");
    await userEvent.keyboard("{ArrowDown}{Enter}{ArrowUp}");
    expect(ativa()).toBe("Campinas");
    await userEvent.keyboard("{Backspace}{ArrowUp}{Enter}");
    expect(mudou).toHaveBeenCalledWith(["todo"], [opcoes[3]]);
  });

  it("abre no nível do valor, com ele marcado", async () => {
    render(<Cascader label="Região" options={opcoes} defaultValue={["sp", "campinas"]} />);
    await abrir();
    expect(screen.getByRole("option", { name: "Campinas" })).toHaveAttribute("aria-selected", "true");
    expect(ativa()).toBe("Campinas");
    await userEvent.click(screen.getByRole("button", { name: "Voltar: São Paulo" }));
    expect(nomes()).toHaveLength(4);
  });

  it("busca em todos os níveis, sem acento, com o caminho; desativada em cima não pode ser escolhida", async () => {
    const mudou = vi.fn();
    render(<Cascader label="Região" options={opcoes} onValueChange={mudou} />);
    await abrir();
    await userEvent.keyboard("sao camp");
    expect(nomes()).toEqual(["Campinas, São Paulo"]);
    expect(screen.getByRole("status")).toHaveTextContent("1 resultado");
    await userEvent.clear(screen.getByRole("combobox"));
    await userEvent.keyboard("branco{Enter}");
    expect(screen.getByRole("option", { name: /Rio Branco/ })).toHaveAttribute("aria-disabled", "true");
    expect(mudou).not.toHaveBeenCalled();
    await userEvent.clear(screen.getByRole("combobox"));
    await userEvent.keyboard("zzz");
    expect(screen.getByRole("status")).toHaveTextContent("Nada encontrado");
    await userEvent.keyboard("{Escape}");
    expect(nomes()).toHaveLength(4);
  });

  it("controlado, só muda quando o valor muda; um caminho que não existe mais mostra até onde existe", () => {
    const { rerender } = render(<Cascader label="Região" options={opcoes} value={["mg", "bh"]} error="Fora da área" />);
    expect(gatilho()).toHaveAccessibleName("Região Minas Gerais / Belo Horizonte");
    expect(gatilho()).toHaveAccessibleDescription("Fora da área");
    rerender(<Cascader label="Região" options={opcoes} value={["mg", "sumiu"]} />);
    expect(gatilho()).toHaveAccessibleName("Região Minas Gerais");
  });

  it("com muitos resultados, mostra 100 e diz quantos são", async () => {
    render(<Cascader label="Região" options={Array.from({ length: 250 }, (_, i) => ({ value: String(i), label: `Loja ${i}` }))} />);
    await abrir();
    await userEvent.keyboard("loja");
    expect(screen.getAllByRole("option")).toHaveLength(100);
    expect(screen.getByRole("status")).toHaveTextContent("Mostrando 100 de 250.");
  });
});
