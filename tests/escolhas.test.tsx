import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { BillingPrice, BillingToggle, Checkbox, ChipGroup, Combobox, histogram, MorphSelect, MultiSelect, RadioCards, RangeHistogramSlider, Rating, RulerSlider, SegmentedControl, Slider, ToggleGroup, ToggleGroupItem } from "../src";

const pessoa = userEvent.setup();
const abc = ["a", "b", "c"].map(value => ({ value, label: value.toUpperCase() }));

it("Checkbox: rótulo e descrição ligados à caixa; o meio-termo é anunciado", async () => {
  const mudou = vi.fn();
  render(<Checkbox label="Todos" description="Cinco pessoas" checked="indeterminate" onCheckedChange={mudou} />);
  const caixa = screen.getByRole("checkbox", { name: "Todos" });
  expect(caixa).toBePartiallyChecked();
  expect(caixa).toHaveAccessibleDescription("Cinco pessoas");
  await pessoa.click(screen.getByText("Todos"));
  expect(mudou).toHaveBeenCalledWith(true);
});

it("ToggleGroup de um só: escolher de novo não avisa nem solta; as setas só levam o foco e pulam o desligado", async () => {
  const mudou = vi.fn();
  render(<ToggleGroup label="Alinhar" defaultValue="a" onValueChange={mudou}><ToggleGroupItem value="a">A</ToggleGroupItem><ToggleGroupItem value="b" disabled>B</ToggleGroupItem><ToggleGroupItem value="c">C</ToggleGroupItem></ToggleGroup>);
  await pessoa.tab();
  await pessoa.keyboard("{Enter}");
  expect(mudou).not.toHaveBeenCalled();
  await pessoa.keyboard("{ArrowRight}");
  expect(screen.getByRole("radio", { name: "C" })).toHaveFocus();
  expect(screen.getByRole("radio", { name: "A" })).toBeChecked();
  await pessoa.keyboard("{Enter}");
  expect(mudou.mock.calls).toEqual([["c"]]);
});

it("ToggleGroup de vários liga e desliga cada um", async () => {
  const mudou = vi.fn();
  render(<ToggleGroup type="multiple" label="Estilo" defaultValue={["a"]} onValueChange={mudou}><ToggleGroupItem value="a">A</ToggleGroupItem><ToggleGroupItem value="b">B</ToggleGroupItem></ToggleGroup>);
  await pessoa.click(screen.getByRole("button", { name: "B" }));
  await pessoa.click(screen.getByRole("button", { name: "A" }));
  expect(mudou.mock.calls).toEqual([[["a", "b"]], [["b"]]]);
});

for (const [nome, papel, peca] of [
  ["SegmentedControl", "button", (f: (v: string) => void) => <SegmentedControl label="G" options={abc} value="a" onValueChange={f} />],
  ["BillingToggle", "radio", (f: (v: string) => void) => <BillingToggle options={abc} value="a" onValueChange={f} />],
] as const) it(`${nome}: uma parada no Tab, e as setas escolhem e dão a volta`, async () => {
  const mudou = vi.fn();
  render(<>{peca(mudou)}<button>depois</button></>);
  await pessoa.tab();
  await pessoa.keyboard("{ArrowLeft}");
  expect(mudou).toHaveBeenLastCalledWith("c");
  expect(screen.getByRole(papel, { name: "C" })).toHaveFocus();
  await pessoa.tab();
  expect(screen.getByText("depois")).toHaveFocus();
});

it("BillingPrice: preço, período, preço de antes e nota, com ponto de milhar em todos", () => {
  const { container, rerender } = render(<BillingPrice amount={1200} was={1500} period="por mês" note="R$ 14.400 por ano" />);
  expect(container.firstElementChild).toHaveTextContent("R$ 1.200por mêsantes R$ 1.500R$ 14.400 por ano");
  rerender(<BillingPrice amount={0} was={0} />);
  expect(container.firstElementChild).toHaveTextContent("R$ 0antes R$ 0");
});

