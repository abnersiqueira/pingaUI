import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Combobox, type ComboboxProps } from "../src";

const options = [{ value: "ce", label: "Ceará" }, { value: "pe", label: "Pernambuco" }, { value: "pi", label: "Piauí", disabled: true }];
const pessoa = userEvent.setup();
const campo = () => screen.getByRole<HTMLInputElement>("combobox");
const dados = () => [...new FormData(document.querySelector("form")!)];

const montar = (props: Partial<ComboboxProps> = {}) => {
  const enviar = vi.fn((e: Event) => { e.preventDefault(); return dados(); });
  render(<form><Combobox label="Estado" name="uf" options={options} {...props} /><button>Enviar</button></form>);
  document.querySelector("form")!.addEventListener("submit", enviar);
  return enviar;
};

describe("Combobox: o que vai no formulário", () => {
  it("escolher Ceará envia ce, uma vez só", async () => {
    const enviar = montar();
    expect(dados()).toEqual([["uf", ""]]);
    await pessoa.click(campo());
    // Sem posição no jsdom, a lista fica com visibility: hidden.
    fireEvent.click(screen.getByText("Ceará"));
    expect(campo()).toHaveValue("Ceará");
    await pessoa.click(screen.getByRole("button", { name: "Enviar" }));
    expect(enviar).toHaveReturnedWith([["uf", "ce"]]);
  });
  it("digitar e apertar Enter sem destacar opção não envia o formulário, e o texto nunca é o valor", async () => {
    const enviar = montar();
    await pessoa.click(campo());
    await pessoa.keyboard("Cea");
    expect(dados()).toEqual([["uf", ""]]);
    await pessoa.keyboard("{Enter}");
    expect(enviar).not.toHaveBeenCalled();
    expect(campo()).toHaveValue("Cea");
    await pessoa.keyboard("{ArrowDown}{Enter}");
    expect(campo()).toHaveValue("Ceará");
    expect(enviar).not.toHaveBeenCalled();
    expect(dados()).toEqual([["uf", "ce"]]);
  });
  it("procurar outra opção sem escolher mantém a escolhida", async () => {
    montar({ defaultValue: "pe" });
    await pessoa.click(campo());
    await pessoa.keyboard("Cea");
    expect(dados()).toEqual([["uf", "pe"]]);
  });
  it("sem texto digitado, Enter envia o formulário, como em qualquer campo", async () => {
    const enviar = montar({ defaultValue: "ce" });
    await pessoa.click(campo());
    await pessoa.keyboard("{Enter}");
    expect(enviar).toHaveReturnedWith([["uf", "ce"]]);
  });
  it("controlado envia o valor de quem usa", async () => {
    const { rerender } = render(<form><Combobox label="Estado" name="uf" options={options} value="pe" /></form>);
    expect(dados()).toEqual([["uf", "pe"]]);
    rerender(<form><Combobox label="Estado" name="uf" options={options} value="ce" /></form>);
    expect(dados()).toEqual([["uf", "ce"]]);
  });
  it("limpar envia vazio", async () => {
    montar({ defaultValue: "ce" });
    await pessoa.click(screen.getByRole("button", { name: "Limpar seleção" }));
    expect(dados()).toEqual([["uf", ""]]);
  });
  it("desabilitado não envia", () => {
    montar({ defaultValue: "ce", disabled: true });
    expect(dados()).toEqual([]);
  });
  it("fora do formulário, com a propriedade form", () => {
    render(<><form id="f" /><Combobox label="Estado" name="uf" form="f" options={options} defaultValue="ce" /></>);
    expect(dados()).toEqual([["uf", "ce"]]);
  });
  it("sem name, nada é enviado e nenhum campo a mais aparece", async () => {
    montar({ name: undefined, defaultValue: "ce" });
    expect(dados()).toEqual([]);
    expect(document.querySelectorAll("input")).toHaveLength(1);
  });
});
