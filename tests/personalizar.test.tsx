import { render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { applyTheme, contrastRatio, Dialog, PingaTheme, themeAttributes } from "../src";

const html = document.documentElement;
afterEach(() => { html.removeAttribute("style"); for (const n of ["theme", "accent", "density", "shape"]) delete html.dataset[n]; });
const v = (el: HTMLElement, nome: string) => el.style.getPropertyValue(nome);

describe("personalizar", () => {
  it("applyTheme continua aceitando o que já aceitava", () => {
    applyTheme({ theme: "light", accent: "violet", density: "compact" });
    expect(html.dataset).toMatchObject({ theme: "light", accent: "violet", density: "compact" });
    expect(html.getAttribute("style") ?? "").toBe("");
  });

  it("aceita a cor da marca e calcula as que dependem dela com contraste de leitura", () => {
    for (const cor of ["#ff5a00", "#ffe600", "#0a0a0a", "#ffffff", "#7a48f0", "#0f0"] as const) {
      applyTheme({ accent: cor });
      expect(html.dataset.accent).toBe("custom");
      expect(contrastRatio(v(html, "--_g-marca"), v(html, "--_g-marca-texto")), cor).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(v(html, "--_g-marca-escuro"), "#2d2e30"), cor).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(v(html, "--_g-marca-claro"), "#e7e7e8"), cor).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("com painel próprio, o destaque se lê sobre esse painel, na ordem que vier", () => {
    const painel = "#2a3550", ler = () => contrastRatio(v(html, "--_g-marca-escuro"), painel);
    applyTheme({ accent: "#7a48f0", colors: { surface: painel } });
    expect(ler()).toBeGreaterThanOrEqual(4.5);
    applyTheme({ accent: "blue", colors: null });
    applyTheme({ accent: "#7a48f0" });
    applyTheme({ colors: { surface: painel } });
    expect(ler()).toBeGreaterThanOrEqual(4.5);
    applyTheme({ accent: "#e0218a" });
    expect(ler()).toBeGreaterThanOrEqual(4.5);
    applyTheme({ theme: "light", accent: "#ff5a00", colors: { surface: "#d5dbe6" } });
    expect(contrastRatio(v(html, "--_g-marca-claro"), "#d5dbe6")).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(themeAttributes({ accent: "#7a48f0", colors: { surface: painel } }).style["--_g-marca-escuro" as never], painel)).toBeGreaterThanOrEqual(4.5);
  });

  it("sem painel próprio, ou com um que já se lê, o destaque é o de sempre", () => {
    applyTheme({ accent: "#7a48f0" });
    const sempre = [v(html, "--_g-marca-escuro"), v(html, "--_g-marca-claro")];
    for (const surface of ["#0b0f1a", "#ffffff", "canvas"]) {
      applyTheme({ colors: { surface } });
      expect([v(html, "--_g-marca-escuro"), v(html, "--_g-marca-claro")], surface).toEqual(sempre);
    }
    applyTheme({ colors: { surface: "#2a3550" } });
    applyTheme({ colors: null });
    expect([v(html, "--_g-marca-escuro"), v(html, "--_g-marca-claro")]).toEqual(sempre);
  });

  it("voltar a um destaque da lista apaga a cor da marca", () => {
    applyTheme({ accent: "#ff5a00", shape: 20 });
    applyTheme({ accent: "blue" });
    expect(html.dataset.accent).toBe("blue");
    expect(v(html, "--_g-marca")).toBe("");
    expect(v(html, "--g-round")).not.toBe("");
    applyTheme({ shape: "square" });
    expect(html.dataset.shape).toBe("square");
    expect(v(html, "--g-round")).toBe("");
  });

  it("uma cor inválida avisa em vez de deixar a tela sem cor", () => {
    expect(() => applyTheme({ accent: "#zz" })).toThrow(/#rrggbb/);
  });

  it("cores soltas e séries de gráfico viram variáveis, e null limpa", () => {
    applyTheme({ colors: { surface: "#101010", danger: "crimson" }, chart: ["#123456", "#abcdef"] });
    expect([v(html, "--g-surface"), v(html, "--g-danger"), v(html, "--pinga-series-1"), v(html, "--pinga-series-2")]).toEqual(["#101010", "crimson", "#123456", "#abcdef"]);
    applyTheme({ colors: null, chart: null });
    expect([v(html, "--g-surface"), v(html, "--g-danger"), v(html, "--pinga-series-1")]).toEqual(["", "", ""]);
  });

  it("themeAttributes escreve no servidor o mesmo que applyTheme escreve no navegador", () => {
    const opcoes = { theme: "light", accent: "#ff5a00", shape: 6 } as const;
    const { style, ...atributos } = themeAttributes(opcoes);
    applyTheme(opcoes);
    for (const [nome, valor] of Object.entries(atributos)) expect(html.getAttribute(nome)).toBe(valor);
    for (const [nome, valor] of Object.entries(style)) expect(v(html, nome)).toBe(String(valor));
  });

  it("PingaTheme vale só para o que está dentro, e um de dentro herda o tema do de fora", () => {
    render(<PingaTheme theme="light" shape="square"><p>fora</p><PingaTheme accent="rose"><p>dentro</p></PingaTheme></PingaTheme>);
    const fora = screen.getByText("fora").closest<HTMLElement>("[data-g-scope]")!, dentro = screen.getByText("dentro").closest<HTMLElement>("[data-g-scope]")!;
    expect(fora.dataset).toMatchObject({ theme: "light", shape: "square" });
    expect(dentro.dataset).toMatchObject({ theme: "light", accent: "rose" });
    expect(html.dataset.theme).toBeUndefined();
  });

  it("uma janela aberta de dentro do PingaTheme leva as cores junto", async () => {
    render(<PingaTheme accent="#ff5a00"><Dialog defaultOpen title="Janela">Conteúdo</Dialog></PingaTheme>);
    const escopo = (await screen.findByRole("dialog")).closest<HTMLElement>("[data-g-scope]");
    expect(escopo?.dataset.accent).toBe("custom");
    expect(v(escopo!, "--_g-marca")).toBe("#ff5a00");
  });

  it("desenha no servidor com as variáveis já no HTML", () => {
    expect(renderToString(<PingaTheme accent="#ff5a00" shape="round">oi</PingaTheme>)).toMatch(/data-accent="custom".*--_g-marca:#ff5a00/);
  });
});
