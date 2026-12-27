import { act, fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Alert, AnimatedCounter, AvatarGroup, Countdown, Gauge, Pagination, Progress, StatusDot, toEpoch } from "../src";

afterEach(() => { vi.useRealTimers(); });

describe("Alert", () => {
  it("perigo interrompe, o resto espera; fechado, a região continua na página", () => {
    const fechar = vi.fn(), { rerender } = render(<Alert tone="danger" title="Falhou" onDismiss={fechar} />);
    const regiao = screen.getByRole("alert");
    fireEvent.click(screen.getByRole("button", { name: "Fechar aviso" }));
    expect(fechar).toHaveBeenCalledOnce();
    rerender(<Alert tone="danger" title="Falhou" open={false} />);
    expect(screen.getByRole("alert")).toBe(regiao);
    expect(regiao).toBeEmptyDOMElement();
    rerender(<Alert title="Salvo" />);
    expect(screen.getByRole("status")).toHaveTextContent("Salvo");
  });
});

describe("Progress e Gauge", () => {
  it.each([[794, 1240, "64"], [99.7, 100, "99"], [100, 100, "100"], [5, 0, "0"], [-3, 100, "0"], [0, 0, "0"]])("%s de %s é %s%%", (value, max, certo) => {
    render(<Progress label="Envio" value={value} max={max} />);
    expect(screen.getByRole("progressbar", { name: "Envio" })).toHaveAttribute("aria-valuenow", certo);
  });
  it("a faixa é a maior que o valor alcança, em qualquer ordem", () => {
    const faixas = [{ from: 70, tone: "success", label: "Boa" }, { from: 0, tone: "danger", label: "Baixa" }] as const;
    const { rerender } = render(<Gauge label="Satisfação" value={82} thresholds={[...faixas]} />);
    expect(screen.getByRole("meter", { name: "Satisfação" })).toHaveAttribute("aria-valuetext", "82%, Boa");
    rerender(<Gauge label="Satisfação" value={5} min={5} max={5} thresholds={[...faixas]} />);
    expect(screen.getByRole("meter")).toHaveAttribute("aria-valuetext", "0%, Baixa");
  });
});

describe("Pagination", () => {
  it("cinco páginas em volta da atual, e a ponta não aciona", () => {
    const ir = vi.fn(), { rerender } = render(<Pagination page={1} pageCount={12} onPageChange={ir} />);
    const numeros = () => screen.getAllByRole("button").slice(1, -1).map(b => b.textContent);
    expect(numeros()).toEqual(["1", "2", "3", "4", "5"]);
    fireEvent.click(screen.getByRole("button", { name: "Página anterior" }));
    fireEvent.click(screen.getByRole("button", { name: "Página 1 de 12" }));
    expect(ir).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Próxima página" }));
    expect(ir).toHaveBeenLastCalledWith(2);
    rerender(<Pagination page={12} pageCount={12} onPageChange={ir} />);
    expect(numeros()).toEqual(["8", "9", "10", "11", "12"]);
    expect(screen.getByRole("button", { name: "Página 12 de 12" })).toHaveAttribute("aria-current", "page");
    rerender(<Pagination page={1} pageCount={2} onPageChange={ir} />);
    expect(numeros()).toEqual(["1", "2"]);
  });
});

describe("StatusDot e AvatarGroup", () => {
  it("situação pronta, situação de quem usa, e só o ponto", () => {
    const { container, rerender } = render(<StatusDot status="busy" />);
    expect(container).toHaveTextContent("Ocupado");
    rerender(<StatusDot status="Em manutenção" tone="info" announce showLabel={false} />);
    expect(screen.getByRole("status")).toHaveTextContent("Em manutenção");
  });
  it("o excesso diz quem são", () => {
    render(<AvatarGroup max={1} members={["Ana", "Bia", "Caio"].map(name => ({ name }))} />);
    expect(screen.getByRole("group", { name: "Membros da equipe" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Mais 2: Bia, Caio" })).toHaveTextContent("+2");
  });
});

describe("AnimatedCounter", () => {
  it("formata, e com animateOnView espera entrar na tela", () => {
    const { container, rerender } = render(<AnimatedCounter value={1280.5} decimals={2} prefix="R$ " label="Vendas" />);
    expect(container.textContent).toBe("VendasR$ 1.280,50");
    let ver!: (e: { isIntersecting: boolean }[]) => void;
    vi.stubGlobal("IntersectionObserver", class { constructor(f: typeof ver) { ver = f; } observe() {} disconnect() {} });
    rerender(<AnimatedCounter key="b" value={9} animateOnView />);
    expect(container.textContent).toBe("0");
    act(() => ver([{ isIntersecting: true }]));
    expect(container.textContent).toBe("9");
    vi.unstubAllGlobals();
  });
});

describe("Countdown", () => {
  it("anda por segundo, avisa uma vez, e diz 1 no singular", () => {
    vi.useFakeTimers({ now: 0 });
    const acabou = vi.fn(), ref = createRef<HTMLDivElement>();
    render(<Countdown ref={ref} target={86_400_000 + 3_600_000 + 1500} onComplete={acabou} />);
    expect(screen.getByRole("timer", { name: "Tempo restante" })).toHaveTextContent("1 dia, 1 hora, 0 minutos, 2 segundos");
    act(() => { vi.advanceTimersByTime(500); });
    expect(ref.current).toHaveTextContent("1 segundo");
    act(() => { vi.advanceTimersByTime(90_001_000); });
    expect(ref.current).toHaveTextContent("No ar");
    expect(acabou).toHaveBeenCalledOnce();
  });
  it("sem dias, as horas somam; no servidor, não escreve hora que pode mudar", () => {
    vi.useFakeTimers({ now: 0 });
    render(<Countdown target={50 * 3_600_000} units={["minutes", "hours"]} />);
    expect(screen.getByRole("timer")).toHaveTextContent("50 horas, 0 minutos");
    expect(renderToString(<Countdown target={5000} />)).toContain("data-espera");
  });
  it("texto sem fuso vale no fuso pedido, inclusive na mudança de horário", () => {
    expect(toEpoch("2026-01-10T12:00", "America/Sao_Paulo")).toBe(Date.UTC(2026, 0, 10, 15));
    expect(toEpoch("2026-01-10T12:00Z", "America/Sao_Paulo")).toBe(Date.UTC(2026, 0, 10, 12));
    expect(toEpoch("2026-03-08T03:30", "America/New_York")).toBe(Date.UTC(2026, 2, 8, 7, 30));
    expect(toEpoch("2026-01-10")).toBe(new Date(2026, 0, 10).getTime());
  });
});
