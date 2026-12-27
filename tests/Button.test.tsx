import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { Button } from "../src";

describe("Button", () => {
  it("é type=button por padrão e encaminha o ref", () => {
    const ref = createRef<HTMLButtonElement>();
    render(<Button ref={ref}>Salvar</Button>);
    expect(screen.getByRole("button")).toHaveAttribute("type", "button");
    expect(ref.current).toBe(screen.getByRole("button"));
  });

  it("carregando: avisa, não dispara e mantém o foco", async () => {
    const onClick = vi.fn();
    const { rerender } = render(<Button onClick={onClick}>Salvar</Button>);
    screen.getByRole("button").focus();
    rerender(<Button onClick={onClick} loading>Salvar</Button>);
    const button = screen.getByRole("button");
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(button).toHaveAttribute("aria-disabled", "true");
    expect(button).not.toBeDisabled();
    await userEvent.click(button);
    await userEvent.keyboard("{Enter}");
    expect(onClick).not.toHaveBeenCalled();
    expect(button).toHaveFocus();
  });

  it("carregando não envia o formulário", async () => {
    const onSubmit = vi.fn(e => e.preventDefault());
    render(<form onSubmit={onSubmit}><Button type="submit" loading>Enviar</Button></form>);
    await userEvent.click(screen.getByRole("button"));
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("desabilitado não dispara", async () => {
    const onClick = vi.fn();
    render(<Button disabled onClick={onClick}>x</Button>);
    await userEvent.click(screen.getByRole("button"));
    expect(onClick).not.toHaveBeenCalled();
  });

  it("asChild usa o elemento filho", () => {
    render(<Button asChild><a href="/x">Ir</a></Button>);
    expect(screen.getByRole("link")).not.toHaveAttribute("type");
  });

  it("junta textos vizinhos num elemento só e deixa o ícone de fora", () => {
    const { container } = render(<Button><svg data-testid="icone" />Excluir {"Ana"} {2}</Button>);
    const textos = container.querySelectorAll("[data-text]");
    expect([...textos].map(t => t.textContent)).toEqual(["Excluir Ana 2"]);
    expect(textos[0]).not.toContainElement(screen.getByTestId("icone"));
  });
  it("espaço solto entre dois elementos não vira texto", () => {
    const { container } = render(<Button><svg />{" "}<b>Salvar</b></Button>);
    expect(container.querySelector("[data-text]")).toBeNull();
  });
  it("com asChild, o texto e o indicador ficam dentro do link", () => {
    const erros = vi.spyOn(console, "error").mockImplementation(() => {});
    render(<Button asChild loading><a href="/x">Ir</a></Button>);
    const link = screen.getByRole("link", { name: "Ir" });
    expect(link.querySelector("[data-text]")).toHaveTextContent("Ir");
    expect(link.querySelector("[data-spinner]")).not.toBeNull();
    expect(erros).not.toHaveBeenCalled();
  });

  it("o indicador entra no primeiro carregamento e fica, para sumir sem salto", () => {
    const { container, rerender } = render(<Button>Salvar</Button>);
    const indicador = () => container.querySelector("[data-spinner]");
    expect(indicador()).toBeNull();
    rerender(<Button loading>Salvar</Button>);
    expect(indicador()).toHaveAttribute("data-spinning");
    expect(screen.getByRole("button")).toHaveAccessibleName("Salvar");
    rerender(<Button>Salvar</Button>);
    expect(indicador()).not.toHaveAttribute("data-spinning");
  });
  it("showSpinner=false não mostra o indicador nem esconde o texto", () => {
    const { container } = render(<Button loading showSpinner={false}>Salvar</Button>);
    expect(container.querySelector("[data-spinner], [data-covered]")).toBeNull();
  });
  it("iconOnly exige nome acessível", () => {
    render(<Button iconOnly aria-label="Adicionar"><svg /></Button>);
    expect(screen.getByRole("button", { name: "Adicionar" })).toBeInTheDocument();
    // @ts-expect-error sem nome acessível não compila
    void <Button iconOnly><svg /></Button>;
  });

  it.each(["disabled", "loading"] as const)("asChild com %s barra o clique do link e do filho", prop => {
    const own = vi.fn(), child = vi.fn();
    render(<Button asChild onClick={own} {...{ [prop]: true }}><a href="#x" onClick={child}>Ir</a></Button>);
    const link = screen.getByRole("link");
    expect(fireEvent.click(link)).toBe(false);
    // Botão do meio: abriria o link em outra aba.
    expect(fireEvent(link, new MouseEvent("auxclick", { bubbles: true, cancelable: true, button: 1 }))).toBe(false);
    expect(own).not.toHaveBeenCalled();
    expect(child).not.toHaveBeenCalled();
    expect(link).toHaveAttribute("aria-disabled", "true");
    expect(link).not.toHaveAttribute("disabled");
  });
});
