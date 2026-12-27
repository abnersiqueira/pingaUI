// Mede cada exportação sozinha e falha quando o código próprio passa dos limites da spec.
// "com dependências" (sem React) é só informativo.
import { build } from "esbuild";
import { globSync, readFileSync } from "node:fs";
import { relative } from "node:path";
import { gzipSync } from "node:zlib";

const pkg = JSON.parse(readFileSync("package.json", "utf8"));
const external = [...Object.keys(pkg.dependencies), ...Object.keys(pkg.peerDependencies), "react/jsx-runtime"];
const limits = { Button: 3, ActionButton: 4, ActionSwap: 4, Toaster: 4.75, DataTable: 15, Badge: 3.9, Avatar: 1.9, Skeleton: 1.9, EmptyState: 2.35, MetricCard: 4.25 };
// Componente novo declara o limite no próprio documento: <!-- peso: Nome 15, Outro 2 -->
const novos = globSync("docs/componentes/*.md").sort().flatMap(f => readFileSync(f, "utf8").match(/^<!-- peso: (.*) -->$/m)?.[1].split(", ") ?? []).map(p => { const [nome, kb] = p.split(" "); limits[nome] = Number(kb); return nome; });
let failed = false;
// Cada campo com formato: até 3 KB acima do Field. Telefone e R$ têm mais regras, e levam 3,25.
const campos = ["CpfField", "CnpjField", "CepField", "PhoneField", "MoneyField"];
const funcoes = "formatCpf, formatCnpj, formatPhone, formatCep, formatMoney, isValidCpf, isValidCnpj, isValidPhone, isValidCep, parsePhone";
limits[funcoes] = 2;
const report = (name, bytes, limit, total, depois) => {
  const over = limit && bytes > limit * 1024;
  failed ||= Boolean(over);
  console.log(`${name.padEnd(14)} ${(bytes / 1024).toFixed(2).padStart(6)} KB${limit ? `  limite ${limit} KB ${over ? "ESTOUROU" : "ok"}` : ""}${total ? `  com dependências ${(total / 1024).toFixed(1)} KB` : ""}${depois ? `  sob demanda ${(depois / 1024).toFixed(2)} KB` : ""}`);
};

for (const name of ["Button", "ActionButton", "ActionSwap", "CopyButton", "ThemeSwitch", "applyTheme", "Field", ...campos, funcoes, "Dialog", "Toaster", "toast", "DataTable", "Badge", "Avatar", "Skeleton", "EmptyState", "MetricCard", "Accordion", "Select", "LineChart", "RichTextEditor", ...novos]) {
  // Conta o que se baixa junto com a peça. O que ela só pede quando alguém usa (import()) sai à parte.
  const bundle = async external => {
    const { outputFiles, metafile } = await build({
      stdin: { contents: `export { ${name} } from "./dist/index.js";`, resolveDir: "." },
      bundle: true, minify: true, format: "esm", write: false, external, logLevel: "error",
      splitting: true, outdir: "saida", metafile: true, define: { "process.env.NODE_ENV": '"production"' },
    });
    const texto = new Map(outputFiles.map(f => [relative(".", f.path).replaceAll("\\", "/"), f.text])), junto = new Set(), depois = new Set();
    const seguir = arquivo => { if (junto.has(arquivo)) return; junto.add(arquivo); for (const i of metafile.outputs[arquivo].imports) if (!i.external) { if (i.kind === "dynamic-import") depois.add(i.path); else seguir(i.path); } };
    seguir(Object.keys(metafile.outputs).find(f => metafile.outputs[f].entryPoint === "<stdin>"));
    const juntar = arquivos => [...arquivos].map(f => texto.get(f)).join("");
    return [juntar(junto), juntar(depois)];
  };
  const [[code, depois], [full]] = await Promise.all([bundle(external), bundle(["react", "react-dom", "react/jsx-runtime"])]);
  const bytes = gzipSync(code).length;
  if (name === "Field") for (const campo of campos) limits[campo] = +(bytes / 1024 + (/Phone|Money/.test(campo) ? 3.25 : 3)).toFixed(2);
  report(name === funcoes ? "10 funções" : name, bytes, limits[name], gzipSync(full).length, depois && gzipSync(depois).length);
  if (name === "Button" && /aria-rowcount|aria-roledescription/.test(code)) { console.log("Button traz código de outros componentes"); failed = true; }
}
report("estilos.css", gzipSync(readFileSync("dist/estilos.css")).length, 85);
process.exit(failed ? 1 : 0);
