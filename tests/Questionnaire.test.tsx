import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Questionnaire, type Question } from "../src/componentes/questionnaire/Questionnaire";

const perguntas: Question[] = [
  { id: "motivo", type: "single", title: "Qual é o motivo?", options: [{ value: "troca", label: "Troca" }, { value: "elogio", label: "Elogio" }], next: r => r === "elogio" ? "texto" : undefined },
  { id: "itens", type: "multiple", title: "Quais itens?", options: [{ value: "a", label: "Camisa" }, { value: "b", label: "Calça" }] },
  { id: "texto", type: "text", title: "Quer contar mais?", required: false },
];
const seguir = () => userEvent.click(screen.getByRole("button", { name: /Continuar|Enviar/ }));
const voltar = () => userEvent.click(screen.getByRole("button", { name: "Voltar" }));

describe("Questionnaire", () => {
  it("sem resposta não segue, diz por quê e leva o foco à opção", async () => {
    render(<Questionnaire questions={perguntas} onComplete={vi.fn()} />);
    await seguir();
    expect(screen.getByRole("alert")).toHaveTextContent("Responda para continuar.");
    expect(screen.getByRole("radio", { name: "Troca" })).toHaveFocus();
    await userEvent.click(screen.getByRole("radio", { name: "Troca" }));
    expect(screen.getByRole("alert")).toHaveTextContent("");
  });

  it("leva o foco à pergunta nova, e não na primeira vez", async () => {
    render(<Questionnaire questions={perguntas} onComplete={vi.fn()} />);
    expect(document.body).toHaveFocus();
    await userEvent.click(screen.getByRole("radio", { name: "Troca" }));
    await seguir();
    expect(screen.getByRole("heading", { name: "Quais itens?" })).toHaveFocus();
  });

  it("voltar mantém a resposta, e mudar o caminho deixa de fora o que ficou para trás", async () => {
    const enviar = vi.fn();
    render(<Questionnaire questions={perguntas} onComplete={enviar} />);
    await userEvent.click(screen.getByRole("radio", { name: "Troca" }));
    await seguir();
    await userEvent.click(screen.getByRole("checkbox", { name: "Calça" }));
    await userEvent.click(screen.getByRole("checkbox", { name: "Camisa" }));
    await voltar();
    expect(screen.getByRole("radio", { name: "Troca" })).toBeChecked();
    await userEvent.click(screen.getByRole("radio", { name: "Elogio" }));
    await seguir();
    await userEvent.type(screen.getByRole("textbox", { name: "Quer contar mais?" }), "Muito bom");
    await seguir();
    expect(enviar).toHaveBeenCalledExactlyOnceWith({ motivo: "elogio", texto: "Muito bom" });
    expect(screen.getByRole("status")).toHaveTextContent("Respostas enviadas");
    expect(screen.getByRole("status")).toHaveFocus();
  });

  it("várias respostas saem na ordem das opções; a opcional em branco não sai", async () => {
    const enviar = vi.fn();
    render(<Questionnaire questions={perguntas} onComplete={enviar} defaultAnswers={{ motivo: "troca" }} />);
    await seguir();
    await userEvent.click(screen.getByRole("checkbox", { name: "Calça" }));
    await userEvent.click(screen.getByRole("checkbox", { name: "Camisa" }));
    await seguir();
    await seguir();
    expect(enviar).toHaveBeenCalledWith({ motivo: "troca", itens: ["a", "b"] });
  });

  it("next: null termina, e um id já visitado volta àquele ponto", async () => {
    const enviar = vi.fn();
    render(<Questionnaire onComplete={enviar} questions={[
      { id: "um", type: "single", title: "Um", options: [{ value: "x", label: "X" }] },
      { id: "dois", type: "single", title: "Dois", options: [{ value: "refazer", label: "Refazer" }, { value: "fim", label: "Fim" }], next: r => r === "fim" ? null : r === "refazer" ? "um" : undefined },
      { id: "tres", type: "text", title: "Três" },
    ]} />);
    await userEvent.click(screen.getByRole("radio", { name: "X" }));
    await seguir();
    await userEvent.click(screen.getByRole("radio", { name: "Refazer" }));
    await seguir();
    expect(screen.getByRole("heading", { name: "Um" })).toHaveFocus();
    expect(screen.queryByRole("button", { name: "Voltar" })).toBeNull();
    await seguir();
    await userEvent.click(screen.getByRole("radio", { name: "Fim" }));
    await seguir();
    expect(enviar).toHaveBeenCalledWith({ um: "x", dois: "fim" });
  });

  it("não envia duas vezes; se falha, mantém as respostas e deixa tentar de novo", async () => {
    let falhar = (_: Error) => {};
    const enviar = vi.fn(() => new Promise<void>((_, r) => { falhar = r; }));
    render(<Questionnaire questions={[perguntas[2]!]} onComplete={enviar} />);
    const campo = screen.getByRole("textbox");
    await userEvent.type(campo, "Oi");
    await seguir();
    await seguir();
    await userEvent.type(campo, " de novo");
    expect(enviar).toHaveBeenCalledTimes(1);
    await act(async () => falhar(new Error("sem rede")));
    expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível enviar.");
    expect(campo).toHaveValue("Oi");
    await seguir();
    expect(enviar).toHaveBeenCalledTimes(2);
  });

  it("diz o total só quando o caminho é fixo", () => {
    const { rerender } = render(<Questionnaire questions={perguntas} onComplete={vi.fn()} />);
    expect(screen.getByText("Pergunta 1")).toBeInTheDocument();
    rerender(<Questionnaire questions={perguntas.map(q => ({ ...q, next: undefined }) as Question)} onComplete={vi.fn()} />);
    expect(screen.getByText("Pergunta 1 de 3")).toBeInTheDocument();
  });
});
