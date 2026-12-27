import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { StrictMode, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { Controller, useForm } from "react-hook-form";
import { describe, expect, it, vi } from "vitest";
import { CpfField, MoneyField } from "../src";

const campo = () => screen.getByRole<HTMLInputElement>("textbox");
const form = () => document.querySelector("form")!;
const dados = (f = form()) => Object.fromEntries(new FormData(f));

describe("FormData", () => {
  it("leva o valor limpo", async () => {
    render(<form><CpfField label="CPF" name="cpf" defaultValue="52998224725" /><MoneyField label="V" name="valor" defaultValue={1500} /><MoneyField label="W" name="vazio" /><CpfField label="D" name="fora" disabled defaultValue="1" /></form>);
    expect(dados()).toEqual({ cpf: "52998224725", valor: "1500.00", vazio: "" });
  });
  it("arredonda igual à tela", () => {
    render(<form><MoneyField label="V" name="v" defaultValue={1.005} /></form>);
    expect([campo().value, dados()]).toEqual(["1,01", { v: "1.01" }]);
  });
  it("form=\"id\" fora do formulário vai no certo", () => {
    render(<><form id="a" /><form id="b" /><CpfField label="CPF" name="cpf" form="b" defaultValue="12" /></>);
    expect(dados(document.querySelector<HTMLFormElement>("#a")!)).toEqual({});
    expect(dados(document.querySelector<HTMLFormElement>("#b")!)).toEqual({ cpf: "12" });
  });
});

describe("antes do JavaScript", () => {
  it("o nome fica no campo visível, e depois no escondido", () => {
    const html = renderToString(<CpfField label="CPF" name="cpf" />);
    expect(html).toContain('name="cpf"');
    expect(html).not.toContain("hidden\"");
    const { container } = render(<CpfField label="CPF" name="cpf" />);
    expect([...container.querySelectorAll("[name]")].map(n => n.getAttribute("type"))).toEqual(["hidden"]);
  });
  it.each([["normal", (n: React.ReactNode) => n], ["StrictMode", (n: React.ReactNode) => <StrictMode>{n}</StrictMode>]])("o que já estava escrito vale como mudança da pessoa (%s)", async (_n, em) => {
    const mudou = vi.fn(), tela = em(<form><CpfField label="CPF" name="cpf" onValueChange={mudou} /></form>);
    const div = document.body.appendChild(document.createElement("div"));
    div.innerHTML = renderToString(tela);
    div.querySelector("input")!.value = "52998224725";
    const raiz = await act(async () => hydrateRoot(div, tela));
    expect(campo()).toHaveValue("529.982.247-25");
    expect(mudou).toHaveBeenCalledExactlyOnceWith("52998224725", { formatted: "529.982.247-25", valid: true });
    expect(dados()).toEqual({ cpf: "52998224725" });
    await act(async () => raiz.unmount());
    div.remove();
  });
});

describe("reset", () => {
  it("volta ao valor inicial mais recente e fecha a mensagem", async () => {
    const { rerender } = render(<form><CpfField label="CPF" name="cpf" defaultValue="1" /></form>);
    rerender(<form><CpfField label="CPF" name="cpf" defaultValue="52998224725" /></form>);
    await userEvent.clear(campo()); await userEvent.type(campo(), "12"); await userEvent.tab();
    expect(campo()).toHaveAttribute("aria-invalid", "true");
    await act(async () => form().reset());
    expect(campo()).toHaveValue("529.982.247-25");
    expect(campo()).not.toHaveAttribute("aria-invalid");
    expect(dados()).toEqual({ cpf: "52998224725" });
  });
  it("cancelado, ou de outro formulário, não muda nada", async () => {
    render(<><form onReset={e => e.preventDefault()}><CpfField label="CPF" name="cpf" /></form><form id="outro" /></>);
    await userEvent.type(campo(), "12");
    await act(async () => { form().reset(); document.querySelector<HTMLFormElement>("#outro")!.reset(); });
    expect(campo()).toHaveValue("12");
    expect(dados()).toEqual({ cpf: "12" });
  });
  it("controlado, o valor é do pai, e só a mensagem fecha", async () => {
    function Pai() { const [v, setV] = useState(""); return <form><CpfField label="CPF" value={v} onValueChange={setV} /></form>; }
    render(<Pai />);
    await userEvent.type(campo(), "12"); await userEvent.tab();
    await act(async () => form().reset());
    expect(campo()).toHaveValue("12");
    expect(campo()).not.toHaveAttribute("aria-invalid");
  });
  it.runIf("useActionState" in React)("a ação do React 19 que devolve o enviado mantém a tela", async () => {
    function Tela() {
      const [enviado, acao] = React.useActionState(async (_: string, f: FormData) => String(f.get("cpf")), "");
      return <form action={acao}><CpfField label="CPF" name="cpf" defaultValue={enviado} /><button>Enviar</button></form>;
    }
    render(<Tela />);
    await userEvent.type(campo(), "52998224725");
    await userEvent.click(screen.getByRole("button"));
    await act(async () => {});
    expect(campo()).toHaveValue("529.982.247-25");
    expect(dados()).toEqual({ cpf: "52998224725" });
  });
});

describe("react-hook-form", () => {
  function Tela({ enviar }: { enviar: (v: { cpf?: string }) => void }) {
    const { control, handleSubmit, reset, setValue } = useForm<{ cpf?: string }>();
    return (
      <form onSubmit={handleSubmit(enviar)}>
        <Controller name="cpf" control={control} rules={{ required: "Escreva o CPF" }} render={({ field: { onChange, ...field }, fieldState }) => <CpfField label="CPF" {...field} onValueChange={onChange} error={fieldState.error?.message} />} />
        <button>Enviar</button>
        <button type="button" onClick={() => reset()}>Limpar</button>
        <button type="button" onClick={() => setValue("cpf", "52998224725")}>Preencher</button>
      </form>
    );
  }
  const clicar = (name: string) => userEvent.click(screen.getByRole("button", { name }));
  it("envia limpo, foca o erro, limpa e preenche", async () => {
    const enviar = vi.fn();
    render(<Tela enviar={enviar} />);
    await clicar("Enviar");
    expect(campo()).toHaveFocus();
    expect(campo()).toHaveAccessibleDescription("Escreva o CPF");
    await userEvent.type(campo(), "12345678909");
    await clicar("Enviar");
    expect(enviar).toHaveBeenCalledWith({ cpf: "12345678909" }, expect.anything());
    await clicar("Limpar");
    expect(campo()).toHaveValue("");
    expect(dados()).toEqual({ cpf: "" });
    await userEvent.type(campo(), "12");
    expect(campo()).toHaveValue("12");
    await clicar("Preencher");
    expect(campo()).toHaveValue("529.982.247-25");
  });
});

it("no StrictMode, cada tecla avisa uma vez", async () => {
  const mudou = vi.fn();
  render(<StrictMode><CpfField label="CPF" onValueChange={mudou} /></StrictMode>);
  await userEvent.type(campo(), "123");
  expect(mudou.mock.calls.map(c => c[0])).toEqual(["1", "12", "123"]);
  fireEvent.blur(campo());
  expect(mudou).toHaveBeenCalledTimes(3);
});
