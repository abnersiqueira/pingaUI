// Monta em mcp/npm/dist os pacotes npm do MCP e testa o deste sistema. Não publica nada.
// Nome, versão, licença e registro saem do package.json da raiz: o MCP acompanha a biblioteca.
import { execFileSync, spawn } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { once } from "node:events";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";

const raiz = fileURLToPath(new URL("../../", import.meta.url));
const go = join(raiz, "mcp");
const saida = join(go, "npm/dist");
const ler = (...p) => readFileSync(join(...p), "utf8");
const rodar = (cmd, args, opcoes) => execFileSync(cmd, args, { cwd: go, encoding: "utf8", stdio: ["pipe", "pipe", "inherit"], ...opcoes });
const npm = (args, cwd) => rodar("npm", args, { cwd, shell: process.platform === "win32" });

const { name, version, license, repository, publishConfig } = JSON.parse(ler(raiz, "package.json"));
const nome = `${name}-mcp`;
const comum = { version, license, repository, publishConfig };
const sistemas = ["darwin-arm64", "darwin-x64", "linux-arm64", "linux-x64", "win32-arm64", "win32-x64"];

// Sem as dependências, o teste que compara o catálogo com a biblioteca é pulado, e sairia um catálogo velho.
if (!existsSync(join(raiz, "node_modules/typescript"))) throw new Error("rode `npm ci` na raiz antes");
rodar("go", ["test", "./..."]);

// O binário leva código das bibliotecas Go e, no catálogo, exemplos com código de terceiros: os avisos vão junto.
const modulos = rodar("go", ["list", "-deps", "-f", "{{with .Module}}{{if not .Main}}{{.Path}}\t{{.Dir}}{{end}}{{end}}", "./cmd/pinga-mcp"]);
const avisos = [ler(raiz, "THIRD_PARTY_NOTICES.md")];
for (const linha of [...new Set(modulos.split("\n").filter(Boolean))].sort()) {
  const [modulo, pasta] = linha.split("\t");
  const notice = existsSync(join(pasta, "NOTICE")) ? "\n" + ler(pasta, "NOTICE") : "";
  avisos.push(`## ${modulo}\n\n${ler(pasta, "LICENSE")}${notice}`);
}

rmSync(saida, { recursive: true, force: true });
function pacote(pasta, manifesto, encher) {
  const destino = join(saida, pasta);
  mkdirSync(destino, { recursive: true });
  writeFileSync(join(destino, "package.json"), JSON.stringify({ ...manifesto, ...comum }, null, 2) + "\n");
  if (existsSync(join(raiz, "LICENSE"))) copyFileSync(join(raiz, "LICENSE"), join(destino, "LICENSE"));
  encher(destino);
  return join(saida, JSON.parse(npm(["pack", "--json", "--pack-destination", saida], destino))[0].filename);
}

const prontos = {};
for (const sistema of sistemas) {
  const [os, cpu] = sistema.split("-");
  prontos[sistema] = pacote(sistema, { name: `${nome}-${sistema}`, description: `Binário do ${nome} para ${sistema}`, os: [os], cpu: [cpu] }, (destino) => {
    const env = { ...process.env, CGO_ENABLED: "0", GOOS: os === "win32" ? "windows" : os, GOARCH: cpu === "x64" ? "amd64" : cpu };
    rodar("go", ["build", "-trimpath", "-ldflags", `-s -w -X main.versao=${version}`, "-o", join(destino, os === "win32" ? "mcp.exe" : "mcp"), "./cmd/pinga-mcp"], { env });
    writeFileSync(join(destino, "THIRD_PARTY_NOTICES.md"), avisos.join("\n\n"));
  });
}
const principal = pacote("principal", {
  name: nome, description: "Servidor MCP que ensina agentes de código a montar telas com o pingaUI", type: "module",
  bin: { [nome.split("/").pop()]: "iniciar.mjs" }, files: ["iniciar.mjs"], engines: { node: ">=18" },
  optionalDependencies: Object.fromEntries(sistemas.map((s) => [`${nome}-${s}`, version])),
}, (destino) => {
  copyFileSync(join(go, "npm/iniciar.mjs"), join(destino, "iniciar.mjs"));
  const secao = ler(raiz, "README.md").match(/^## Agentes \(MCP\)\n([\s\S]*?)(?=^##)/m)[1];
  writeFileSync(join(destino, "README.md"), `# ${nome}\n\n${secao}`);
});

// Instala os arquivos que serão publicados e fala com o servidor, como um projeto faria.
const projeto = mkdtempSync(join(tmpdir(), "mcp-npm-"));
try {
  writeFileSync(join(projeto, "package.json"), '{"private":true}');
  npm(["install", "--offline", "--no-audit", "--no-fund", principal, prontos[`${process.platform}-${process.arch}`]], projeto);
  const pedido = { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "teste", version: "1" } } };
  const servidor = spawn("npx", ["--no", nome], { cwd: projeto, shell: process.platform === "win32", stdio: ["pipe", "pipe", "inherit"], timeout: 30_000 });
  const fim = once(servidor, "exit");
  servidor.stdin.write(JSON.stringify(pedido) + "\n"); // a entrada fica aberta até a resposta: ao fechar, o servidor sai
  let resposta = "";
  for await (const linha of createInterface({ input: servidor.stdout })) {
    resposta = linha;
    servidor.stdin.end();
  }
  const [codigo] = await fim;
  if (codigo !== 0 || !resposta) throw new Error(`o servidor instalado saiu com ${codigo}, e a resposta foi "${resposta}"`);
  const { serverInfo } = JSON.parse(resposta).result;
  if (serverInfo.version !== version) throw new Error(`o servidor instalado diz ${serverInfo.version}, e não ${version}`);
} finally {
  rmSync(projeto, { recursive: true, force: true });
}

console.log(`${nome} ${version}: instalado e testado em ${process.platform}-${process.arch}. Nada foi publicado.\nPara publicar, nesta ordem:`);
for (const arquivo of [...Object.values(prontos), principal]) console.log(`  npm publish ${arquivo} --access public`);
