import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { CepField, CnpjField, CpfField, MoneyField, PhoneField, type CpfFieldProps } from "../src";

const campo = () => screen.getByRole<HTMLInputElement>("textbox");
const caixa = () => campo().parentElement!;
const MENSAGEM = "CPF inválido. Confira os números.";

describe("CpfField", () => {
  it("avisa o valor limpo a cada mudança, e mostrar um valor não avisa nada", async () => {
    const mudou = vi.fn();
    const { rerender } = render(<CpfField label="CPF" onValueChange={mudou} />);
    await userEvent.type(campo(), "12345678909");
    expect(mudou).toHaveBeenCalledTimes(11);
    expect(mudou).toHaveBeenLastCalledWith("12345678909", { formatted: "123.456.789-09", valid: true });
    expect(campo()).toHaveValue("123.456.789-09");
    mudou.mockClear();
    rerender(<CpfField label="CPF" key="2" value="529.982.247-25" onValueChange={mudou} />);
    expect(campo()).toHaveValue("529.982.247-25");
    rerender(<CpfField label="CPF" key="2" value="12345678909" onValueChange={mudou} />);
    expect(campo()).toHaveValue("123.456.789-09");
    expect(mudou).not.toHaveBeenCalled();
  });

  it("o pai decide: ignorar mantém a tela, e trocar o valor vence", async () => {
    const { rerender } = render(<CpfField label="CPF" value="123" onValueChange={() => {}} />);
    await userEvent.type(campo(), "4");
    expect(campo()).toHaveValue("123");
    function Pai() {
      const [v, setV] = useState("");
      return <CpfField label="CPF" value={v} onValueChange={novo => setV(novo.replace("9", "1"))} />;
    }
    rerender(<Pai key="pai" />);
    await userEvent.type(campo(), "9999");
    expect(campo()).toHaveValue("111.1");
  });

  it.each([null, undefined])("de um valor para %s, a tela esvazia", vazio => {
    const { rerender } = render(<CpfField label="CPF" value="52998224725" />);
    rerender(<CpfField label="CPF" value={vazio} />);
    expect(campo()).toHaveValue("");
  });

  it("trocar o registro com o campo em foco mostra o novo e fecha a mensagem", async () => {
    const { rerender } = render(<CpfField label="CPF" value="12" />);
    await userEvent.click(campo());
    await userEvent.tab();
    expect(campo()).toHaveAccessibleDescription(MENSAGEM);
    await userEvent.click(campo());
    rerender(<CpfField label="CPF" value="34" />);
    expect(campo()).toHaveValue("34");
    expect(campo()).not.toHaveAttribute("aria-invalid");
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("avisa tarde e perdoa cedo", async () => {
    render(<CpfField label="CPF" />);
    await userEvent.tab(); await userEvent.tab();
    expect(campo()).not.toHaveAttribute("aria-invalid");
    await userEvent.type(campo(), "12");
    expect(campo()).not.toHaveAttribute("aria-invalid");
    await userEvent.tab();
    expect(campo()).toHaveAttribute("aria-invalid", "true");
    expect(campo()).toHaveAccessibleDescription(MENSAGEM);
    expect(screen.getByRole("status")).toHaveTextContent(MENSAGEM);
    await userEvent.type(campo(), "3");
    expect(campo()).toHaveAttribute("aria-invalid", "true");
    await userEvent.type(campo(), "45678909");
    expect(campo()).not.toHaveAttribute("aria-invalid");
    await userEvent.type(campo(), "{Backspace}");
    expect(campo()).not.toHaveAttribute("aria-invalid");
    await userEvent.tab();
    expect(campo()).toHaveAttribute("aria-invalid", "true");
    await userEvent.clear(campo());
    expect(campo()).not.toHaveAttribute("aria-invalid");
  });

  it("quem sai apertando o ponteiro só vê a mensagem depois de soltar", async () => {
    render(<><CpfField label="CPF" /><button>Salvar</button></>);
    const user = userEvent.setup();
    await user.type(campo(), "12");
    await user.pointer({ keys: "[MouseLeft>]", target: screen.getByRole("button") });
    expect(campo()).not.toHaveAttribute("aria-invalid");
    await user.pointer("[/MouseLeft]");
    await vi.waitFor(() => expect(campo()).toHaveAttribute("aria-invalid", "true"));
  });

  it("o erro do sistema vence, e invalidMessage={false} desliga só o aviso", async () => {
    const mudou = vi.fn();
    const { rerender } = render(<CpfField label="CPF" defaultValue="12" error="Já cadastrado" />);
    await userEvent.click(campo()); await userEvent.tab();
    expect(campo()).toHaveAccessibleDescription("Já cadastrado");
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    rerender(<CpfField label="CPF" key="2" invalidMessage={false} onValueChange={mudou} />);
    await userEvent.type(campo(), "12"); await userEvent.tab();
    expect(campo()).not.toHaveAttribute("aria-invalid");
    expect(mudou).toHaveBeenLastCalledWith("12", { formatted: "12", valid: false });
  });

  it("o visto aparece quando os dígitos conferem, menos com erro ou carregando", () => {
    const { rerender } = render(<CpfField label="CPF" value="52998224725" />);
    const visto = () => caixa().querySelector("[data-ok]") !== null;
    expect(visto()).toBe(true);
    rerender(<CpfField label="CPF" value="52998224725" error="x" />); expect(visto()).toBe(false);
    rerender(<CpfField label="CPF" value="52998224725" loading />); expect(visto()).toBe(false);
    rerender(<CpfField label="CPF" value="52998224724" />); expect(visto()).toBe(false);
    rerender(<CnpjField label="x" key="cnpj" value="12ABC34501DE35" />); expect(visto()).toBe(true);
    rerender(<CepField label="x" key="cep" value="01310100" />); expect(visto()).toBe(false);
  });

  it("carregando, marca a espera e avisa o leitor de tela", () => {
    const { rerender } = render(<CepField label="CEP" loading />);
    expect(campo()).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("status")).toHaveTextContent("Consultando…");
    rerender(<CepField label="CEP" loading loadingLabel="Buscando endereço…" />);
    expect(screen.getByRole("status")).toHaveTextContent("Buscando endereço…");
    rerender(<CepField label="CEP" />);
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    expect(campo()).not.toHaveAttribute("aria-busy");
  });

  it("só leitura: a mensagem própria não abre, e o erro do sistema aparece", async () => {
    const { rerender } = render(<CpfField label="CPF" readOnly defaultValue="12" />);
    await userEvent.click(campo()); await userEvent.tab();
    expect(campo()).not.toHaveAttribute("aria-invalid");
    rerender(<CpfField label="CPF" readOnly defaultValue="12" error="Confira" />);
    expect(campo()).toHaveAccessibleDescription("Confira");
  });

  it("durante a composição o texto fica como está, e o ajuste entra no fim", () => {
    const mudou = vi.fn();
    render(<CnpjField label="CNPJ" onValueChange={mudou} />);
    const compor = (value: string) => fireEvent(campo(), (() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(campo(), value);
      return new InputEvent("input", { bubbles: true, isComposing: true, inputType: "insertCompositionText" });
    })());
    fireEvent.compositionStart(campo());
    compor("12a"); compor("12ab");
    expect(campo()).toHaveValue("12ab");
    expect(mudou).toHaveBeenLastCalledWith("12AB", { formatted: "12.AB", valid: false });
    fireEvent.compositionEnd(campo());
    expect(campo()).toHaveValue("12.AB");
    expect(mudou).toHaveBeenCalledTimes(2);
  });

  it("autopreencher sem inputType troca o campo inteiro", () => {
    const mudou = vi.fn();
    render(<CpfField label="CPF" defaultValue="5" onValueChange={mudou} />);
    fireEvent.input(campo(), { target: { value: "529.982.247-25" } });
    expect(mudou).toHaveBeenCalledExactlyOnceWith("52998224725", { formatted: "529.982.247-25", valid: true });
  });

  it("tecla recusada ou ignorada não muda o texto nem o cursor", async () => {
    const mudou = vi.fn();
    render(<CpfField label="CPF" defaultValue="52998224725" onValueChange={mudou} />);
    await userEvent.type(campo(), "7x.", { initialSelectionStart: 5, initialSelectionEnd: 5 });
    expect(campo()).toHaveValue("529.982.247-25");
    expect(campo().selectionStart).toBe(5);
    expect(mudou).not.toHaveBeenCalled();
  });

  it("repassa ref, eventos e atributos", async () => {
    const ref = createRef<HTMLInputElement>(), entrou = vi.fn(), saiu = vi.fn();
    const { rerender } = render(<CpfField label="CPF" ref={ref} onFocus={entrou} onBlur={saiu} help="Só números" />);
    expect(ref.current).toBe(campo());
    await userEvent.click(campo()); await userEvent.tab();
    expect([entrou.mock.calls.length, saiu.mock.calls.length]).toEqual([1, 1]);
    expect(campo()).toHaveAttribute("inputmode", "numeric");
    expect(campo()).toHaveAttribute("placeholder", "000.000.000-00");
    expect(campo()).toHaveAccessibleDescription("Só números");
    rerender(<CpfField label="CPF" inputMode="text" placeholder="CPF" />);
    expect(campo()).toHaveAttribute("inputmode", "text");
    expect(campo()).toHaveAttribute("placeholder", "CPF");
    rerender(<CepField label="CEP" />);
    expect(campo()).toHaveAttribute("inputmode", "numeric");
    rerender(<CnpjField label="CNPJ" />);
    for (const [nome, valor] of [["inputmode", "text"], ["autocapitalize", "characters"], ["autocorrect", "off"], ["spellcheck", "false"]]) expect(campo()).toHaveAttribute(nome!, valor!);
  });

  it("desmontar com a mensagem a caminho não quebra", async () => {
    const { unmount } = render(<CpfField label="CPF" defaultValue="12" />);
    fireEvent.pointerDown(document.body);
    fireEvent.blur(campo());
    unmount();
    fireEvent.pointerUp(document.body);
    await act(() => new Promise(r => requestAnimationFrame(r)));
  });
});

