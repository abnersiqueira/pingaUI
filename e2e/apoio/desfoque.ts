import type { Page } from "@playwright/test";

/**
 * O WebKit do contêiner desenha por software e, com um desfoque ou uma sombra grande na página, às vezes fica segundos sem entregar um quadro:
 * uma página de HTML puro, sem nada da pingaUI, faz o mesmo. Para provas de foco e de tempo, saem os dois, que não são o que se testa.
 */
export async function semDesfoque(page: Page) {
  await page.route(/\.css$/, async rota => {
    const css = (await (await rota.fetch()).text())
      .replace(/backdrop-filter:blur\(\d+px\) ?saturate\([\d.]+\)/g, "backdrop-filter:none")
      .replace(/--g-shadow-float:[^;}]+/g, "--g-shadow-float:0 0 transparent");
    // Sem repetir os cabeçalhos: o corpo já veio descompactado.
    await rota.fulfill({ contentType: "text/css", body: css });
  });
}
