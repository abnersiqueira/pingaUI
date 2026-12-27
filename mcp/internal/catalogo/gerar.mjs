// Escreve catalogo.json a partir dos documentos, dos exemplos e dos tipos da biblioteca. `--conferir` só compara.
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const aqui = dirname(fileURLToPath(import.meta.url)), raiz = join(aqui, "../../.."), src = join(raiz, "src") + "/";
const ts = createRequire(join(raiz, "package.json"))("typescript");
const ler = caminho => readFileSync(join(raiz, caminho), "utf8");
const secao = (md, titulo) => {
  const inicio = md.indexOf(`## ${titulo}\n`);
  if (inicio < 0) throw new Error(`seção "${titulo}" não encontrada`);
  const fim = md.indexOf("\n## ", inicio);
  return md.slice(inicio, fim < 0 ? undefined : fim).trimEnd();
};

// Mesma leitura de vitrine/src/catalogo.ts.
const componentes = readdirSync(join(raiz, "docs/componentes")).filter(a => a.endsWith(".md")).sort().map(arquivo => {
  const slug = arquivo.replace(".md", ""), doc = ler(`docs/componentes/${arquivo}`), pasta = `vitrine/src/exemplos/${slug}`;
  const resumo = doc.split("\n\n")[1]?.trim() ?? "";
  return {
    slug, titulo: doc.match(/^# (.*)$/m)?.[1] ?? "", grupo: doc.match(/^<!-- grupo: (.*) -->$/m)?.[1] ?? "",
    busca: doc.match(/^<!-- busca: (.*) -->$/m)?.[1] ?? "", resumo, demonstracao: /É uma demonstração/.test(resumo), nomes: [], doc,
    exemplos: (existsSync(join(raiz, pasta)) ? readdirSync(join(raiz, pasta)) : []).filter(a => a.endsWith(".tsx")).sort().map(a => {
      const [titulo, ...codigo] = ler(`${pasta}/${a}`).trim().split("\n");
      return { titulo: titulo.replace("// ", ""), codigo: codigo.join("\n") };
    }),
  };
});
const porSlug = Object.fromEntries(componentes.map(c => [c.slug, c]));

const cfg = ts.parseJsonConfigFileContent(ts.readConfigFile(join(raiz, "tsconfig.json"), ts.sys.readFile).config, ts.sys, raiz);
const entrada = join(raiz, "src/index.ts"), exemplo = join(aqui, "../servidor/guia/exemplo.tsx");
const programa = ts.createProgram([entrada, join(raiz, "node_modules/vite/client.d.ts"), exemplo], { ...cfg.options, paths: { "pingaui": [entrada] } });
const tipos = programa.getTypeChecker(), modulo = programa.getSourceFile(entrada);
const origem = simbolo => simbolo.declarations?.[0]?.getSourceFile().fileName ?? "";
const enxuto = (s, max) => (s = s.replace(/\/\*[^]*?\*\//g, "").replace(/\s+/g, " ").trim()).length > max ? `${s.slice(0, max)}…` : s;
const membros = t => (t = tipos.getNonNullableType(t)).isUnion() ? t.types : [t];

const formas = {}, nomeDaForma = new Map(), heranca = [];

/** Junta as propriedades de cada lado da união; só é obrigatória a que todos os lados exigem. */
function propriedades(lados) {
  const props = new Map();
  for (const lado of lados) for (const p of tipos.getPropertiesOfType(lado)) props.set(p.name, [...(props.get(p.name) ?? []), p]);
  return [...props].map(([nome, vistos]) => ({ nome, vistos, obrigatorio: vistos.length === lados.length && vistos.every(p => !(p.flags & ts.SymbolFlags.Optional)) }));
}

function campo({ vistos, obrigatorio }) {
  const lados = vistos.map(p => tipos.getTypeOfSymbolAtLocation(p, modulo)), partes = lados.flatMap(membros);
  const aceitaTexto = partes.some(t => t.flags & (ts.TypeFlags.TypeParameter | ts.TypeFlags.IndexedAccess | ts.TypeFlags.Conditional | ts.TypeFlags.TemplateLiteral) || tipos.isTypeAssignableTo(tipos.getStringType(), t));
  const escrito = vistos.map((p, i) => (origem(p).startsWith(src) && p.declarations[0].type?.getText()) || tipos.typeToString(tipos.getNonNullableType(lados[i]), undefined, ts.TypeFormatFlags.NoTruncation));
  const tipo = [...new Set(escrito)].join(" | ").replace(/ \| undefined$/, "");
  // Na ordem em que o tipo foi escrito: a do TypeScript muda com o resto do programa.
  const valores = [...new Set(partes.filter(t => t.isStringLiteral()).map(t => t.value))].sort((a, b) => tipo.indexOf(`"${a}"`) - tipo.indexOf(`"${b}"`) || (a < b ? -1 : 1));
  const saida = { tipo: enxuto(tipo, 160) };
  if (obrigatorio) saida.obrigatorio = true;
  if (!aceitaTexto) { saida.semTexto = true; if (valores.length) saida.valores = valores; }
  const lista = partes.length === 1 && (tipos.isArrayType(partes[0]) || tipos.isTupleType(partes[0]));
  const f = forma(lista ? membros(tipos.getTypeArguments(partes[0])[0] ?? partes[0]) : partes, vistos[0].name);
  if (f) { saida.forma = f; if (lista) saida.lista = true; }
  return saida;
}

/** Nome da forma de um objeto que a biblioteca define, ou nada quando o tipo vem de fora (ReactNode, Date). */
function forma(partes, sugestao) {
  const objetos = partes.filter(t => t.flags & (ts.TypeFlags.Object | ts.TypeFlags.Intersection));
  const nossa = t => !t.getCallSignatures().length && !tipos.isArrayType(t) && !tipos.getIndexInfosOfType(t).length
    && tipos.getPropertiesOfType(t).length > 0 && tipos.getPropertiesOfType(t).every(p => origem(p).startsWith(src));
  if (!objetos.length || !objetos.every(nossa)) return;
  return guardar(objetos, objetos.map(o => o.aliasSymbol?.name ?? o.symbol?.name).find(n => n && !/^(__|Partial$|Omit$|Pick$)/.test(n)) ?? sugestao, propriedades(objetos));
}

function guardar(lados, sugestao, props) {
  const chave = lados.map(l => l.id).join();
  if (nomeDaForma.has(chave)) return nomeDaForma.get(chave);
  let nome = sugestao;
  for (let i = 2; formas[nome]; i++) nome = `${sugestao}${i}`;
  nomeDaForma.set(chave, nome); // antes dos campos: há tipos que contêm a si mesmos
  formas[nome] = {};
  for (const p of props) formas[nome][p.nome] = campo(p);
  return nome;
}

const exportados = {};
const publicos = tipos.getExportsOfModule(tipos.getSymbolAtLocation(modulo)).sort((a, b) => a.name < b.name ? -1 : 1);
function registrar(nome, simbolo, tipo) {
  const slug = relative(join(raiz, "src/componentes"), origem(simbolo)).split("/")[0], e = exportados[nome] = { slug: porSlug[slug] ? slug : "", tipo: "tipo", herda: -1 };
  if (!tipo) return;
  porSlug[slug]?.nomes.push(nome);
  const assinatura = tipo.getCallSignatures()[0], alvo = assinatura?.parameters[0] && tipos.getTypeOfSymbolAtLocation(assinatura.parameters[0], modulo);
  if (assinatura && /^[A-Z]/.test(nome.split(".").at(-1))) {
    e.tipo = "componente";
    // key e ref o React aceita em todos.
    const lados = alvo ? membros(alvo) : [], props = propriedades(lados).filter(p => !["key", "ref"].includes(p.nome));
    const doReact = props.filter(p => origem(p.vistos[0]).includes("/@types/react/") && p.nome !== "children");
    const herdadas = doReact.length > 50 ? doReact.map(p => p.nome) : [];
    if (herdadas.length) {
      // Quem consulta já aceita nome com hífen e os onXxxCapture.
      const curtas = herdadas.filter(n => !/-|Capture$/.test(n)).sort(), chave = curtas.join();
      e.herda = heranca.findIndex(h => h.join() === chave);
      if (e.herda < 0) e.herda = heranca.push(curtas) - 1;
    }
    if (props.length) e.forma = guardar(lados, `${nome}Props`, props.filter(p => !herdadas.includes(p.nome)));
    // Dialog.Close e afins
    for (const p of tipos.getPropertiesOfType(tipo)) if (/^[A-Z]/.test(p.name) && !nome.includes(".")) registrar(`${nome}.${p.name}`, simbolo, tipos.getTypeOfSymbolAtLocation(p, modulo));
    return;
  }
  e.tipo = assinatura ? "funcao" : "valor";
  e.assinatura = enxuto(tipos.typeToString(tipo, undefined, ts.TypeFormatFlags.NoTruncation), 500);
  if (alvo) { const f = forma(membros(alvo), `${nome}Opcoes`); if (f) e.forma = f; }
}
for (const p of publicos) {
  const s = p.flags & ts.SymbolFlags.Alias ? tipos.getAliasedSymbol(p) : p;
  registrar(p.name, s, s.flags & ts.SymbolFlags.Value ? tipos.getTypeOfSymbolAtLocation(s, modulo) : null);
}

const readme = ler("README.md"), regras = ler("docs/regras-de-interface.md");
// Uma entrada por linha, para o diff mostrar o que mudou.
const linhas = o => `{\n${Object.keys(o).sort().map(k => `${JSON.stringify(k)}:${JSON.stringify(o[k])}`).join(",\n")}\n}`;
const variaveis = [...new Set(ler("src/tema/tema.css").match(/--g-[a-z0-9-]+(?=\s*:)/g))].sort();
const saida = `{"versao":${JSON.stringify(JSON.parse(ler("package.json")).version)},
"componentes":[\n${componentes.map(c => JSON.stringify(c)).join(",\n")}\n],
"exportados":${linhas(exportados)},
"formas":${linhas(formas)},
"heranca":[\n${heranca.map(h => JSON.stringify(h)).join(",\n")}\n],
"variaveis":${JSON.stringify(variaveis)},
"instalacao":${JSON.stringify(secao(readme, "Instalação"))},
"uso":${JSON.stringify(secao(readme, "Uso"))},
"cor":${JSON.stringify(secao(regras, "Cor"))},
"textos":${JSON.stringify(secao(regras, "Textos"))}}
`;
JSON.parse(saida);
const destino = join(aqui, "catalogo.json");
if (!process.argv.includes("--conferir")) writeFileSync(destino, saida);
else if (!existsSync(destino) || readFileSync(destino, "utf8") !== saida) {
  console.error("catalogo.json está desatualizado: rode `go generate ./...` em mcp/");
  process.exit(1);
}

// O exemplo do guia é copiado por agentes: precisa compilar com a biblioteca de hoje. Por último, porque a checagem muda a ordem das uniões.
const falhas = ts.getPreEmitDiagnostics(programa, programa.getSourceFile(exemplo));
if (falhas.length) {
  console.error(ts.formatDiagnostics(falhas, { getCanonicalFileName: f => f, getCurrentDirectory: () => raiz, getNewLine: () => "\n" }));
  process.exit(1);
}
