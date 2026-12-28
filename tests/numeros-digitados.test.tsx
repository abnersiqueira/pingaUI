import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { BillingPrice, MoneyInput, NumberField, UsageMeter, type MoneyInputProps, type NumberFieldProps } from "../src";

// O jsdom não tem.
vi.stubGlobal("IntersectionObserver", class { observe() {} unobserve() {} disconnect() {} });

const campo = () => screen.getByRole<HTMLInputElement>("spinbutton");
const enviado = (nome = "v") => new FormData(document.querySelector("form")!).get(nome);
const aoFim = () => { campo().focus(); campo().setSelectionRange(campo().value.length, campo().value.length); };
const pessoa = userEvent.setup();

const dinheiro = (props: Partial<MoneyInputProps> = {}) => {
  const mudou = vi.fn();
  render(<form><MoneyInput label="Valor" name="v" onValueChange={mudou} {...props} /></form>);
  return mudou;
};
const numero = (props: Partial<NumberFieldProps> = {}) => {
  const mudou = vi.fn();
  render(<NumberField label="Número" onValueChange={mudou} {...props} />);
  return mudou;
};
/** Troca tudo o que está no campo, digitando. */
const digitar = async (texto: string) => { await pessoa.clear(campo()); await pessoa.keyboard(texto); };
const colar = async (texto: string) => { campo().focus(); campo().select(); await pessoa.paste(texto); };

describe("MoneyInput: o sinal", () => {
  it("o negativo que vem do sistema aparece, é lido e é enviado inteiro", () => {
    dinheiro({ defaultValue: -1250 });
    expect(campo()).toHaveValue("-12,50");
    expect(campo()).toHaveAttribute("aria-valuenow", "-12.5");
    expect(document.querySelector('[data-espelho]')).toHaveTextContent("-");
    expect(enviado()).toBe("-1250");
  });
  it("entrar e sair do campo não muda nada, e o milhar não gruda no sinal", async () => {
    const mudou = dinheiro({ defaultValue: -12345678 });
    expect(campo()).toHaveValue("-123.456,78");
    await pessoa.click(campo());
    await pessoa.keyboard("{Enter}");
    await pessoa.tab();
    expect(campo()).toHaveValue("-123.456,78");
    expect(enviado()).toBe("-12345678");
    expect(mudou).not.toHaveBeenCalled();
  });
  it("controlado: troca de positivo para negativo, com o mesmo número", () => {
    const { rerender } = render(<form><MoneyInput label="Valor" name="v" value={1250} /></form>);
    rerender(<form><MoneyInput label="Valor" name="v" value={-1250} /></form>);
    expect(campo()).toHaveValue("-12,50");
    expect(enviado()).toBe("-1250");
  });
  it("editar os números mantém o sinal; apagar o sinal o tira", async () => {
    dinheiro({ defaultValue: -1250 });
    aoFim();
    await pessoa.keyboard("{Backspace}5");
    expect(enviado()).toBe("-1255");
    campo().setSelectionRange(0, 0);
    await pessoa.keyboard("9");
    expect(campo()).toHaveValue("-912,55");
    campo().setSelectionRange(1, 1);
    await pessoa.keyboard("{Backspace}");
    expect(campo()).toHaveValue("912,55");
    expect(enviado()).toBe("91255");
  });
  it("as setas e a soma rápida partem do valor negativo", async () => {
    dinheiro({ defaultValue: -1250 });
    aoFim();
    await pessoa.keyboard("{ArrowUp}");
    expect(enviado()).toBe("-1150");
    await pessoa.click(screen.getByRole("button", { name: /Adicionar.*50/ }));
    expect(enviado()).toBe("3850");
  });
  it("com mínimo negativo, a seta desce abaixo de zero", async () => {
    dinheiro({ defaultValue: 0, min: -5000 });
    aoFim();
    await pessoa.keyboard("{ArrowDown}");
    expect(campo()).toHaveValue("-1,00");
    expect(enviado()).toBe("-100");
  });
  it("colar um negativo não vira positivo em silêncio: o campo fica como estava", async () => {
    dinheiro({ defaultValue: 500 });
    for (const texto of ["-12,50", "-R$ 12,50", "R$ −12,50"]) {
      await colar(texto);
      expect(campo()).toHaveValue("5,00");
    }
  });
  it("zero não fica negativo", async () => {
    dinheiro({ defaultValue: -50 });
    aoFim();
    await pessoa.keyboard("{Backspace}{Backspace}00");
    await pessoa.tab();
    expect(campo()).toHaveValue("0,00");
    expect(enviado()).toBe("0");
  });
});

