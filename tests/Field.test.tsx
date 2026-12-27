import { act, fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { useForm } from "react-hook-form";
import { describe, expect, it, vi } from "vitest";
import { Field } from "../src";

describe("Field", () => {
  it("liga rótulo, ajuda e erro ao campo", () => {
    const ref = createRef<HTMLInputElement>();
    render(<Field ref={ref} label="E-mail" help="Use o do trabalho" error="E-mail inválido" />);
    const input = screen.getByLabelText("E-mail");
    expect(ref.current).toBe(input);
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Use o do trabalho E-mail inválido");
  });

  it("o erro que sai deixa de descrever o campo, e a ajuda continua", () => {
    const { rerender } = render(<Field label="E-mail" help="Use o do trabalho" error="E-mail inválido" />);
    rerender(<Field label="E-mail" help="Use o do trabalho" />);
    expect(screen.getByLabelText("E-mail")).toHaveAccessibleDescription("Use o do trabalho");
    expect(screen.getByText("Use o do trabalho")).not.toHaveAttribute("data-off");
    // Sem animação no navegador, o texto velho sai na hora.
    expect(screen.queryByText("E-mail inválido")).toBeNull();
  });

  it("o erro que sai mantém o texto até apagar, e depois deixa a página", async () => {
    let terminar!: () => void;
    const { rerender } = render(<Field label="E-mail" help="Use o do trabalho" error="E-mail inválido" />);
    Element.prototype.getAnimations = () => [{ finished: new Promise<void>(r => { terminar = r; }) }] as unknown as Animation[];
    try {
      rerender(<Field label="E-mail" help="Use o do trabalho" />);
      expect(screen.getByText("E-mail inválido")).toHaveAttribute("data-off");
      await act(async () => terminar());
      expect(screen.queryByText("E-mail inválido")).toBeNull();
    } finally { delete (Element.prototype as Partial<Element>).getAnimations; }
  });

  it("ajuda com link não dá lugar ao erro: quem ia clicar nela ainda a encontra", () => {
    render(<Field label="CNPJ" help={<a href="/ajuda">Onde encontro?</a>} error="Complete os 14 números" />);
    expect(screen.getByRole("link").closest("[data-off]")).toBeNull();
    expect(screen.getByLabelText("CNPJ")).toHaveAccessibleDescription("Onde encontro? Complete os 14 números");
  });

  it("sem ajuda, a mensagem só existe com erro", () => {
    const { rerender } = render(<Field label="Nome" error="Escreva o nome" />);
    expect(screen.getByLabelText("Nome")).toHaveAccessibleDescription("Escreva o nome");
    rerender(<Field label="Nome" />);
    expect(screen.queryByText("Escreva o nome")).toBeNull();
    expect(screen.getByLabelText("Nome")).not.toHaveAttribute("aria-describedby");
  });

  it("sem erro não marca como inválido", () => {
    render(<Field label="Nome" />);
    expect(screen.getByLabelText("Nome")).not.toHaveAttribute("aria-invalid");
  });

  it("respeita o aria-invalid de quem usa", () => {
    render(<Field label="Nome" aria-invalid="true" />);
    expect(screen.getByLabelText("Nome")).toHaveAttribute("aria-invalid", "true");
  });

  it("funciona com FormData", () => {
    const { container } = render(<form><Field label="Nome" name="nome" defaultValue="Ana" /></form>);
    expect(new FormData(container.querySelector("form")!).get("nome")).toBe("Ana");
  });

  it("funciona com register do react-hook-form", async () => {
    const onValid = vi.fn();
    function Form() {
      const { register, handleSubmit } = useForm<{ nome: string }>();
      return <form onSubmit={handleSubmit(onValid)}><Field label="Nome" {...register("nome")} /></form>;
    }
    const { container } = render(<Form />);
    fireEvent.input(screen.getByLabelText("Nome"), { target: { value: "Ana" } });
    fireEvent.submit(container.querySelector("form")!);
    await vi.waitFor(() => expect(onValid).toHaveBeenCalledWith({ nome: "Ana" }, expect.anything()));
  });
});
