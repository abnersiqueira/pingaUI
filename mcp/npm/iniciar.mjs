#!/usr/bin/env node
// Inicia o binário do sistema em que foi instalado. stdin e stdout são do protocolo MCP e passam direto.
import { spawn } from "node:child_process";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { name } = require("./package.json");
const pacote = `${name}-${process.platform}-${process.arch}`;

function falhar(motivo) {
  console.error(`${name}: ${motivo}`);
  process.exit(1);
}

let binario;
try {
  binario = require.resolve(`${pacote}/mcp${process.platform === "win32" ? ".exe" : ""}`);
} catch {
  falhar(`falta o pacote ${pacote}. Reinstale as dependências sem omitir as opcionais; se ele não existir no npm, este sistema não é atendido.`);
}
const filho = spawn(binario, process.argv.slice(2), { stdio: "inherit" });
for (const sinal of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(sinal, () => filho.kill(sinal));
filho.on("error", (e) => falhar(e.message));
filho.on("exit", (codigo) => process.exit(codigo ?? 1));
