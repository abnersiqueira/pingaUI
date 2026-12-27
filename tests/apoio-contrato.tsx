import { render } from "@testing-library/react";
import { createRef, type ReactElement, type Ref } from "react";
import { renderToString } from "react-dom/server";
import { expect, it } from "vitest";

interface Extras { ref: Ref<never>; className: string; style: { maxWidth: number }; classNames: Record<string, string>; "data-testid": string }

/** O contrato de personalização: vale para todo componente novo. `partes` são as chaves de `classNames`. `camada`: a peça só existe num portal, que o servidor não desenha. */
export function provarContrato(nome: string, desenhar: (extras: Extras) => ReactElement, partes: string[], { camada = false } = {}) {
  it(`${nome}: aceita ref, classe, estilo, atributos e uma classe por parte`, () => {
    const ref = createRef<HTMLElement>();
    render(desenhar({ ref: ref as Ref<never>, className: "de-fora", style: { maxWidth: 321 }, classNames: Object.fromEntries(partes.map(p => [p, `parte-${p}`])), "data-testid": "raiz" }));
    expect(ref.current).toBeInstanceOf(HTMLElement);
    expect(ref.current).toHaveClass("de-fora");
    expect(ref.current).toHaveStyle({ maxWidth: "321px" });
    expect(ref.current!.dataset.testid).toBe("raiz");
    for (const parte of partes) expect(document.querySelector(`.parte-${parte}`), parte).not.toBeNull();
  });
  it(`${nome}: desenha no servidor`, () => {
    const html = renderToString(desenhar({ ref: null, className: "de-fora", style: { maxWidth: 1 }, classNames: {}, "data-testid": "raiz" }));
    if (!camada) expect(html).toContain("de-fora");
  });
}
