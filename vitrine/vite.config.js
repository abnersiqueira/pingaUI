import react from "@vitejs/plugin-react";
import { globSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { defineConfig } from "vite";
import pkg from "../package.json" with { type: "json" };

const docs = join(import.meta.dirname, "../docs/componentes");

/** O que a lista precisa de cada peça. Os documentos e os códigos, que pesam, só chegam na página de cada uma. */
function indice() {
  return globSync(`${docs}/*.md`).sort().map(caminho => {
    const md = readFileSync(caminho, "utf8"), slug = basename(caminho, ".md"), marca = nome => md.match(new RegExp(`^<!-- ${nome}: (.*) -->$`, "m"))?.[1] ?? "";
    const [, titulo = "", resumo = ""] = md.match(/^# (.+)\n+([\s\S]+?)\n\n/) ?? [];
    return {
      slug, titulo, resumo: resumo.replace(/\s+/g, " "), termos: marca("busca"), grupo: marca("grupo"),
      completo: md.includes("## Quando usar"),
      // A primeira linha de cada exemplo é um comentário com o título.
      exemplos: globSync(join(import.meta.dirname, "src/exemplos", slug, "*.tsx")).sort().map(f => ({ arquivo: `./exemplos/${slug}/${basename(f)}`, titulo: readFileSync(f, "utf8").trim().split("\n")[0].replace("// ", "") })),
    };
  });
}

/** Um HTML por endereço: a hospedagem responde 200, e buscadores e prévias de link recebem título e resumo próprios. */
function paginas() {
  let saida, raiz = "/";
  return {
    name: "paginas", apply: "build",
    configResolved(c) { saida = resolve(c.root, c.build.outDir); raiz = c.base; },
    closeBundle() {
      const modelo = readFileSync(join(saida, "index.html"), "utf8"), marca = modelo.match(/<title>(.*)<\/title>/)[1], geral = modelo.match(/name="description" content="([^"]*)"/)[1];
      const texto = s => s.replace(/`/g, "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
      const ancora = s => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-");
      const pecas = indice(), grupos = [...new Set(pecas.map(p => p.grupo))];
      const lista = [
        { path: "", titulo: marca, resumo: geral },
        { path: "instalacao", titulo: "Instalação", resumo: `Como instalar o ${marca} em um projeto Vite ou Next.js.` },
        { path: "tema", titulo: "Tema", resumo: "Cores, formas, densidade e fonte: ajuste e copie o código." },
        { path: "movimento", titulo: "Movimento", resumo: "Tempos e curvas das animações." },
        { path: "formatos", titulo: "Formatos", resumo: "CPF, CNPJ, telefone, CEP e dinheiro: formatar e validar." },
        { path: "telas/atendimento", titulo: "Tela de atendimento", resumo: "Um sistema de atendimento inteiro, feito só com os componentes." },
        ...grupos.map(g => ({ path: `categorias/${ancora(g)}`, titulo: g, resumo: `${g}: ${pecas.filter(p => p.grupo === g).map(p => p.titulo).join(", ")}.` })),
        ...pecas.map(p => ({ path: `componentes/${p.slug}`, titulo: p.titulo, resumo: p.resumo })),
      ];
      // `homepage` só existe no pacote público: sem ela não há endereço completo para apontar.
      const site = pkg.homepage?.replace(/\/?$/, "/");
      const html = ({ path, titulo, resumo }) => {
        const nome = titulo === marca ? marca : `${texto(titulo)} · ${marca}`;
        return modelo.replace(/<title>.*<\/title>/, () => `<title>${nome}</title>`).replace(geral, () => texto(resumo))
          .replace("</head>", () => `  <meta property="og:title" content="${nome}" />\n    <meta property="og:description" content="${texto(resumo)}" />\n${site ? `    <link rel="canonical" href="${site}${path}" />\n    <meta property="og:url" content="${site}${path}" />\n    <meta property="og:image" content="${site}previa.png" />\n    <meta name="twitter:card" content="summary_large_image" />\n` : ""}  </head>`);
      };
      for (const p of lista) {
        const arquivo = join(saida, `${p.path || "index"}.html`);
        mkdirSync(dirname(arquivo), { recursive: true });
        writeFileSync(arquivo, html(p));
      }
      writeFileSync(join(saida, "404.html"), modelo.replace("</head>", '  <meta name="robots" content="noindex" />\n  </head>'));
      if (site) writeFileSync(join(saida, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${lista.map(p => `<url><loc>${site}${p.path}</loc></url>`).join("\n")}\n</urlset>\n`);
      console.log(`${lista.length} páginas em ${raiz}`);
    },
  };
}

const id = "virtual:indice";
// A vitrine lê os textos de ../docs/componentes e do ../README.md.
export default defineConfig({
  plugins: [react(), paginas(), { name: "indice", resolveId: nome => (nome === id ? `\0${id}` : undefined), load: nome => (nome === `\0${id}` ? `export default ${JSON.stringify(indice())}` : undefined) }],
  // As peças pequenas que quase toda página usa vão juntas: eram dezenas de arquivos de menos de 1 KB.
  build: { rolldownOptions: { output: { codeSplitting: { groups: [{ name: "comum", test: /node_modules/, minShareCount: 8 }] } } } },
  server: { fs: { allow: [".."] } },
});
