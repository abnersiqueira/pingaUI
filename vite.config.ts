import react from "@vitejs/plugin-react";
import { globSync } from "node:fs";
import { relative } from "node:path";
import { defineConfig } from "vite";
import dts from "vite-plugin-dts";
import pkg from "./package.json" with { type: "json" };

const external = [...Object.keys(pkg.peerDependencies), ...Object.keys(pkg.dependencies)];

// O número do arquivo na lista em ordem alfabética: dois caracteres por módulo, sem repetir, e o mesmo a cada montagem.
const modulos = globSync("src/**/*.module.css", { cwd: import.meta.dirname }).map(m => m.replaceAll("\\", "/")).sort();

export default defineConfig({
  plugins: [react(), dts({ include: ["src"], entryRoot: "src", compilerOptions: { noEmit: false, rootDir: "src" } })],
  css: {
    modules: {
      generateScopedName: (nome, arquivo) => {
        // Por arquivo, e não por classe: repetido, comprime melhor. Curto: são quase 200 arquivos, e cada letra a mais pesa em todos.
        const numero = modulos.indexOf(relative(import.meta.dirname, arquivo).replaceAll("\\", "/")).toString(36).padStart(2, "0");
        return `_${nome}_${numero}`;
      },
    },
  },
  build: {
    lib: { entry: { index: "src/index.ts" }, formats: ["es"], cssFileName: "estilos" },
    cssCodeSplit: false,
    cssMinify: true,
    minify: false,
    rollupOptions: {
      external: id => external.some(name => id === name || id.startsWith(`${name}/`)),
      output: { preserveModules: true, preserveModulesRoot: "src", entryFileNames: "[name].js" },
    },
  },
});