describe("PhoneField", () => {
  it("é um campo de telefone", () => {
    render(<PhoneField label="Telefone" />);
    expect(campo()).toHaveAttribute("type", "tel");
    expect(campo()).toHaveAttribute("autocomplete", "tel");
    expect(campo()).toHaveAttribute("placeholder", "(11) 90000-0000");
  });
  it("autopreencher com +55 dá o valor certo, e o +55 digitado sai ao deixar o campo", async () => {
    const mudou = vi.fn();
    render(<PhoneField label="Telefone" onValueChange={mudou} />);
    fireEvent.input(campo(), { target: { value: "+55 11 98765-4321" } });
    expect(mudou).toHaveBeenLastCalledWith("5511987654321", { formatted: "(11) 98765-4321", valid: true });
    await userEvent.clear(campo());
    await userEvent.type(campo(), "+5511987654321");
    expect(campo()).toHaveValue("+55 (11) 98765-4321");
    await userEvent.tab();
    expect(campo()).toHaveValue("(11) 98765-4321");
    await userEvent.clear(campo());
    mudou.mockClear();
    await userEvent.type(campo(), "+"); await userEvent.tab();
    expect(campo()).toHaveValue("");
    expect(mudou).not.toHaveBeenCalled();
  });
  it("celular de 8 números vindo do sistema vale; mexido pela pessoa, avisa", async () => {
    render(<PhoneField label="Telefone" defaultValue="551187654321" />);
    await userEvent.click(campo()); await userEvent.tab();
    expect(campo()).toHaveValue("(11) 8765-4321");
    expect(campo()).not.toHaveAttribute("aria-invalid");
    await userEvent.type(campo(), "{Backspace}1"); await userEvent.tab();
    expect(campo()).toHaveAccessibleDescription("Telefone inválido. Confira o DDD e o número.");
  });
});

