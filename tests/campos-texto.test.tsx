import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { expect, it, vi } from "vitest";
import { createPasswordRules, Dialog, estimateStrength, ExpandingSearch, FormField, InlineEdit, NumberField, OtpInput, PasswordField, SearchField, TagInput, useFormField } from "../src";
import { acharTrecho } from "../src/pecas/busca";

const pessoa = userEvent.setup();

it("PasswordField mostra e esconde, com o nome do botão dizendo o que ele fará", async () => {
  render(<PasswordField label="Senha" description="Só sua" />);
  const campo = screen.getByLabelText("Senha");
  expect(campo).toHaveAttribute("type", "password");
  expect(campo).toHaveAccessibleDescription("Só sua");
  await pessoa.click(screen.getByRole("button", { name: "Mostrar senha" }));
  expect(campo).toHaveAttribute("type", "text");
  expect(screen.getByRole("button", { name: "Ocultar senha" })).toBeInTheDocument();
});

it("força da senha: curta fica no 1, só cumprir tudo chega ao 4, e acento não é símbolo", () => {
  const nivel = (s: string) => estimateStrength(s).level;
  expect(["", "Aa1!", "abcdefgh", "Abcdefg1", "Abcdefghijk1", "Abcdefghijk1!"].map(nivel)).toEqual([0, 1, 1, 2, 3, 4]);
  expect(estimateStrength("Aa1!").short).toBe(true);
  const [tamanho, , , simbolo] = createPasswordRules({ minLength: 1 });
  expect(tamanho!.label).toBe("No mínimo 1 caractere");
  expect(simbolo!.test("ação é")).toBe(false);
  expect(createPasswordRules({ minLength: 3 })[0]!.remaining!("😀")).toBe(2);
});

it("FormField: passar do limite marca erro sem cortar, e um controle próprio recebe os ids", async () => {
  const Meu = () => { const c = useFormField(); return <output data-c={c?.["aria-describedby"]}>{c?.id}</output>; };
  const { rerender } = render(<FormField label="Assunto" hint="Curto" maxLength={3} required><input defaultValue="ab" /></FormField>);
  const campo = screen.getByLabelText("Assunto");
  expect(campo).toBeRequired();
  expect(campo).toHaveAccessibleDescription("Curto 2 de 3 caracteres");
  await pessoa.type(campo, "cd");
  expect(campo).toHaveValue("abcd");
  expect(campo).toBeInvalid();
  expect(screen.getByText("1 caractere acima do limite")).toBeInTheDocument();
  rerender(<FormField label="Assunto" id="x" error="Falta"><Meu /></FormField>);
  expect(screen.getByText("x")).toHaveAttribute("data-c", "x-message");
});

