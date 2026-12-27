import { existsSync, globSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const pkg = JSON.parse(readFileSync("package.json", "utf8"));

describe("pacote", () => {
  it("gera um CSS único com o tema escuro e o claro", () => {
    expect(existsSync("dist/estilos.css")).toBe(true);
    const css = readFileSync("dist/estilos.css", "utf8");
    expect(css).toMatch(/--g-bg:\s*#0d0e11/);
    expect(css).toMatch(/\[data-theme=("|')?light/);
  });

  it("todo componente mantém a diretiva de cliente, para o Next", () => {
    const files = globSync("src/{componentes,pecas,lib,tema,ia,graficos}/**/*.tsx").filter(f => /^["']use client["']/m.test(readFileSync(f, "utf8")));
    expect(files.length).toBeGreaterThan(130);
    for (const file of files) {
      const saida = file.replace("src", "dist").replace(".tsx", ".js");
      // Peça interna que nenhum componente usa não entra no pacote; componente entra sempre.
      if (!file.includes("componentes/") && !existsSync(saida)) continue;
      expect(readFileSync(saida, "utf8"), file).toMatch(/^["']use client["']/);
    }
  });

  it("as funções de formato rodam no servidor: sem diretiva de cliente e sem React", () => {
    const files = globSync("dist/formatos/**/*.js");
    expect(files.length).toBeGreaterThan(4);
    for (const file of files) expect(readFileSync(file, "utf8"), file).not.toMatch(/["']use client["']|from ["']react/);
  });

  it("o tema só define variáveis com o nome da casa, para não sobrescrever as do sistema", () => {
    const css = globSync("src/tema/*.css").map(f => readFileSync(f, "utf8").replace(/\/\*[^]*?\*\//g, "")).join("\n");
    // As privadas (--_x) ficam de fora.
    expect([...new Set(css.match(/(?<=[{;]\s*)--(?!g-|pinga-|_)[\w-]+(?=\s*:)/g))]).toEqual([]);
  });

  it("todo componente tem documento com categoria conhecida, e é exportado", () => {
    const grupos = readFileSync("vitrine/src/catalogo.ts", "utf8").match(/const resumos.*= \{([^}]*)\}/)![1]!;
    const pastas = globSync("src/componentes/*").map(p => p.split("/").at(-1)!).sort();
    expect(globSync("docs/componentes/*.md").map(p => p.split("/").at(-1)!.replace(".md", "")).sort()).toEqual(pastas);
    for (const slug of pastas) {
      expect(grupos, slug).toContain(`  ${readFileSync(`docs/componentes/${slug}.md`, "utf8").match(/^<!-- grupo: (.*) -->$/m)?.[1]}: "`);
      expect(readFileSync("src/index.ts", "utf8"), slug).toContain(`/componentes/${slug}/`);
    }
  });

  it("declara exportações, efeitos colaterais e dependência de React", () => {
    expect(pkg.exports["./estilos.css"]).toBe("./dist/estilos.css");
    expect(pkg.sideEffects).toEqual(["*.css"]);
    expect(pkg.files).toEqual(["dist", "THIRD_PARTY_NOTICES.md"]);
    expect(pkg.peerDependencies.react).toBe(">=18.2");
  });
});
