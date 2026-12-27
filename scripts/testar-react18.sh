#!/usr/bin/env bash
# Monta a vitrine com React 18.2 e abre todos os exemplos: o pacote declara react >=18.2.
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
versao="${1:-18.2.0}"
dir="$(mktemp -d)"
servidor=""
trap '[ -z "$servidor" ] || kill "$servidor" 2>/dev/null || true; rm -rf "$dir"' EXIT
cd "$root" && npm run build >/dev/null && tgz="$root/$(npm pack --silent)"
mkdir "$dir/vitrine" && cp -r docs README.md package.json "$dir/"
(cd vitrine && tar --exclude=node_modules --exclude=dist --exclude=pinga.tgz -cf - .) | tar -xf - -C "$dir/vitrine"
cd "$dir/vitrine" && cp "$tgz" pinga.tgz
node -e 'const f="package.json",p=JSON.parse(fs.readFileSync(f));p.dependencies={...p.dependencies,"pingaui":"file:pinga.tgz",react:process.argv[1],"react-dom":process.argv[1]};fs.writeFileSync(f,JSON.stringify(p))' "$versao"
npm install --silent --no-audit --no-fund
node --input-type=module -e '
import { createElement as h, version } from "react"; import { renderToString } from "react-dom/server"; import { Button } from "pingaui";
if (!renderToString(h(Button, null, "Salvar")).includes("Salvar")) throw new Error("não desenhou no servidor");
console.log("React", version, "importa e desenha no servidor");'
# Com o React de desenvolvimento, para os avisos dele aparecerem no console.
NODE_ENV=development npx vite build --logLevel error
npx vite preview --port 4189 --strictPort >/dev/null 2>&1 & servidor=$!
NODE_PATH="$root/node_modules" DOCS="$dir/docs/componentes" node -e '
const { chromium } = require("@playwright/test"), { readdirSync } = require("fs");
(async () => {
  const slugs = readdirSync(process.env.DOCS).map(f => f.replace(".md", "")), total = slugs.length, erros = [];
  const browser = await chromium.launch();
  for (let i = 0; i < 80; i++) { try { await fetch("http://localhost:4189"); break; } catch { await new Promise(r => setTimeout(r, 100)); } }
  await Promise.all(Array.from({ length: 12 }, async () => {
    const page = await browser.newPage(); let slug; page.setDefaultTimeout(8000);
    page.on("pageerror", e => erros.push(slug + ": " + e.message));
    page.on("console", m => { if (m.type() === "error") erros.push(slug + ": " + m.text().slice(0, 300)); });
    while ((slug = slugs.pop())) { try { await page.goto("http://localhost:4189/componentes/" + slug); await page.getByRole("heading", { level: 1 }).waitFor(); } catch { erros.push(slug + ": a página não abriu"); } await page.waitForTimeout(250); }
  }));
  await browser.close();
  if (erros.length) { console.error([...new Set(erros)].join("\n")); process.exit(1); }
  console.log(total + " componentes abrem sem erro no console");
})().catch(e => { console.error(e.message); process.exit(1); });
'