describe("MoneyInput: o separador", () => {
  it.each([
    ["12.50", "12,50", "1250"],
    ["12,50", "12,50", "1250"],
    ["12.5", "12,50", "1250"],
    ["1250", "1.250,00", "125000"],
    // Quem escreve os pontos de milhar à mão.
    ["1.250", "1.250,00", "125000"],
    ["1.250,00", "1.250,00", "125000"],
    ["1.250.000,99", "1.250.000,99", "125000099"],
    [".5", "0,50", "50"],
    ["0.500", "0,50", "50"],
    ["12..50", "12,50", "1250"],
    ["12,5.0", "12,50", "1250"],
  ])("digitar %s é %s", async (texto, tela, valor) => {
    dinheiro();
    await digitar(texto);
    await pessoa.tab();
    expect(campo()).toHaveValue(tela);
    expect(enviado()).toBe(valor);
  });
  it.each([
    ["12.50", "12,50", "1250"],
    ["12,5", "12,50", "1250"],
    ["1.250,00", "1.250,00", "125000"],
    ["1.250", "1.250,00", "125000"],
    ["R$ 1.234,56", "1.234,56", "123456"],
    ["$1,234.56", "1.234,56", "123456"],
  ])("colar %s é %s, também sobre outro valor e quando o navegador preenche", async (texto, tela, valor) => {
    dinheiro({ defaultValue: 125000 });
    await colar(texto);
    expect(enviado()).toBe(valor);
    await digitar("7");
    fireEvent.change(campo(), { target: { value: texto } });
    fireEvent.blur(campo());
    expect(campo()).toHaveValue(tela);
    expect(enviado()).toBe(valor);
  });
  it("apagar em 1.250 não transforma o ponto de milhar em vírgula", async () => {
    dinheiro();
    await digitar("1250");
    await pessoa.keyboard("{Backspace}");
    expect(campo()).toHaveValue("125");
    expect(enviado()).toBe("12500");
    await pessoa.keyboard("0");
    campo().setSelectionRange(3, 3);
    await pessoa.keyboard("{Backspace}");
    expect(campo()).toHaveValue("150");
  });
  it("Backspace depois do terceiro número volta aos centavos", async () => {
    dinheiro();
    await digitar("1.250");
    expect(campo()).toHaveValue("1.250");
    await pessoa.keyboard("{Backspace}");
    expect(campo()).toHaveValue("1,25");
    expect(enviado()).toBe("125");
  });
  it("depois de sair, um número a mais não vira milhar", async () => {
    dinheiro();
    await digitar("1.25");
    await pessoa.tab();
    aoFim();
    await pessoa.keyboard("0");
    expect(campo()).toHaveValue("1,25");
  });
  it("o ponto no meio abre os centavos ali, e sobre a vírgula só passa por ela", async () => {
    dinheiro();
    await digitar("1250");
    campo().setSelectionRange(3, 3);
    await pessoa.keyboard(".");
    expect(campo()).toHaveValue("12,50");
    expect(campo().selectionStart).toBe(3);
    campo().setSelectionRange(2, 2);
    await pessoa.keyboard(".");
    expect(campo()).toHaveValue("12,50");
    expect(campo().selectionStart).toBe(3);
  });
  it("moeda sem centavos: o que vem depois da vírgula não multiplica o valor", async () => {
    dinheiro({ defaultCurrency: "JPY" });
    for (const [texto, valor] of [["12.50", "12"], ["12,50", "12"], ["1.250", "1250"]] as const) {
      await digitar(texto);
      await pessoa.tab();
      expect(enviado(), texto).toBe(valor);
    }
  });
  it("em inglês, a vírgula digitada segue a mesma regra", async () => {
    dinheiro({ locale: "en-US", defaultCurrency: "USD" });
    for (const [texto, valor] of [["12,50", "1250"], ["12.50", "1250"], ["1,250.75", "125075"]] as const) {
      await digitar(texto);
      expect(enviado(), texto).toBe(valor);
    }
  });
  it("acima do máximo, continua recusado", async () => {
    dinheiro({ max: 100000 });
    await digitar("1.250");
    expect(enviado()).toBe("125");
  });
});