it("RadioCards: vai no formulário, pula o desligado e diz por que ele está assim", async () => {
  const mudou = vi.fn();
  const { container } = render(<form><RadioCards aria-label="Plano" name="plano" onValueChange={mudou} options={[abc[0]!, { ...abc[1]!, disabled: true, disabledReason: "Só no anual" }, abc[2]!]} /></form>);
  const b = screen.getByRole("radio", { name: "B" });
  expect(b).toHaveAccessibleDescription("Só no anual");
  fireEvent.click(b);
  expect(mudou).not.toHaveBeenCalled();
  await pessoa.tab();
  await pessoa.keyboard(" {ArrowDown}");
  expect(mudou.mock.calls).toEqual([["a"], ["c"]]);
  expect(new FormData(container.querySelector("form")!).get("plano")).toBe("c");
});

it("Rating: teclado em meias estrelas, número direto, e tocar na nota atual a remove", async () => {
  const mudou = vi.fn();
  render(<Rating label="Atendimento" allowHalf defaultValue={2.5} onChange={mudou} />);
  await pessoa.tab();
  await pessoa.keyboard("{ArrowRight}{End}{ArrowRight}{Home}4");
  expect(mudou.mock.calls.flat()).toEqual([3, 5, .5, 4]);
  const quatro = screen.getByRole("radio", { name: "Ótimo, 4 de 5 estrelas" });
  expect(quatro).toHaveFocus();
  fireEvent.click(quatro);
  expect(mudou).toHaveBeenLastCalledWith(0);
  expect(screen.getByText("Nota removida")).toBeInTheDocument();
});

it("Rating só para ler é uma imagem com a nota no nome", () => {
  render(<Rating label="Atendimento" value={3.5} allowHalf readOnly />);
  expect(screen.getByRole("img", { name: "Atendimento: 3,5 de 5" })).toBeInTheDocument();
  expect(screen.queryByRole("radio")).toBeNull();
});

it("ChipGroup: uma ou várias, com o resto atrás de +N", async () => {
  const mudou = vi.fn(), { rerender } = render(<ChipGroup label="Canais" options={abc} value={["a"]} onValueChange={mudou} maxVisible={1} />);
  await pessoa.click(screen.getByRole("button", { name: "Mostrar mais 2" }));
  await pessoa.click(screen.getByRole("button", { name: "C" }));
  expect(mudou).toHaveBeenLastCalledWith(["a", "c"]);
  rerender(<ChipGroup label="Canais" multiple={false} options={abc} value={["a"]} onValueChange={mudou} />);
  await pessoa.click(screen.getByRole("button", { name: "C" }));
  expect(mudou).toHaveBeenLastCalledWith(["c"]);
});

const ponto = { pointerId: 1, button: 0, isPrimary: true, pointerType: "mouse" };
const agora = (i = 0) => screen.getAllByRole("slider")[i]!.getAttribute("aria-valuenow");

it("RangeHistogramSlider: conta os valores, e soltar encosta na borda de uma barra", () => {
  expect(histogram([0, 1, 2, 3, 4, 10, -1, 11], 0, 10, 5)).toEqual([2, 2, 1, 0, 1]);
  const firmou = vi.fn();
  render(<RangeHistogramSlider label="Preço" data={[12, 80, 33.5]} bins={4} defaultValue={[20, 50]} onValueCommit={firmou} />);
  const pista = document.querySelector("[data-slider]")!;
  fireEvent.pointerDown(pista, { ...ponto, clientX: .1 });
  fireEvent.pointerMove(pista, { ...ponto, clientX: .33 });
  expect(agora()).toBe("26");
  fireEvent.pointerUp(pista, { ...ponto, clientX: .33 });
  expect(firmou.mock.calls).toEqual([[[20, 50]]]);
  fireEvent.keyDown(screen.getAllByRole("slider")[0]!, { key: "End" });
  expect(agora()).toBe("49");
});

