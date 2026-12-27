import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { UsageMeter } from "../src";

// O jsdom não tem.
vi.stubGlobal("IntersectionObserver", class { observe() {} unobserve() {} disconnect() {} });

const montar = () => {
  render(<><UsageMeter label="Espaço" limit={50} unit="GB" segments={[{ id: "a", label: "Arquivos", value: 12 }, { id: "b", label: "Conversas", value: 6 }]} /><button>fora</button></>);
  return screen.getByRole("button", { name: /^Arquivos/ });
};
const realce = (b: HTMLElement) => b.getAttribute("data-highlight");
/** No toque não há ponteiro parado em cima: só o clique e o foco que ele traz. */
const tocar = (b: HTMLElement) => { fireEvent.pointerDown(b, { pointerType: "touch" }); b.focus(); fireEvent.click(b); };

it("no toque, o segundo toque tira o realce, mesmo com o foco no botão", () => {
  const b = montar();
  tocar(b);
  expect(realce(b)).toBe("on");
  tocar(b);
  expect(b).toHaveFocus();
  expect(realce(b)).toBeNull();
  expect(b).toHaveAttribute("aria-pressed", "false");
});
it("tocar fora solta o realce", () => {
  const b = montar();
  tocar(b);
  fireEvent.pointerDown(screen.getByText("fora"), { pointerType: "touch" });
  b.blur();
  expect(realce(b)).toBeNull();
});
it("no teclado, o foco mostra, Enter prende e Esc solta", async () => {
  const b = montar(), pessoa = userEvent.setup();
  await pessoa.tab();
  expect(b).toHaveFocus();
  expect(realce(b)).toBe("on");
  await pessoa.keyboard("{Enter}{ArrowRight}{Escape}");
  await pessoa.click(screen.getByText("fora"));
  expect(realce(b)).toBeNull();
});
