import { globSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";

// Cursor de texto que mostra onde a resposta está chegando: é um traço sozinho, e não a lateral de uma caixa.
const livres = ["[data-ponta]::after"];

it("nenhuma peça tem barra na lateral", () => {
  const barra = /border-(?:inline-start|inline-end|left|right)(?:-width)?:\s*(?:[2-9]|\d{2,})(?:\.\d+)?px|inset\s+-?[2-9]px\s+0(?:px)?[\s,;)]/;
  const achadas = globSync("{src,vitrine/src}/**/*.css").flatMap(f => readFileSync(f, "utf8").split("\n").filter(l => barra.test(l) && !livres.some(x => l.startsWith(x))).map(l => `${f}: ${l.trim().slice(0, 120)}`));
  expect(achadas).toEqual([]);
});
