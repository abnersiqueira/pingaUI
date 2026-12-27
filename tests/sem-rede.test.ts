import { globSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";

// O e2e rede.spec.ts abre as páginas; aqui fica o que uma página parada não mostraria.
it("nem a biblioteca nem os exemplos trazem imagem, fonte ou dado de outro endereço", () => {
  const externo = /(?:\bsrc(?:Set)?=\{?|\bsrc: |url\(|@import |fetch\(|image: )\s*["'`]?https?:\/\//;
  const achados = globSync(["src/**/*.{ts,tsx,css}", "vitrine/src/**/*.{ts,tsx,css}", "vitrine/index.html"]).filter(f => externo.test(readFileSync(f, "utf8")));
  expect(achados).toEqual([]);
});