it("NumberField: o limite aparece e é anunciado; segurar o botão repete sem contar o clique final", async () => {
  const mudou = vi.fn();
  render(<NumberField label="Vagas" defaultValue={12} min={1} max={14} suffix={n => n === 1 ? " vaga" : " vagas"} onValueChange={mudou} />);
  const campo = screen.getByRole("spinbutton");
  campo.focus();
  await pessoa.keyboard("{ArrowUp}{ArrowUp}{ArrowUp}");
  expect(screen.getByText("Máx. 14 vagas")).toBeInTheDocument();
  expect(screen.getByText("14 vagas, máximo")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Aumentar Vagas" })).toHaveAttribute("aria-disabled", "true");
  await pessoa.keyboard("{Shift>}{ArrowDown}{/Shift}{Home}");
  expect(mudou.mock.calls.flat()).toEqual([13, 14, 4, 1]);
  vi.useFakeTimers();
  const mais = screen.getByRole("button", { name: "Aumentar Vagas" });
  fireEvent.pointerDown(mais, { button: 0 });
  for (const ms of [410, 130]) act(() => { vi.advanceTimersByTime(ms); });
  fireEvent.pointerUp(mais);
  fireEvent.click(mais);
  vi.useRealTimers();
  expect(campo).toHaveAttribute("aria-valuenow", "3");
});

it("OtpInput: só números, cola com traço, troca a casa escolhida e apaga para trás", async () => {
  const Tela = () => { const [v, setV] = useState(""); return <OtpInput label="Código" length={4} value={v} onChange={setV} />; };
  render(<Tela />);
  const campo = screen.getByRole<HTMLInputElement>("textbox", { name: "Código" });
  await pessoa.click(campo);
  await pessoa.keyboard("1a2");
  expect(campo).toHaveValue("12");
  await pessoa.keyboard("{Backspace}");
  expect(campo).toHaveValue("1");
  await pessoa.paste("98-7");
  expect(campo).toHaveValue("1987");
  await pessoa.keyboard("{ArrowLeft}5");
  expect(campo).toHaveValue("1957");
});

it("TagInput: vírgula e colar separam, a repetida não entra, e o primeiro Backspace só marca", async () => {
  const mudou = vi.fn();
  render(<TagInput label="Etiquetas" defaultValue={["cliente"]} onValueChange={mudou} />);
  const campo = screen.getByLabelText("Etiquetas");
  await pessoa.click(campo);
  await pessoa.keyboard("urgente,");
  await pessoa.paste("vip; novo\nCLIENTE");
  expect(mudou).toHaveBeenLastCalledWith(["cliente", "urgente", "vip", "novo"]);
  expect(screen.getByText("cliente já foi adicionada")).toBeInTheDocument();
  mudou.mockClear();
  await pessoa.keyboard("{Backspace}");
  expect(mudou).not.toHaveBeenCalled();
  await pessoa.keyboard("{Backspace}");
  expect(mudou).toHaveBeenLastCalledWith(["cliente", "urgente", "vip"]);
});

it("InlineEdit: recusa com motivo, mantém a edição na falha, e o Esc não fecha a janela em volta", async () => {
  const salvar = vi.fn().mockRejectedValueOnce(new Error("Sem conexão.")).mockResolvedValue(undefined), fechou = vi.fn();
  render(<Dialog open title="Funil" onOpenChange={fechou}><InlineEdit label="Nome" value="Vendas" onSave={salvar} validate={v => v ? null : "Informe um nome"} /></Dialog>);
  await pessoa.click(screen.getByRole("button", { name: "Nome: Vendas" }));
  const campo = () => screen.getByRole("textbox", { name: "Nome" });
  await pessoa.clear(campo());
  await pessoa.keyboard("{Enter}");
  expect(screen.getByRole("alert")).toHaveTextContent("Informe um nome");
  expect(salvar).not.toHaveBeenCalled();
  await pessoa.keyboard("Suporte{Enter}");
  await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Sem conexão."));
  await pessoa.keyboard("{Escape}");
  expect(fechou).not.toHaveBeenCalled();
  expect(screen.getByRole("button", { name: "Nome: Vendas" })).toHaveFocus();
  await pessoa.keyboard("{Enter}Suporte{Enter}");
  await waitFor(() => expect(screen.getByRole("button", { name: "Nome: Suporte" })).toHaveFocus());
});

it("SearchField: limpar devolve o foco ao campo", async () => {
  const mudou = vi.fn();
  render(<SearchField label="Buscar" value="ana" onValueChange={mudou} />);
  await pessoa.click(screen.getByRole("button", { name: "Limpar busca" }));
  expect(mudou).toHaveBeenCalledWith("");
  expect(screen.getByRole("searchbox")).toHaveFocus();
});

it("ExpandingSearch: abre com foco, acha sem acento, escolhe e recolhe", async () => {
  const escolheu = vi.fn(), abriu = vi.fn(), items = [{ id: "1", title: "Conversas" }, { id: "2", title: "Relatórios", keywords: ["números"] }];
  render(<ExpandingSearch label="Buscar" items={items} onSelect={escolheu} onExpandedChange={abriu} />);
  await pessoa.click(screen.getByRole("button", { name: "Buscar" }));
  expect(screen.getByRole("combobox")).toHaveFocus();
  await pessoa.keyboard("numeros{Enter}");
  expect(escolheu).toHaveBeenCalledWith(items[1]);
  expect(abriu.mock.calls).toEqual([[true], [false]]);
  expect(screen.getByRole("button", { name: "Buscar" })).toHaveFocus();
});

it("acharTrecho: posições no texto original, com acento e letra que vira duas", () => {
  const trecho = (t: string, q: string) => { const r = acharTrecho(t, q); return r && t.slice(...r); };
  expect([trecho("Relatórios", "TORIO"), trecho("São João", "joao"), trecho("Avião e vias", "via"), trecho("abc", "z"), trecho("😀 Ação", "acao")]).toEqual(["tório", "João", "via", null, "Ação"]);
});