it("RulerSlider: arrastar a fita para a esquerda aumenta; Esc devolve sem confirmar; as casas decimais não sobram", () => {
  const firmou = vi.fn();
  render(<RulerSlider label="Peso" defaultValue={1} min={0} max={2} step={.1} unit="kg" onValueCommit={firmou} />);
  const regua = screen.getByRole("slider");
  fireEvent.pointerDown(regua, { ...ponto, clientX: 100 });
  fireEvent.pointerMove(regua, { ...ponto, clientX: 79 });
  expect(regua).toHaveAttribute("aria-valuetext", "1,2 kg");
  fireEvent.keyDown(regua, { key: "Escape" });
  expect(agora()).toBe("1");
  expect(firmou).not.toHaveBeenCalled();
  for (let i = 0; i < 3; i++) fireEvent.keyDown(regua, { key: "ArrowRight" });
  expect(agora()).toBe("1.3");
  expect(firmou).toHaveBeenLastCalledWith(1.3);
});

it("Slider de dois valores: um botão não passa do outro", () => {
  render(<Slider label="Faixa" defaultValue={[20, 40]} minStepsBetweenThumbs={5} />);
  fireEvent.keyDown(screen.getByRole("slider", { name: "Faixa, mínimo" }), { key: "End" });
  expect(agora()).toBe("35");
  expect(screen.getByRole("slider", { name: "Faixa, mínimo" })).toHaveAttribute("aria-valuemax", "35");
});

const opcao = (name: string) => screen.getByRole("option", { name, hidden: true });
const ativa = () => document.getElementById(screen.getByRole("combobox").getAttribute("aria-activedescendant") ?? "")?.textContent;
const frutas = [{ value: "ma", label: "Maçã" }, { value: "me", label: "Melão", disabled: true }, { value: "mg", label: "Manga" }, { value: "uv", label: "Uva" }];

it("MultiSelect: marca várias sem fechar, pula a desligada, e a letra leva à opção", async () => {
  const mudou = vi.fn();
  render(<MultiSelect label="Frutas" options={frutas} defaultValue={["ma"]} onValueChange={mudou} maxVisible={1} />);
  await pessoa.tab();
  await pessoa.keyboard("{ArrowDown}{ArrowDown}");
  expect(ativa()).toBe("Manga");
  await pessoa.keyboard("{Enter}u ");
  expect(mudou.mock.calls).toEqual([[["ma", "mg"]], [["ma", "mg", "uv"]]]);
  expect(screen.getByRole("combobox", { name: "Frutas Maçã, Manga, Uva" })).toHaveTextContent("Maçã+2");
  await pessoa.click(screen.getByRole("button", { name: "Limpar seleção" }));
  expect(mudou).toHaveBeenLastCalledWith([]);
});

it("MorphSelect: abre na escolhida, busca sem acento em rótulo e palavras, e avisa com a opção inteira", async () => {
  const mudou = vi.fn(), items = [{ label: "Frutas", options: frutas }, { value: "x", label: "Pão", keywords: "padaria" }];
  render(<form><MorphSelect label="Comida" name="c" searchable items={items} defaultValue="uv" onValueChange={mudou} /></form>);
  await pessoa.click(screen.getByRole("combobox"));
  const busca = document.querySelector<HTMLInputElement>("input[role=combobox]")!;
  expect(document.getElementById(busca.getAttribute("aria-activedescendant")!)).toHaveTextContent("Uva");
  expect(opcao("Melão")).toHaveAttribute("aria-disabled", "true");
  fireEvent.change(busca, { target: { value: "PADA" } });
  expect(screen.getByRole("status")).toHaveTextContent("1 opção");
  fireEvent.keyDown(busca, { key: "Enter" });
  expect(mudou).toHaveBeenCalledWith("x", items[1]);
  expect(new FormData(document.querySelector("form")!).get("c")).toBe("x");
});

it("Combobox acha sem acento, e a primeira seta para na escolhida", async () => {
  render(<Combobox label="Fruta" options={frutas} defaultValue="mg" />);
  await pessoa.click(screen.getByRole("combobox"));
  await pessoa.keyboard("{ArrowDown}");
  expect(ativa()).toBe("Manga");
  await pessoa.keyboard("maca");
  expect(screen.getAllByRole("option", { hidden: true }).map(o => o.textContent)).toEqual(["Maçã"]);
});
