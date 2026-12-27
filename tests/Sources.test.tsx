import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Fragment, memo, Profiler, StrictMode, useContext, useState, type ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { Citation, Dialog, PingaTheme, Sources, type Source, type SourcesProps } from "../src";
import { CitacaoContexto } from "../src/ia/citacao";
import { provarContrato } from "./apoio-contrato";

const fontes: Source[] = [
  { id: "manual", title: "Manual de cobrança", shortTitle: "Manual", origin: "Base de ajuda", url: "https://www.exemplo.com/manual", excerpt: "A multa é de 2% ao mês.", status: "ready" },
  { id: "planilha", title: "Planilha de mensalidades", url: "https://planilhas.exemplo.com/a", excerpt: "Padaria Aurora: R$ 2.480", status: "outdated", note: "Mudou em 12/12" },
  { id: "contrato", title: "Contrato", excerpt: "segredo", status: "forbidden" },
  { id: "site", title: "Página antiga", url: "https://antigo.exemplo.com", status: "unavailable" },
];
/** O mínimo que uma resposta faz com o contexto. */
const Resposta = memo(function Resposta({ texto, volta = c => c }: { texto: string; volta?: (c: ReactNode, i: number) => ReactNode }) {
  const citar = useContext(CitacaoContexto);
  return <p>{texto.split(/(\[[^\]]*\]\(#fonte-[^)]*\))/).map((parte, i) => {
    const [, rotulo, id] = parte.match(/^\[([^\]]*)\]\(#fonte-([^)]*)\)$/) ?? [];
    return <Fragment key={i}>{id === undefined ? parte : volta(citar ? citar(id, rotulo!) : rotulo, i)}</Fragment>;
  })}</p>;
});
const montar = (texto: string, props: Partial<SourcesProps> = {}) => render(<Sources sources={fontes} {...props}><Resposta texto={texto} /></Sources>);
const citacoes = () => [...document.querySelectorAll<HTMLButtonElement>("p button:not([hidden])")];
const painel = () => screen.getByRole("dialog");

describe("citação", () => {
  it("[1](#fonte-manual) vira citação com nome; id sem fonte vira o texto", () => {
    const { container } = montar("Multa de 2%.[9](#fonte-manual) E isto?[7](#fonte-nada)");
    // O número sai da ordem das fontes, e não do que a IA escreveu.
    expect(screen.getByRole("button", { name: "1, fonte: Manual de cobrança" })).toHaveTextContent(/^1$/);
    expect(container.querySelector("p")).toHaveTextContent("Multa de 2%.1 E isto?7");
    expect(citacoes()).toHaveLength(1);
  });

  it("a mesma fonte mantém o número, inclusive com id repetido na lista e fonte nova no fim", () => {
    const texto = "a[1](#fonte-planilha) b[2](#fonte-manual) c[3](#fonte-planilha)";
    const { rerender } = render(<Sources sources={[fontes[0]!, { ...fontes[0]!, title: "Outro trecho" }, fontes[1]!]}><Resposta texto={texto} /></Sources>);
    expect(citacoes().map(c => c.textContent)).toEqual(["2", "1", "2"]);
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    rerender(<Sources sources={fontes}><Resposta texto={texto} /></Sources>);
    expect(citacoes().map(c => c.textContent)).toEqual(["2", "1", "2"]);
  });

  it("a situação ruim é dita antes de abrir, e não só com cor", () => {
    montar("a[1](#fonte-contrato) b[1](#fonte-planilha) c[1](#fonte-manual)");
    expect(citacoes().map(c => [c.getAttribute("aria-label"), c.dataset.status])).toEqual([
      ["3, fonte: Contrato (Sem acesso)", "forbidden"], ["2, fonte: Planilha de mensalidades (Desatualizada)", "outdated"], ["1, fonte: Manual de cobrança", "ready"],
    ]);
  });

  it("aparece como número, nome curto ou o texto de quem usa", () => {
    const { rerender } = montar("a[1](#fonte-manual) b[1](#fonte-contrato)", { citationFormat: "name" });
    expect(citacoes().map(c => c.textContent)).toEqual(["Manual", "Contrato"]);
    rerender(<Sources sources={fontes} citationFormat={(f, n) => `[${n}] ${f.id}`}><Resposta texto="a[1](#fonte-manual)" /></Sources>);
    expect(citacoes().map(c => c.textContent)).toEqual(["[1] manual"]);
  });

  it("escrita à mão: <Citation> dentro de Sources; sem fonte ou sem Sources, sai o que está dentro", () => {
    render(<><Sources sources={fontes} list={false}><Citation sourceId="manual" id="a" /><i><Citation sourceId="nada">sem fonte</Citation></i></Sources><Citation sourceId="manual">solta</Citation></>);
    expect(screen.getAllByRole("button")).toHaveLength(1);
    expect(screen.getByRole("button")).toHaveAttribute("id", "a");
    expect(screen.getByText("sem fonte")).toBeInTheDocument();
    expect(screen.getByText("solta")).toBeInTheDocument();
  });
});

describe("citações vizinhas", () => {
  const texto = "Total.[1](#fonte-manual)[2](#fonte-planilha) [3](#fonte-manual) Outra[4](#fonte-site).";
  it("coladas viram uma, sem repetir a fonte; com texto no meio, continuam separadas", () => {
    montar(texto);
    expect(citacoes().map(c => c.textContent)).toEqual(["1, 2", "4"]);
    expect(citacoes()[0]).toHaveAccessibleName("1, 2, fontes: Manual de cobrança; Planilha de mensalidades (Desatualizada)");
    fireEvent.click(citacoes()[0]!);
    expect(within(painel()).getAllByRole("link").map(l => l.textContent)).toEqual([expect.stringContaining("Manual"), expect.stringContaining("Planilha")]);
  });
  it("muitas, ou pelo nome, resumem o resto em +N", () => {
    const quatro = fontes.map((f, i) => `[${i}](#fonte-${f.id})`).join("");
    const { rerender } = montar(quatro);
    expect(citacoes().map(c => c.textContent)).toEqual(["1 +3"]);
    rerender(<Sources sources={fontes} citationFormat="name"><Resposta texto={quatro} /></Sources>);
    expect(citacoes().map(c => c.textContent)).toEqual(["Manual +3"]);
  });
  it("dá para desligar, e a que chega depois entra no grupo com o painel aberto", () => {
    const { rerender } = montar(texto, { groupCitations: false });
    expect(citacoes().map(c => c.textContent)).toEqual(["1", "2", "1", "4"]);
    rerender(<Sources sources={fontes}><Resposta texto="Total.[1](#fonte-manual)" /></Sources>);
    fireEvent.click(citacoes()[0]!);
    rerender(<Sources sources={fontes}><Resposta texto="Total.[1](#fonte-manual)[2](#fonte-site) fim" /></Sources>);
    expect(citacoes().map(c => c.textContent)).toEqual(["1, 4"]);
    expect(within(painel()).getAllByRole("link")).toHaveLength(2);
  });
  it("tirar a do meio junta as que sobraram", () => {
    const Peca = ({ meio }: { meio: boolean }) => <Sources sources={fontes}><p><Citation sourceId="manual" />{meio ? <b>x</b> : null}<Citation sourceId="site" /></p></Sources>;
    const { rerender } = render(<Peca meio />);
    expect(citacoes().map(c => c.textContent)).toEqual(["1", "4"]);
    rerender(<Peca meio={false} />);
    expect(citacoes().map(c => c.textContent)).toEqual(["1, 4"]);
  });
});

describe("painel", () => {
  it("abre com título, origem, endereço e trecho; a segunda vez fecha", async () => {
    montar("Multa.[1](#fonte-manual)");
    const [c] = citacoes();
    expect(c).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(c!);
    expect(c).toHaveAttribute("aria-expanded", "true");
    expect(painel()).toHaveFocus();
    expect(painel()).toHaveTextContent(/Manual de cobrança.*Base de ajuda.*exemplo\.com.*Disponível.*A multa é de 2% ao mês\./);
    expect(within(painel()).getByRole("link")).toHaveAttribute("href", "https://www.exemplo.com/manual");
    await userEvent.click(c!);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(c).toHaveFocus();
  });

  it("só há um: abrir outra citação troca, e tocar fora fecha", async () => {
    render(<><Sources sources={fontes}><Resposta texto="a[1](#fonte-manual) b[2](#fonte-planilha)" /></Sources><button>fora</button></>);
    const [a, b] = citacoes();
    await userEvent.click(a!);
    await userEvent.click(b!);
    expect(painel()).toHaveTextContent("Planilha");
    expect(painel()).toHaveFocus();
    expect([a, b].map(x => x!.getAttribute("aria-expanded"))).toEqual(["false", "true"]);
    await userEvent.click(screen.getByText("fora"));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByText("fora")).toHaveFocus();
  });

  it("Enter e Espaço abrem; Esc e o botão fecham, e o foco volta à citação", async () => {
    montar("a[1](#fonte-manual)");
    const [c] = citacoes();
    for (const [abrir, fechar] of [["{Enter}", "{Escape}"], [" ", "botão"]] as const) {
      c!.focus();
      await userEvent.keyboard(abrir);
      expect(painel()).toHaveFocus();
      if (fechar === "botão") await userEvent.click(within(painel()).getByRole("button", { name: "Fechar" })); else await userEvent.keyboard(fechar);
      expect(screen.queryByRole("dialog")).toBeNull();
      expect(c).toHaveFocus();
    }
  });

  it("dentro de uma janela, Esc fecha só o painel", async () => {
    render(<Dialog defaultOpen title="Janela"><Sources sources={fontes}><Resposta texto="a[1](#fonte-manual)" /></Sources></Dialog>);
    await userEvent.click(citacoes()[0]!);
    expect(screen.getAllByRole("dialog")).toHaveLength(2);
    await userEvent.keyboard("{Escape}");
    expect(screen.getAllByRole("dialog")).toHaveLength(1);
    expect(citacoes()[0]).toHaveFocus();
  });

  it("Tab sai do painel para depois da citação, e Shift+Tab volta a ela", async () => {
    montar("a[1](#fonte-manual) b[2](#fonte-planilha)");
    const [a, b] = citacoes();
    await userEvent.click(a!);
    await userEvent.tab({ shift: true });
    expect(a).toHaveFocus();
    expect(screen.queryByRole("dialog")).toBeNull();
    await userEvent.click(a!);
    await userEvent.tab();
    expect(within(painel()).getByRole("link")).toHaveFocus();
    await userEvent.tab();
    await userEvent.tab();
    expect(b).toHaveFocus();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("se a citação aberta some, o painel fecha e o foco fica na peça", async () => {
    const { rerender, container } = montar("a[1](#fonte-manual)");
    await userEvent.click(citacoes()[0]!);
    rerender(<Sources sources={fontes}><Resposta texto="Recomeçando" /></Sources>);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(container.firstElementChild).toHaveFocus();
  });

  it("leva o tema do trecho", async () => {
    render(<PingaTheme accent="rose"><Sources sources={fontes}><Resposta texto="a[1](#fonte-manual)" /></Sources></PingaTheme>);
    await userEvent.click(citacoes()[0]!);
    expect(painel().closest<HTMLElement>("[data-g-scope]")!.dataset.accent).toBe("rose");
  });

  it("no StrictMode, abre e fecha igual", async () => {
    render(<StrictMode><Sources sources={fontes}><Resposta texto="a[1](#fonte-manual)[2](#fonte-site)" /></Sources></StrictMode>);
    await userEvent.click(citacoes()[0]!);
    expect(painel()).toHaveFocus();
    await userEvent.keyboard("{Escape}");
    expect(citacoes()[0]).toHaveFocus();
  });
});

describe("situação e endereço", () => {
  it("cada situação tem texto e desenho próprios, com a nota", async () => {
    const todas: Source[] = [...fontes, { id: "x", title: "Buscando", status: "loading" }, { id: "y", title: "Sem dizer" }];
    montar(todas.map(f => `${f.id}[1](#fonte-${f.id}) `).join(""), { sources: todas });
    const vistos: string[] = [];
    for (const c of citacoes()) {
      await userEvent.click(c);
      vistos.push(painel().querySelector("[data-situacao]")?.textContent ?? "");
    }
    expect(vistos).toEqual(["Disponível", "Desatualizada. Mudou em 12/12", "Sem acesso", "Fora do ar", "Buscando a fonte…", ""]);
    // Na lista, o que está bem fica quieto.
    expect([...document.querySelectorAll("li")].map(l => l.querySelector("[data-situacao]")?.textContent ?? "").slice(0, 4)).toEqual(["", "Desatualizada", "Sem acesso", "Fora do ar"]);
  });

  it("sem acesso, o trecho não aparece", async () => {
    montar("a[1](#fonte-contrato)");
    await userEvent.click(citacoes()[0]!);
    expect(document.body).not.toHaveTextContent("segredo");
  });

  it.each(["javascript:alert(1)", " JaVaScRiPt:alert(1)", "data:text/html,x", "file:///etc/passwd", "/sair", "//evil.com", "https://", "blob:https://a.com/1"])("%j não vira link nem botão", async url => {
    const onOpen = vi.fn();
    montar("a[1](#fonte-z)", { sources: [{ id: "z", title: "Perigosa", url }], onOpen });
    await userEvent.click(citacoes()[0]!);
    expect(document.querySelector("a")).toBeNull();
    expect(screen.queryByRole("button", { name: /^Perigosa/ })).toBeNull();
  });

  it("o link abre em outra aba sem dizer de onde veio, e mostra o endereço de verdade", () => {
    montar("", { sources: [{ id: "z", title: "banco.com.br", url: "https://banco.com.br@evil.exemplo/entrar" }] });
    const link = screen.getByRole("link");
    expect(link).toHaveAttribute("rel", "noopener noreferrer nofollow");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("referrerpolicy", "no-referrer");
    expect(link).toHaveAccessibleName("banco.com.br, abre em outra aba");
    expect(screen.getByRole("listitem")).toHaveTextContent("evil.exemplo");
  });

  it("nada é buscado sozinho: nenhuma imagem", async () => {
    montar("a[1](#fonte-manual)");
    await userEvent.click(citacoes()[0]!);
    expect(document.querySelector("img, iframe, link, [style*='url(']")).toBeNull();
  });

  it("onOpen recebe a fonte; com url pode impedir a navegação, sem url o título vira botão", async () => {
    const onOpen = vi.fn((_: Source, e: { preventDefault(): void }) => e.preventDefault());
    montar("", { sources: [fontes[0]!, { id: "interno", title: "Registro 1042" }], onOpen });
    expect(fireEvent.click(screen.getByRole("link"))).toBe(false);
    await userEvent.click(screen.getByRole("button", { name: "Registro 1042" }));
    expect(onOpen.mock.calls.map(c => c[0].id)).toEqual(["manual", "interno"]);
  });
});

describe("lista", () => {
  const muitas = Array.from({ length: 8 }, (_, i): Source => ({ id: `f${i}`, title: `Fonte ${i + 1}` }));
  it("mostra max, e o resto por um botão que guarda o foco", async () => {
    montar("", { sources: muitas, max: 3 });
    expect(screen.getByRole("list", { name: "Fontes" })).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
    await userEvent.click(screen.getByRole("button", { name: "Ver mais 5" }));
    expect(screen.getAllByRole("listitem")).toHaveLength(8);
    expect(screen.getByRole("button", { name: "Ver menos" })).toHaveFocus();
  });
  it("sem fontes ou com list={false}, não há lista", () => {
    const { rerender } = montar("oi", { sources: [] });
    expect(screen.queryByRole("list")).toBeNull();
    rerender(<Sources sources={fontes} list={false}>oi</Sources>);
    expect(screen.queryByRole("list")).toBeNull();
  });
});

describe("personalizar", () => {
  provarContrato("Sources", extras => <Sources sources={fontes} max={2} {...extras}><Resposta texto="a[1](#fonte-manual)" /></Sources>, ["content", "citation", "list", "source", "number", "title", "origin", "status", "more"]);
  it("o painel e o trecho também têm classe própria", async () => {
    montar("a[1](#fonte-manual)", { classNames: { panel: "p", excerpt: "t", status: "s" } });
    await userEvent.click(citacoes()[0]!);
    expect(painel()).toHaveClass("p");
    for (const c of ["t", "s"]) expect(painel().querySelector(`.${c}`), c).not.toBeNull();
  });
  it("Citation aceita ref, classe, estilo e onClick, que pode impedir de abrir", async () => {
    const ref = vi.fn(), onClick = vi.fn(e => e.preventDefault());
    render(<Sources sources={fontes}><Citation ref={ref} sourceId="manual" className="de-fora" style={{ maxWidth: 99 }} data-testid="c" onClick={onClick} /></Sources>);
    const c = screen.getByTestId("c");
    expect(ref).toHaveBeenCalledWith(c);
    expect(c).toHaveClass("de-fora");
    expect(c).toHaveStyle({ maxWidth: "99px" });
    await userEvent.click(c);
    expect(onClick).toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).toBeNull();
  });
  it("renderSource desenha a fonte nos dois lugares; undefined fica com o padrão", async () => {
    montar("a[1](#fonte-manual)", { renderSource: (f, { place, number, children }) => f.id !== "manual" ? undefined : place === "list" ? <b>{number}: {f.title}!</b> : <>{children}<button>Pedir revisão</button></> });
    expect(screen.getByText("1: Manual de cobrança!")).toBeInTheDocument();
    expect(screen.getByText("Contrato")).toBeInTheDocument();
    await userEvent.click(citacoes()[0]!);
    expect(within(painel()).getByRole("button", { name: "Pedir revisão" })).toBeInTheDocument();
    expect(within(painel()).getByRole("link")).toBeInTheDocument();
  });
  it("os textos trocam por labels", async () => {
    montar("a[1](#fonte-manual)", { labels: { sources: "Referências", ready: "No ar", citation: (t, f) => `${t}: ${f[0]}` } });
    expect(screen.getByRole("list", { name: "Referências" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "1: Manual de cobrança" }));
    expect(painel()).toHaveTextContent("No ar");
  });
  it("a página do servidor hidrata sem aviso, e só então junta as vizinhas", async () => {
    const erros = vi.spyOn(console, "error").mockImplementation(() => {}), tela = <Sources sources={fontes}><Resposta texto="Multa.[1](#fonte-manual) [2](#fonte-site)" /></Sources>;
    const container = document.body.appendChild(document.createElement("div"));
    container.innerHTML = renderToString(tela);
    // O React 18 reclama do jsdom, que tem document também no "servidor".
    erros.mockClear();
    expect(citacoes().map(c => c.textContent)).toEqual(["1", "4"]);
    render(tela, { container, hydrate: true });
    expect(citacoes().map(c => c.textContent)).toEqual(["1, 4"]);
    expect(erros).not.toHaveBeenCalled();
    erros.mockRestore();
  });
  it("desenha no servidor, com o texto e as citações", () => {
    const html = renderToString(<Sources sources={fontes}><Resposta texto="Multa.[1](#fonte-manual)" /></Sources>);
    expect(html).toContain('aria-label="1, fonte: Manual de cobrança"');
  });
});

describe("desempenho", () => {
  const cem = Array.from({ length: 100 }, (_, i): Source => ({ id: `f${i}`, title: `Fonte ${i}` }));
  const texto = cem.map(f => `frase [1](#fonte-${f.id}) `).join("");
  it("com 100 citações, abrir uma redesenha só ela e o painel", async () => {
    const vistas: number[] = [], volta = (c: ReactNode, i: number) => <Profiler id={String(i)} onRender={id => vistas.push((Number(id) - 1) / 2)}>{c}</Profiler>;
    let mae = 0;
    const Mae = () => { mae++; return <Sources sources={cem}><Resposta texto={texto} volta={volta} /></Sources>; };
    render(<Mae />);
    vistas.length = mae = 0;
    await userEvent.click(citacoes()[42]!);
    expect(vistas).toEqual([42]);
    vistas.length = 0;
    await userEvent.click(citacoes()[7]!);
    expect(vistas.sort((a, b) => a - b)).toEqual([7, 42]);
    expect(mae).toBe(0);
  });
  it("texto que chega, com sources, labels e classNames escritos na hora, não redesenha as citações prontas", () => {
    let vistas = 0, crescer = () => {};
    const volta = (c: ReactNode) => <Profiler id="c" onRender={() => { vistas++; }}>{c}</Profiler>;
    const Mae = () => {
      const [fim, setFim] = useState("");
      crescer = () => setFim(f => `${f} mais`);
      return <Sources sources={cem.map(f => ({ ...f }))} labels={{ close: "x" }} classNames={{ citation: "c" }} citationFormat={(_, n) => `${n}`}><Resposta texto={texto} volta={volta} /><i>{fim}</i></Sources>;
    };
    render(<Mae />);
    vistas = 0;
    act(() => crescer());
    expect(vistas).toBe(0);
  });
});
