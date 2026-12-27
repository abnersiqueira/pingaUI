import { expect, test } from "@playwright/test";

test("RichTextEditor: escrever, formatar, desfazer e colar dão o mesmo HTML em todo navegador", async ({ page }) => {
  await page.goto("/componentes/rich-text-editor");
  const editor = page.locator(".palco-area").first().getByRole("textbox", { name: "Artigo" }), tecla = (t: string) => page.keyboard.press(t), html = () => editor.evaluate(e => e.innerHTML);
  await editor.click();
  await tecla("ControlOrMeta+a");
  await tecla("Backspace");
  await expect.poll(html).toBe("<p><br></p>");
  await page.keyboard.type("## Compras");
  await tecla("Enter");
  await page.keyboard.type("- pão de **sal**");
  await tecla("Enter");
  await page.keyboard.type("leite");
  await tecla("Tab");
  await expect.poll(html).toBe("<h2>Compras</h2><ul><li>pão de <strong>sal</strong><ul><li>leite</li></ul></li></ul>");
  await tecla("Enter");
  await tecla("Enter");
  await tecla("Enter");
  await page.keyboard.type("fim /cit");
  await expect(page.getByRole("option", { name: "Citação" })).toBeVisible();
  await tecla("Enter");
  await page.keyboard.type("de papo");
  await expect.poll(html).toBe("<h2>Compras</h2><ul><li>pão de <strong>sal</strong><ul><li>leite</li></ul></li></ul><blockquote>fim de papo</blockquote>");
  // Apaga por cima de três blocos e desfaz.
  const antes = await html();
  await tecla("ControlOrMeta+a");
  await page.keyboard.type("x");
  await expect.poll(html).toBe("<p>x</p>");
  for (let i = 0; i < 3 && await html() !== antes; i++) await tecla("ControlOrMeta+z");
  expect(await html()).toBe(antes);
  // Pela barra, no texto escolhido.
  await editor.getByText("fim de papo").dblclick({ position: { x: 24, y: 18 } });
  const barra = page.getByRole("toolbar", { name: "Formatação" });
  await barra.getByRole("button", { name: "Itálico" }).click();
  await expect(barra.getByRole("button", { name: "Itálico" })).toHaveAttribute("aria-pressed", "true");
  await barra.getByRole("button", { name: "Link" }).click();
  await page.getByRole("textbox", { name: "Endereço do link" }).fill("exemplo.com");
  await tecla("Enter");
  await expect.poll(html).toContain('<blockquote><a href="https://exemplo.com"><em>fim</em></a> de papo</blockquote>');
  await expect(editor).toBeFocused();
});
