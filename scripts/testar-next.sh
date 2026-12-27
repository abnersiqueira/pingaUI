#!/usr/bin/env bash
# Instala o pacote empacotado num app Next novo e compila.
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
dir="$(mktemp -d)"
trap 'rm -rf "$dir"' EXIT
cd "$root" && npm run build >/dev/null && tgz="$root/$(npm pack --silent)"
cd "$dir"
mkdir app
echo '{"name":"teste-next","private":true}' > package.json
npm i next@16 react@19 react-dom@19 "$tgz" >/dev/null
npm i -D typescript@6 @types/react@19 @types/node@26 >/dev/null
cat > app/layout.tsx <<'EOF'
import "pingaui/estilos.css";
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="pt-BR"><body>{children}</body></html>;
}
EOF
# Página de servidor usando componentes de cliente direto do pacote.
cat > app/page.tsx <<'EOF'
import { Accordion, Button, Calendar, CopyButton, CpfField, Dialog, DialogClose, Field, FileType, PingaProvider, InputGroup, Item, ItemGroup, Separator, Sidebar, SidebarContent, SidebarGroup, SidebarItem, SidebarProvider, Spinner, Trace, fileFamily, formatCpf, formatDuration, formatMoney, isValidPhone } from "pingaui";
import Tabela from "./tabela";
export default function Page() {
  return <main><Button>Salvar</Button><Button asChild><a href="/">Início</a></Button><CopyButton text="x">Copiar código</CopyButton><Field label="Nome" /><CpfField label="CPF" defaultValue="52998224725" /><p>{formatCpf("52998224725")} {formatMoney(10)} {String(isValidPhone("5511900000000"))}</p><Tabela /><ItemGroup label="Arquivos"><Item title="nota.pdf" href="/" description={fileFamily("nota.pdf")} media={<FileType name="nota.pdf" label="" />} /></ItemGroup><Separator>ou</Separator><Spinner label="Carregando" /><InputGroup label="Site" start="https://" /><SidebarProvider><Sidebar label="Sistema"><SidebarContent><SidebarGroup><SidebarItem href="/" active>Conversas</SidebarItem></SidebarGroup></SidebarContent></Sidebar></SidebarProvider><Trace steps={[{ id: "1", title: "Ler", status: "success", detail: formatDuration(1200) }]} /><PingaProvider><Accordion items={[{ title: "Pergunta", content: "Resposta" }]} /><Calendar /></PingaProvider><Dialog defaultOpen title="Janela"><DialogClose>Sair</DialogClose></Dialog></main>;
}
EOF
cat > app/tabela.tsx <<'EOF'
"use client";
import { Cascader, DataTable, EmojiPicker, EventCalendar, Kanban, Questionnaire } from "pingaui";
const rows = [{ id: "1", nome: "Ana" }];
export default function Tabela() {
  return <><DataTable label="Clientes" rows={rows} getRowId={r => r.id} columns={[{ key: "nome", header: "Nome" }]} />
    <Kanban label="Funil" columns={[{ id: "novo", title: "Novo" }]} items={rows} getItemId={r => r.id} getItemColumn={() => "novo"} getItemLabel={r => r.nome} renderItem={r => r.nome} onMove={() => {}} />
    <Questionnaire questions={[{ id: "q", type: "text", title: "Tudo bem?" }]} onComplete={() => {}} />
    <Cascader label="Assunto" options={[{ value: "a", label: "Entrega" }]} />
    <EventCalendar label="Agenda" events={[]} />
    <EmojiPicker onSelect={() => {}} /></>;
}
EOF
export NEXT_TELEMETRY_DISABLED=1
npx next build
# Compilar não basta: erros de fronteira servidor/cliente só aparecem com a página aberta.
npx next start -p 4188 >/dev/null 2>&1 &
server=$!
trap 'kill $server 2>/dev/null || true; rm -rf "$dir"' EXIT
NODE_PATH="$root/node_modules" node -e '
const { chromium } = require("@playwright/test");
(async () => {
  const browser = await chromium.launch(), page = await browser.newPage(), errors = [];
  page.on("pageerror", e => errors.push(e.message));
  for (let i = 0; i < 40; i++) { try { await page.goto("http://localhost:4188"); break; } catch { await new Promise(r => setTimeout(r, 250)); } }
  await page.getByText("529.982.247-25 R$ 10,00 true").waitFor();
  if (await page.getByLabel("CPF").inputValue() !== "529.982.247-25") throw new Error("CpfField sem formato");
  await page.getByText("Sair").click();
  await page.getByRole("dialog").waitFor({ state: "detached" });
  await page.getByRole("link", { name: "nota.pdf" }).waitFor();
  await page.getByRole("gridcell", { name: "Ana" }).waitFor();
  await page.getByRole("button", { name: "Pergunta" }).click();
  await page.getByRole("link", { name: "Conversas" }).waitFor();
  await page.getByRole("region", { name: "Novo, 1" }).waitFor();
  await page.getByRole("button", { name: /^Ler/ }).click();
  await page.getByText("1,2 s").waitFor();
  await page.getByRole("button", { name: "Assunto Selecione" }).waitFor();
  // Sem data, a agenda só desenha a grade no navegador, que é quem sabe que dia é hoje.
  await page.getByRole("group", { name: "Agenda" }).getByText("Dia inteiro").waitFor();
  // Os emojis chegam por import(): o empacotador do Next precisa achar o arquivo.
  await page.getByRole("option", { name: "foguete" }).waitFor({ state: "attached" });
  await browser.close();
  if (errors.length) { console.error(errors); process.exit(1); }
  console.log("Next: página abre sem erros");
})().catch(e => { console.error(e.message); process.exit(1); });
'
