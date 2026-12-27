// Reescreve a seção "Propriedades" de docs/componentes/*.md a partir dos tipos em src/componentes, só dos que têm um só arquivo com o nome da pasta e a tabela sem descrição; os outros têm a tabela escrita à mão. Rodar depois de mudar uma propriedade.
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import ts from "typescript";

const celula = s => s.replace(/\/\*[^]*?\*\//g, "").replace(/\s+/g, " ").trim().replaceAll("|", "\\|");
const linha = (nome, tipo, padrao) => `| \`${nome}\` | \`${celula(tipo)}\` | ${padrao} |`;

for (const arquivo of readdirSync("docs/componentes")) {
  const slug = arquivo.replace(".md", "");
  const fonte = `src/componentes/${slug}/${slug}.tsx`;
  // Pela lista da pasta: no Mac, existsSync também acharia Button.tsx.
  if (!readdirSync(`src/componentes/${slug}`).includes(`${slug}.tsx`) || readFileSync(`docs/componentes/${arquivo}`, "utf8").includes("| Padrão | Descrição |")) continue;
  const abrir = caminho => ts.createSourceFile(caminho, readFileSync(caminho, "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const sf = abrir(fonte), exporta = no => no.modifiers?.some(m => m.kind === ts.SyntaxKind.ExportKeyword);
  // O tipo pode morar num arquivo ao lado e sair por `export … from "./ao-lado"`.
  const declaracoes = sf.statements.flatMap(no => {
    if (!ts.isExportDeclaration(no) || !no.moduleSpecifier?.text.startsWith("./")) return exporta(no) ? [no] : [];
    const base = `src/componentes/${slug}/${no.moduleSpecifier.text.slice(2)}`, vizinho = [".ts", ".tsx"].map(f => base + f).find(existsSync), nomes = no.exportClause?.elements?.map(e => e.name.text);
    return vizinho ? abrir(vizinho).statements.filter(v => exporta(v) && (!nomes || nomes.includes(v.name?.text ?? v.declarationList?.declarations[0].name.text))) : [];
  });
  const publicos = new Set(declaracoes.flatMap(no => no.declarationList?.declarations.map(d => d.name.text) ?? []));
  const caminho = `docs/componentes/${arquivo}`, [md, resto = ""] = readFileSync(caminho, "utf8").split("\n## Propriedades\n"), depois = resto.indexOf("\n## ");
  // Um padrão que o código resolve mais adiante, fora do parâmetro, fica como já estava escrito.
  const escritos = Object.fromEntries(resto.split("\n### ").flatMap(t => t.split("\n").filter(l => l.startsWith("| `")).map(l => [`${t.split("\n")[0].replace("### ", "")}.${l.split("`")[1]}`, l.split(" | ").at(-1).replace(/ \|$/, "")])));
  const padroes = {}, tabelas = [];
  // Os padrões estão na desestruturação do parâmetro tipado com a mesma interface.
  const visitar = no => {
    if (ts.isFunctionLike(no)) {
      const p = no.parameters[0];
      if (p && ts.isObjectBindingPattern(p.name)) {
        // forwardRef<Elemento, Props>(function …) guarda o tipo na chamada.
        const tipo = p.type?.getText() ?? (ts.isCallExpression(no.parent) ? no.parent.typeArguments?.[1]?.getText() : "") ?? "";
        for (const e of p.name.elements) if (e.initializer) (padroes[/\w+Props/.exec(tipo)?.[0] ?? tipo.replace(/<.*/s, "")] ??= {})[(e.propertyName ?? e.name).getText()] = e.initializer.getText();
      }
    }
    ts.forEachChild(no, visitar);
  };
  visitar(sf);
  for (const no of declaracoes) {
    const corpo = ts.isInterfaceDeclaration(no) ? no : ts.isTypeAliasDeclaration(no) && ts.isTypeLiteralNode(no.type) ? no.type : null;
    if (!corpo?.members.length) continue;
    const nome = no.name.text;
    const linhas = corpo.members.filter(m => m.name).map(m => {
      const chave = m.name.getText(), padrao = padroes[nome]?.[chave];
      return linha(chave, m.type?.getText() ?? "", padrao && padrao.length < 60 && (/^(true|false|null)$/.test(padrao) || !/^[a-z]\w*$/i.test(padrao) || publicos.has(padrao)) ? `\`${celula(padrao)}\`` : !m.questionToken ? "obrigatória" : padrao || escritos[`${nome}.${chave}`] === "obrigatória" ? "–" : (escritos[`${nome}.${chave}`] ?? "–"));
    });
    const herda = no.heritageClauses?.map(h => h.types.map(t => `\`${celula(t.getText())}\``).join(", ")).join(", ");
    tabelas.push(`### ${nome}\n${herda ? `Aceita também as de ${herda}.\n\n` : ""}| Propriedade | Tipo | Padrão |\n|---|---|---|\n${linhas.join("\n")}`);
  }
  writeFileSync(caminho, `${md.trimEnd()}\n\n## Propriedades\n${tabelas.join("\n\n") || "Sem propriedades próprias: os componentes aceitam as do Radix ou do elemento HTML."}\n${depois < 0 ? "" : resto.slice(depois)}`);
}
