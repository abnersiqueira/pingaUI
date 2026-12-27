import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BarChart, Citation, DateRangePicker, FileDropzone, PingaImage, PingaLink, PingaProvider, LineChart, OnboardingChecklist, SignupForm, Sources, TreeTable, WaveText, type DateRange, type WaveTextHandle } from "../src";

// O jsdom não tem.
vi.stubGlobal("IntersectionObserver", class { observe() {} unobserve() {} disconnect() {} });

describe("ref dos componentes", () => {
  it("chega ao elemento, ao play do WaveText e a quem o app põe no lugar do link", () => {
    const linha = createRef<HTMLElement>(), tabela = createRef<HTMLDivElement>(), onda = createRef<WaveTextHandle>(), link = createRef<HTMLAnchorElement>(), foto = createRef<HTMLImageElement>();
    render(<>
      <LineChart ref={linha} label="A" data={[]} series={[]} />
      <TreeTable<{ n: string }> ref={tabela} label="T" columns={[{ id: "n", header: "N", cell: d => d.n }]} rows={[]} />
      <WaveText ref={onda} text="oi" trigger="manual" />
      <PingaProvider><PingaLink ref={link} href="/a">a</PingaLink><PingaImage ref={foto} src="/a.png" alt="" /></PingaProvider>
    </>);
    expect(linha.current?.tagName).toBe("FIGURE");
    expect(tabela.current).toBeInstanceOf(HTMLElement);
    expect(onda.current?.play).toBeTypeOf("function");
    expect(link.current?.tagName).toBe("A");
    expect(foto.current?.tagName).toBe("IMG");
  });
});

describe("Citation", () => {
  it("apertar o botão do mouse não tira o foco do painel: no Safari, o painel fechava e reabria", () => {
    render(<Sources sources={[{ id: "a", title: "Manual" }] as never}><Citation sourceId="a" /></Sources>);
    expect(fireEvent.mouseDown(screen.getAllByRole("button")[0]!)).toBe(false);
  });
});

describe("BarChart: média de números quebrados", () => {
  const dados = (valores: number[]) => valores.map((value, i) => ({ key: String(i), label: `Dia ${i + 1}`, value }));
  const resumo = () => screen.getByRole("img").getAttribute("aria-label");
  it("porcentagem", () => {
    const { container } = render(<BarChart label="Conversão" period="Semana" data={dados([0.42, 0.38, 0.45])} formatValue={v => `${Math.round(v * 100)}%`} />);
    expect(resumo()).toContain("Média diária 42%");
    expect(container.textContent).toContain("Média 42%");
  });
  it("notas, com o formato padrão, e moeda sem casas a mais", () => {
    const { rerender } = render(<BarChart label="Nota" period="Semana" data={dados([4.3, 4.6, 4.2])} />);
    expect(resumo()).toContain("Média diária 4,4");
    rerender(<BarChart label="Venda" period="Semana" data={dados([10, 11, 11])} formatValue={v => `R$ ${v}`} />);
    expect(resumo()).toContain("Média diária R$ 11.");
  });
});

describe("DateRangePicker: limites e teclado", () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 11, 27, 10) }); });
  afterEach(() => { vi.useRealTimers(); });
  const dia = (d: number, m = 11, a = 2026) => new Date(a, m, d);
  const abrir = () => { const botao = screen.getByRole("button", { name: /^Período/ }); act(() => botao.focus()); fireEvent.click(botao); };
  const aplicar = () => fireEvent.click(screen.getByText("Aplicar"));
  const focado = () => (document.activeElement as HTMLElement).dataset.date;
  const texto = (r?: DateRange) => r && [r.start, r.end].map(d => `${d.getDate()}/${d.getMonth() + 1}`).join(" a ");

  it("com mínimo amanhã e sem valor, o foco entra no primeiro dia disponível, e as setas andam", () => {
    render(<DateRangePicker months={2} minDate={dia(28)} />);
    abrir();
    expect(focado()).toBe("2026-12-28");
    fireEvent.keyDown(document.activeElement!, { key: "ArrowRight" });
    expect(focado()).toBe("2026-12-29");
  });
  it("com mínimo daqui a três meses, abre no mês em que dá para escolher", () => {
    render(<DateRangePicker months={2} minDate={dia(10, 2, 2027)} />);
    abrir();
    expect(focado()).toBe("2027-03-10");
  });
  it("com um período que começa antes dos meses à vista, o foco entra no primeiro dia à vista", () => {
    render(<DateRangePicker months={2} defaultValue={{ start: dia(1, 0), end: dia(27) }} />);
    abrir();
    expect(focado()).toBe("2026-11-01");
  });
  it("o atalho é cortado nos limites, e o que fica todo fora não pode ser escolhido", () => {
    const mudou = vi.fn<(r: DateRange) => void>();
    render(<DateRangePicker months={2} minDate={dia(24)} maxDate={dia(26)} onChange={mudou} />);
    abrir();
    expect(screen.getByText("Hoje")).toBeDisabled();
    expect(screen.getByText("Mês passado")).toBeDisabled();
    expect(screen.getByText("Ontem")).toBeEnabled();
    fireEvent.click(screen.getByText("Últimos 30 dias"));
    aplicar();
    expect(texto(mudou.mock.calls[0]![0])).toBe("24/12 a 26/12");
  });
  it("as setas dos atalhos pulam os desabilitados", () => {
    render(<DateRangePicker months={2} minDate={dia(27)} />);
    abrir();
    act(() => screen.getByText("Hoje").focus());
    fireEvent.keyDown(document.activeElement!, { key: "ArrowDown" });
    expect(document.activeElement).toHaveTextContent("Últimos 7 dias");
  });
  it("pelo teclado, Aplicar grava o período que o resumo mostra", () => {
    const mudou = vi.fn<(r: DateRange) => void>();
    render(<DateRangePicker months={2} onChange={mudou} />);
    abrir();
    fireEvent.click(document.activeElement!);
    for (let i = 0; i < 3; i++) fireEvent.keyDown(document.activeElement!, { key: "ArrowRight" });
    aplicar();
    expect(texto(mudou.mock.calls[0]![0])).toBe("27/12 a 30/12");
  });
});