describe("MoneyField", () => {
  it("avisa em reais e em centavos, e completa os centavos ao sair", async () => {
    const mudou = vi.fn();
    render(<MoneyField label="Valor" onValueChange={mudou} />);
    expect(campo()).toHaveAttribute("inputmode", "decimal");
    expect(campo()).toHaveAttribute("placeholder", "0,00");
    expect(campo()).toHaveAccessibleDescription("R$");
    await userEvent.type(campo(), "1500");
    expect(mudou).toHaveBeenLastCalledWith(1500, { formatted: "R$\u00a01.500,00", cents: 150000 });
    mudou.mockClear();
    await userEvent.tab();
    expect(campo()).toHaveValue("1.500,00");
    expect(mudou).not.toHaveBeenCalled();
    await userEvent.clear(campo());
    expect(mudou).toHaveBeenLastCalledWith(null, { formatted: "", cents: null });
    await userEvent.type(campo(), "0");
    expect(mudou).toHaveBeenLastCalledWith(0, { formatted: "R$\u00a00,00", cents: 0 });
  });
  it("controlado, o que se digita fica até sair", async () => {
    function Pai() { const [v, setV] = useState<number | null>(null); return <MoneyField label="Valor" value={v} onValueChange={setV} help="Por mês" />; }
    render(<Pai />);
    await userEvent.type(campo(), "1500.5");
    expect(campo()).toHaveValue("1.500.5");
    expect(campo()).toHaveAccessibleDescription("R$ Por mês");
    await userEvent.tab();
    expect(campo()).toHaveValue("1.500,50");
  });
});

// @ts-expect-error em R$ não há conferência própria
export const semMensagem = <MoneyField label="Valor" invalidMessage="x" />;

// Embrulhar precisa compilar.
interface MeuCpf extends CpfFieldProps { origem: string }
export const Embrulho = ({ origem, ...props }: MeuCpf) => <CpfField data-origem={origem} {...props} />;
