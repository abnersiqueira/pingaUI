import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ComparisonTable, ContactSection, CtaSection, FaqSection, LoginCentered, PageHeader, PlanComparison, SiteFooter, StatsBand } from "../src";

const p = userEvent.setup();
afterEach(() => { vi.useRealTimers(); });
const botao = (name: string | RegExp) => screen.getByRole("button", { name });

describe("FaqSection", () => {
  const items = [{ question: "Como instalo?", answer: "Pelo pacote." }, { question: "É grátis?", answer: "É, com licença aberta." }];
  it("abre uma por vez, ou várias com `multiple`", async () => {
    const { rerender } = render(<FaqSection key="a" items={items} />);
    await p.click(botao("É grátis?"));
    expect(botao("Como instalo?")).toHaveAttribute("aria-expanded", "false");
    rerender(<FaqSection key="b" items={items} multiple />);
    await p.click(botao("É grátis?"));
    expect(botao("Como instalo?")).toHaveAttribute("aria-expanded", "true");
  });
  it("a busca acha sem acento, também na resposta, e se limpa", async () => {
    render(<FaqSection variant="search" items={items} contact={null} defaultValue={[]} />);
    await p.type(screen.getByRole("searchbox"), "licenca");
    expect(screen.getByRole("status")).toHaveTextContent("1 resposta");
    await p.type(screen.getByRole("searchbox"), "xyz");
    await p.click(screen.getByText("Limpar busca"));
    expect(screen.getByRole("searchbox")).toHaveFocus();
    expect(screen.getByRole("status")).toHaveTextContent("2 perguntas");
  });
});

describe("SiteFooter", () => {
  it("confere o e-mail, mostra a falha do sistema e deixa tentar de novo", async () => {
    const inscrever = vi.fn().mockRejectedValueOnce(new Error("Já inscrito")).mockResolvedValue(undefined);
    render(<SiteFooter newsletter={{ onSubscribe: inscrever }} />);
    const campo = screen.getByRole("textbox", { name: "E-mail" });
    await p.type(campo, "ana{Enter}");
    expect(campo).toBeInvalid();
    expect(inscrever).not.toHaveBeenCalled();
    await p.type(campo, "@a.com{Enter}");
    expect(await screen.findByText("Já inscrito")).toBeInTheDocument();
    await p.click(botao("Inscrever"));
    expect(await screen.findByText("Confirme em ana@a.com")).toBeInTheDocument();
  });
});

describe("ContactSection", () => {
  it("leva o foco ao primeiro erro e, na falha, guarda o que foi escrito", async () => {
    const enviar = vi.fn().mockRejectedValue(new Error("Sem rede"));
    render(<ContactSection onSubmit={enviar} />);
    const form = document.querySelector("form")!, campo = (n: string) => form.querySelector<HTMLInputElement>(`[name="${n}"]`)!;
    fireEvent.submit(form);
    expect(campo("name")).toHaveFocus();
    await p.type(campo("name"), "Ana"); await p.type(campo("email"), "a@a.com"); await p.type(campo("message"), "Oi");
    fireEvent.submit(form);
    expect(await screen.findByText("Sem rede")).toBeInTheDocument();
    expect(enviar).toHaveBeenCalledWith(expect.objectContaining({ name: "Ana", email: "a@a.com", message: "Oi" }));
    expect(campo("message")).toHaveValue("Oi");
  });
});

describe("LoginCentered", () => {
  it("recusa o código errado e entra com o certo", async () => {
    vi.useFakeTimers();
    const entrou = vi.fn();
    render(<LoginCentered demoCode="111222" onSignIn={entrou} />);
    fireEvent.click(botao("Usar e-mail"));
    fireEvent.change(screen.getByLabelText("E-mail"), { target: { value: "a@a.com" } });
    fireEvent.click(botao("Enviar código"));
    act(() => void vi.advanceTimersByTime(1000));
    const digitar = (v: string) => { fireEvent.change(document.querySelector("form input")!, { target: { value: v } }); act(() => void vi.advanceTimersByTime(1000)); };
    digitar("999999");
    expect(screen.getByText(/Código errado/)).toBeInTheDocument();
    digitar("111222");
    expect(entrou).toHaveBeenCalledExactlyOnceWith("a@a.com", "Código por e-mail", "sign-in");
  });
});

