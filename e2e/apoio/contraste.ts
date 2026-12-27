import type { Locator, Page } from "@playwright/test";

/** Mede só o que se vê: o texto para o leitor de tela fica de fora. Texto pede 4,5:1 e ícone, 3:1. O fundo é o pixel da foto, sem o texto; a cor do texto é a calculada pelo navegador, porque a borda suavizada da letra engana a medida. */
export const menorContraste = async (page: Page, camada: Locator, apagar = "[data-weight]") => {
  const textos = await camada.evaluate(raiz => {
    const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!, caixa = raiz.getBoundingClientRect();
    const lidos: { texto: string; cor: number[]; x: number; y: number; w: number; h: number }[] = [], anda = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    for (let no; (no = anda.nextNode());) {
      const icone = no.nodeName === "svg", campo = no instanceof HTMLTextAreaElement;
      if (no instanceof Element && !icone && !campo) continue;
      const el = icone || campo ? no as Element : no.parentElement!, texto = icone ? "ícone" : campo ? (no as HTMLTextAreaElement).placeholder : no.textContent!.trim();
      if (!texto || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) || getComputedStyle(el).clipPath === "inset(50%)" || el.closest("[aria-disabled=true], [data-disabled], :disabled")) continue;
      const alcance = document.createRange(); alcance.selectNodeContents(no);
      const r = (icone || campo ? el : alcance).getBoundingClientRect();
      if (r.width < 2 || r.top < caixa.top || r.bottom > Math.min(caixa.bottom, innerHeight) || r.left < caixa.left || r.right > caixa.right + 1) continue;
      let opaco = 1; for (let p: Element | null = el; p && p !== raiz; p = p.parentElement) opaco *= Number(getComputedStyle(p).opacity);
      ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = getComputedStyle(el, campo ? "::placeholder" : null).color; ctx.fillRect(0, 0, 1, 1);
      const [vr, vg, vb, va] = ctx.getImageData(0, 0, 1, 1).data;
      lidos.push({ texto: texto.slice(0, 40), cor: [vr!, vg!, vb!, (va! / 255) * opaco], x: r.x, y: r.y, w: r.width, h: r.height });
    }
    return lidos;
  });
  await page.addStyleTag({ content: `${apagar},${apagar} *{color:transparent!important;-webkit-text-fill-color:transparent!important;caret-color:transparent!important}${apagar} :is(svg,img){visibility:hidden!important}` });
  const foto = (await page.screenshot()).toString("base64");
  return page.evaluate(async ({ foto, textos }) => {
    const img = new Image(); img.src = `data:image/png;base64,${foto}`; await img.decode();
    const tela = document.createElement("canvas"); tela.width = img.width; tela.height = img.height;
    const ctx = tela.getContext("2d", { willReadFrequently: true })!; ctx.drawImage(img, 0, 0);
    const luz = (c: number[]) => { const [r, g, b] = c.map(v => v / 255).map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!; };
    return textos.map(t => {
      let menor = 99;
      for (let i = 0; i <= 8; i++) for (const f of [0.2, 0.5, 0.8]) {
        const fundo = [...ctx.getImageData(Math.round(t.x + (t.w - 1) * i / 8), Math.round(t.y + t.h * f), 1, 1).data].slice(0, 3);
        const [a, b] = [luz(t.cor.slice(0, 3).map((v, k) => v * t.cor[3]! + fundo[k]! * (1 - t.cor[3]!))), luz(fundo)].sort((x, y) => y - x);
        menor = Math.min(menor, (a! + 0.05) / (b! + 0.05));
      }
      return { texto: t.texto, contraste: Number(menor.toFixed(2)) };
    });
  }, { foto, textos });
};