describe("NumberField: o separador", () => {
  const casos: [string, string, number][] = [
    ["1.5", "1,5", 1.5],
    ["1,5", "1,5", 1.5],
    ["1.250", "1.250,0", 1250],
    ["1.250,5", "1.250,5", 1250.5],
  ];
  it.each(casos)("com passo 0,5, digitar %s é %s", async (texto, tela, valor) => {
    const mudou = numero({ step: 0.5 });
    await digitar(texto);
    await pessoa.tab();
    expect(campo()).toHaveValue(tela);
    expect(mudou).toHaveBeenLastCalledWith(valor);
  });
  it.each(casos)("com passo 0,5, colar %s sobre outro valor é %s", async (texto, tela, valor) => {
    const mudou = numero({ step: 0.5, defaultValue: 1250 });
    await colar(texto);
    await pessoa.tab();
    expect(campo()).toHaveValue(tela);
    if (valor !== 1250) expect(mudou).toHaveBeenLastCalledWith(valor);
  });
  it.each([["12,5", 13], ["12.5", 13], ["12,50", 13], ["12,4", 12], ["1.250", 1250], ["1.250,00", 1250]] as const)("inteiro: %s vira %i, e nunca junta os números", async (texto, valor) => {
    const mudou = numero();
    await digitar(texto);
    await pessoa.tab();
    expect(mudou).toHaveBeenLastCalledWith(valor);
    expect(Math.max(...mudou.mock.calls.map(c => c[0] as number))).toBe(valor);
    await colar("7");
    await colar(texto);
    await pessoa.tab();
    expect(mudou).toHaveBeenLastCalledWith(valor);
    expect(Math.max(...mudou.mock.calls.map(c => c[0] as number))).toBe(valor);
  });
  it("apagar em 1.250 é 125, e não 1,25", async () => {
    const mudou = numero({ defaultValue: 1250 });
    aoFim();
    await pessoa.keyboard("{Backspace}");
    await pessoa.tab();
    expect(campo()).toHaveValue("125");
    expect(mudou).toHaveBeenLastCalledWith(125);
  });
  it("três casas no passo: 1.250 digitado é 1,250", async () => {
    const mudou = numero({ step: 0.001 });
    await digitar("1.250");
    await pessoa.tab();
    expect(mudou).toHaveBeenLastCalledWith(1.25);
    await colar("1,375");
    await pessoa.tab();
    expect(mudou).toHaveBeenLastCalledWith(1.375);
  });
  it("com negativos, digitado e colado", async () => {
    const mudou = numero({ step: 0.5, min: -100 });
    await digitar("-1.5");
    expect(mudou).toHaveBeenLastCalledWith(-1.5);
    await colar("-2.5");
    expect(mudou).toHaveBeenLastCalledWith(-2.5);
  });
  it("a tecla ignorada não leva o cursor, e colar o que não é número não apaga o campo", async () => {
    numero({ step: 0.5, defaultValue: 12.5 });
    campo().focus();
    campo().setSelectionRange(1, 1);
    await pessoa.keyboard(".");
    expect(campo()).toHaveValue("12,5");
    expect(campo().selectionStart).toBe(1);
    await colar("abc");
    expect(campo()).toHaveValue("12,5");
  });
  it("controlado por quem usa", async () => {
    const Tela = () => { const [n, setN] = useState(3); return <><NumberField label="N" step={0.5} value={n} onValueChange={setN} /><output>{n}</output></>; };
    render(<Tela />);
    await digitar("1.5");
    expect(document.querySelector("output")).toHaveTextContent("1.5");
  });
});

describe("milhar em todo número da mesma frase", () => {
  it("BillingPrice: o preço riscado tem ponto como o preço", () => {
    const { container, rerender } = render(<BillingPrice amount={1200} was={1500} currency="R$" />);
    expect(container.querySelector("del")).toHaveTextContent("R$ 1.500");
    rerender(<BillingPrice amount={1200.5} was={1500.5} decimals={2} currency="R$" />);
    expect(container.querySelector("del")).toHaveTextContent("R$ 1.500,50");
  });
  it("UsageMeter: limite, livre e o texto do leitor de tela", () => {
    const { container } = render(<UsageMeter label="Mensagens" limit={20000} decimals={0} unit="msgs" segments={[{ id: "a", label: "Enviadas", value: 12500 }]} />);
    const tudo = container.textContent + [...container.querySelectorAll("[aria-label]")].map(e => e.getAttribute("aria-label")).join(" ");
    expect(tudo).toContain("20.000 msgs");
    expect(tudo).toContain("7.500 msgs");
    expect(tudo).not.toMatch(/(?:20000|7500|12500) msgs/);
  });
});