describe("ComparisonTable", () => {
  const columns = [{ id: "a", name: "Nosso", highlight: true }, { id: "b", name: "Outro" }];
  const sections = [{ id: "s", title: "Geral", rows: [{ id: "1", feature: "Igual", values: { a: true, b: true } }, { id: "2", feature: "Muda", values: { a: true, b: { value: "partial" as const, note: "À parte" } } }] }, { id: "t", title: "Só iguais", rows: [{ id: "3", feature: "Também", values: { a: "Sim", b: "Sim" } }] }];
  it("esconde as linhas iguais e as partes que ficam vazias", async () => {
    const mudou = vi.fn();
    render(<ComparisonTable columns={columns} sections={sections} onDifferencesOnlyChange={mudou} />);
    expect(screen.getByRole("row", { name: /Muda/ })).toHaveTextContent("ParcialÀ parte");
    await p.click(screen.getByRole("switch", { name: "Só diferenças" }));
    expect(mudou).toHaveBeenCalledExactlyOnceWith(true);
    expect(screen.queryByText("Igual")).toBeNull();
    expect(screen.queryByText("Só iguais")).toBeNull();
    expect(screen.getByText("Muda")).toBeInTheDocument();
  });
});

describe("CtaSection", () => {
  it("sem ação, o botão confirma e volta; a faixa se dispensa", async () => {
    vi.useFakeTimers();
    const saiu = vi.fn();
    render(<><CtaSection secondaryAction={null} primaryAction={{ label: "Ir", confirmedLabel: "Foi" }} /><CtaSection variant="banner" onDismiss={saiu} /></>);
    fireEvent.click(botao("Ir"));
    expect(screen.getByRole("button", { name: /Foi/ })).toBeInTheDocument();
    act(() => void vi.advanceTimersByTime(2500));
    expect(botao("Ir")).toBeInTheDocument();
    fireEvent.click(botao("Dispensar"));
    expect(saiu).toHaveBeenCalledOnce();
  });
});

describe("StatsBand", () => {
  it("escreve curto no idioma e só para no Tab o que tem contexto", () => {
    render(<StatsBand stats={[{ value: 2_300_000, notation: "compact", label: "Conversas", context: "Era 1 mi" }, { value: 5, suffix: "x", label: "Vezes" }]} />);
    expect(screen.getByText("Conversas").parentElement).toHaveTextContent(/2,3\s*mi/);
    expect(screen.getByText("Conversas").parentElement).toHaveAttribute("tabindex", "0");
    expect(screen.getByText("Vezes").parentElement).not.toHaveAttribute("tabindex");
  });
});

describe("PlanComparison e PageHeader", () => {
  it("o plano escolhido fica marcado, e o anual muda o preço", async () => {
    render(<PlanComparison />);
    await p.click(botao("Escolher Empresa"));
    expect(botao("Selecionado")).toHaveAttribute("aria-pressed", "true");
    const antes = screen.getByRole("columnheader", { name: "Plano Equipe" }).textContent;
    await p.click(screen.getByText("Anual"));
    await waitFor(() => expect(screen.getByRole("columnheader", { name: "Plano Equipe" }).textContent).not.toBe(antes));
  });
  it("a tarefa nova aparece na aba e soma na conta", async () => {
    render(<PageHeader />);
    await p.click(botao("Nova tarefa"));
    expect(screen.getByRole("tab", { name: /Tarefas/ })).toHaveTextContent("10");
    expect(within(await screen.findByRole("tabpanel", { name: /Tarefas/ })).getByText("Nova tarefa 1")).toBeInTheDocument();
  });
});