describe("a mensagem técnica do navegador não chega à pessoa", () => {
  const rede = () => Promise.reject(new TypeError("Failed to fetch"));
  const cadastrar = async () => {
    fireEvent.change(screen.getByLabelText("Nome completo"), { target: { value: "Ana Souza" } });
    fireEvent.change(screen.getByLabelText("E-mail de trabalho"), { target: { value: "ana@exemplo.com.br" } });
    fireEvent.change(document.querySelector("input[name=password]")!, { target: { value: "Senha-boa-123" } });
    await act(async () => { fireEvent.submit(document.querySelector("form")!); });
  };
  it("SignupForm", async () => {
    render(<SignupForm onSubmit={rede} />);
    await cadastrar();
    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível criar a conta. Tente de novo.");
  });
  it("SignupForm: a mensagem escrita pelo sistema continua", async () => {
    render(<SignupForm onSubmit={() => Promise.reject(new Error("Este e-mail já tem conta."))} />);
    await cadastrar();
    expect(await screen.findByRole("alert")).toHaveTextContent("Este e-mail já tem conta.");
  });
  it("OnboardingChecklist e FileDropzone", async () => {
    render(<OnboardingChecklist title="Comece aqui" steps={[{ id: "a", title: "WhatsApp", actionLabel: "Conectar", onAction: rede }]} />);
    await act(async () => { fireEvent.click(screen.getByText("Conectar")); });
    expect(document.body.textContent).toContain("Não funcionou. Tente de novo.");
    expect(document.body.textContent).not.toContain("Failed to fetch");
    const { container } = render(<FileDropzone label="Arquivos" onUpload={rede} />);
    await act(async () => { fireEvent.change(container.querySelector("input[type=file]")!, { target: { files: [new File(["a"], "a.txt")] } }); });
    expect(container.textContent).toContain("O envio falhou");
    expect(container.textContent).not.toContain("Failed to fetch");
  });

  it("SignupForm num sistema: links de verdade, sem texto de demonstração, e o cadastro feito não oferece recomeçar", async () => {
    const { rerender } = render(<SignupForm onSubmit={() => {}} termsHref="/termos" privacyHref="/privacidade" signInHref="/entrar" />);
    expect(screen.getByRole("region", { name: "Criar conta" })).toBeInTheDocument();
    for (const [nome, href] of [["Termos", "/termos"], ["Política de privacidade", "/privacidade"], ["Entrar", "/entrar"]] as const) expect(screen.getByRole("link", { name: nome })).toHaveAttribute("href", href);
    rerender(<SignupForm onSubmit={() => {}} />);
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.queryByRole("button", { name: /Termos|Política|Entrar/ })).toBeNull();
    expect(document.body.textContent).toContain("Ao criar a conta, você aceita os Termos e a Política de privacidade.");
    expect(document.body.textContent).not.toContain("Já tem conta?");
    await cadastrar();
    expect(await screen.findByRole("heading", { name: "Boas-vindas, Ana" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Recomeçar" })).toBeNull();
  });
  it("SignupForm sem ligação nenhuma continua demonstrando", async () => {
    render(<SignupForm />);
    await userEvent.click(screen.getByRole("button", { name: "Entrar" }));
    expect(document.body.textContent).toContain("O login abre no seu sistema");
  });
});
