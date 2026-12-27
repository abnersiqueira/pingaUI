import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { build } from "esbuild";

const pagina = `
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { BottomSheet, Drawer, DrawerContent, DrawerTrigger } from "./dist/index.js";
function Tela() {
  const [aberta, abrir] = useState(""), fechar = () => abrir("");
  return <>
    <input aria-label="Outro lugar" />
    {["gaveta", "folha"].map(q => <button key={q} onClick={() => abrir(q)}>Abrir {q}</button>)}
    <Drawer open={aberta === "gaveta"} onOpenChange={fechar}><DrawerContent title="Gaveta">Conteúdo</DrawerContent></Drawer>
    <BottomSheet open={aberta === "folha"} onOpenChange={fechar} title="Folha">Conteúdo</BottomSheet>
    <Drawer><DrawerTrigger>Gatilho</DrawerTrigger><DrawerContent title="Com gatilho">Conteúdo</DrawerContent></Drawer>
  </>;
}
createRoot(document.querySelector("#palco")).render(<Tela />);`;
let codigo: Promise<string> | undefined;
async function abrir(page: Page) {
  codigo ??= build({ stdin: { contents: pagina, resolveDir: process.cwd(), loader: "tsx" }, bundle: true, write: false, format: "iife", jsx: "automatic", define: { "process.env.NODE_ENV": '"production"' }, logLevel: "error" }).then(r => r.outputFiles[0]!.text);
  const js = await codigo;
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.route("**/foco-de-volta*", r => r.fulfill(r.request().url().endsWith(".js") ? { contentType: "text/javascript; charset=utf-8", body: js }
    : r.request().url().endsWith(".css") ? { contentType: "text/css; charset=utf-8", body: readFileSync("dist/estilos.css", "utf8") }
    : { contentType: "text/html; charset=utf-8", body: `<!doctype html><html lang="pt-BR" data-material="solid"><meta charset="utf-8"><title>Foco</title><link rel="stylesheet" href="/foco-de-volta.css"><div id="palco"></div><script src="/foco-de-volta.js"></script>` }));
  await page.goto("/foco-de-volta");
}

for (const [nome, botao] of [["Gaveta", "Abrir gaveta"], ["Folha", "Abrir folha"], ["Com gatilho", "Gatilho"]] as const) {
  test(`${nome}: ao fechar, o foco volta a quem abriu`, async ({ page }) => {
    await abrir(page);
    const quem = page.getByRole("button", { name: botao, exact: true });
    for (const jeito of ["teclado", "mouse"]) {
      if (jeito === "teclado") { await quem.focus(); await page.keyboard.press("Enter"); } else await quem.click();
      const janela = page.getByRole("dialog", { name: nome });
      await expect(janela).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(janela).toHaveCount(0);
      await expect(quem, jeito).toBeFocused();
    }
  });
}
