import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Trace, type TraceStep } from "../src/componentes/trace/Trace";
import { formatDuration } from "../src/componentes/trace/duracao";

const passos: TraceStep[] = [
  { id: "ler", title: "Ler a mensagem", status: "success", duration: 850 },
  { id: "pedido", title: "Buscar o pedido", status: "running", detail: "Pedido 1042" },
  { id: "responder", title: "Responder", status: "pending" },
];

describe("Trace", () => {
  it("diz a situação e a duração de cada passo; sem detalhe, não é botão", () => {
    render(<Trace steps={passos} />);
    const itens = within(screen.getByRole("list", { name: "Passos" })).getAllByRole("listitem");
    expect(itens.map(i => i.textContent)).toEqual(["Ler a mensagem, Concluído, 850 ms", "Buscar o pedido, Em andamento", "Responder, Na fila"]);
    expect(screen.getAllByRole("button")).toHaveLength(1);
  });

  it("abre o detalhe só quando a pessoa pede", () => {
    render(<Trace steps={passos} />);
    const botao = screen.getByRole("button", { name: /Buscar o pedido/ });
    expect(botao).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText("Pedido 1042")).toBeNull();
    fireEvent.click(botao);
    expect(botao).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("Pedido 1042")).toBeInTheDocument();
  });

  it("um erro no passo de dentro abre os de fora, e a pessoa pode fechar", () => {
    const arvore = (status: TraceStep["status"]): TraceStep[] => [
      { id: "a", title: "Consultar sistemas", status: "running", steps: [{ id: "b", title: "Estoque", status, detail: "Tempo esgotado" }] },
    ];
    const { rerender } = render(<Trace steps={arvore("running")} />);
    expect(screen.queryByText("Estoque")).toBeNull();
    rerender(<Trace steps={arvore("error")} />);
    expect(screen.getByText("Tempo esgotado")).toBeInTheDocument();
    const fora = screen.getByRole("button", { name: /Consultar sistemas/ });
    fireEvent.click(fora);
    expect(fora).toHaveAttribute("aria-expanded", "false");
    rerender(<Trace steps={arvore("error")} />);
    expect(fora).toHaveAttribute("aria-expanded", "false");
  });

  it("anuncia só o que muda depois de aparecer", () => {
    const { rerender } = render(<Trace steps={passos} />);
    expect(screen.getByRole("status")).toHaveTextContent("");
    rerender(<Trace steps={passos.map(p => ({ ...p, status: "success" as const }))} />);
    expect(screen.getByRole("status")).toHaveTextContent("Concluído");
    rerender(<Trace steps={[{ ...passos[0]!, status: "error" }]} labels={{ error: "Deu errado" }} />);
    expect(screen.getByRole("status")).toHaveTextContent("Ler a mensagem: Deu errado");
  });
});

it("formatDuration", () => {
  expect([0, 850, 999.6, 1240, 59_960, 60_000, 125_000].map(formatDuration)).toEqual(["0 ms", "850 ms", "1 s", "1,2 s", "1 min", "1 min", "2 min 5 s"]);
});
