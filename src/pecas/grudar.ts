import type { RefObject } from "react";
import { useIsoLayoutEffect } from "../ganchos/useIsoLayoutEffect";
import css from "./grudar.module.css";

export type Lado = "top" | "bottom";
/** Por área que rola: as barras presas e quanto cada uma cobre, em px. */
const barras = new WeakMap<HTMLElement, Map<HTMLElement, { lado: Lado; cobre: number }>>();

/** Quem rola em volta da peça: a caixa mais próxima ou, sem nenhuma, a página. */
function quemRola(no: HTMLElement): HTMLElement {
  const { body, documentElement: pagina } = no.ownerDocument;
  for (let p = no.parentElement; p && p !== pagina; p = p.parentElement) {
    // A rolagem do body é a da página, a não ser que o html tenha a dele.
    if (/auto|scroll|hidden/.test(getComputedStyle(p).overflowY) && (p !== body || getComputedStyle(pagina).overflowY !== "visible")) return p;
  }
  return pagina;
}

/** Diz na área que rola quanto as barras cobrem, para âncora, foco e quem mais precisar. */
function publicar(caixa: HTMLElement, no: HTMLElement, medida?: { lado: Lado; cobre: number }) {
  const todas = barras.get(caixa) ?? new Map<HTMLElement, { lado: Lado; cobre: number }>();
  barras.set(caixa, todas);
  if (medida) todas.set(no, medida); else todas.delete(no);
  for (const lado of ["top", "bottom"] as const) {
    if (todas.size) caixa.style.setProperty(`--g-sticky-${lado}`, `${Math.max(0, ...[...todas.values()].filter(b => b.lado === lado).map(b => b.cobre))}px`);
    else caixa.style.removeProperty(`--g-sticky-${lado}`);
  }
  caixa.toggleAttribute("data-g-sticky", todas.size > 0);
}

/** Junto da classe do vidro: o material toma a cor de `--_tom`, sem contorno nem sombra. */
export const tingido = css.tingido!;

export const sentinela = (lado: Lado) => ({ className: css.sentinela, "data-side": lado, "aria-hidden": true }) as const;

interface Opcoes {
  /** Um título na página, logo abaixo da barra: quando ele passa para baixo dela, a barra ganha `data-titled`. */
  titulo?: RefObject<HTMLElement | null>;
  /** Diz a altura a quem rola. O cabeçalho de uma tabela não diz: ele não cobre a página toda. */
  avisar?: boolean;
  /** Muda quando é preciso medir de novo. */
  chave?: unknown;
}

const GESTOS = ["click", "wheel", "touchmove"] as const;

/** Uma barra presa que sabe se há conteúdo passando por baixo: sem nada, tem `data-livre`. Grava atributos, sem renderizar o React a cada rolagem. */
export function useGrudar(barra: RefObject<HTMLElement | null>, marca: RefObject<HTMLElement | null>, lado: Lado, { titulo, avisar = true, chave }: Opcoes = {}) {
  useIsoLayoutEffect(() => {
    const no = barra.current, sentinela = marca.current;
    if (!no || !sentinela) return;
    const doc = no.ownerDocument, pagina = doc.documentElement;
    // Sem como saber, o material fica: o texto nunca disputa com o que passa por baixo.
    if (typeof IntersectionObserver === "undefined") { no.removeAttribute("data-livre"); return; }
    let caixa = pagina, observada: HTMLElement | null = null, medida = "", olhos: IntersectionObserver[] = [];

    const vigiar = (alvo: HTMLElement, corte: number, limite: number, quando: (aVista: boolean) => void) => {
      // Só um lado conta: a área observada é enorme para os outros três, e quem ainda não chegou à tela está à vista.
      const olho = new IntersectionObserver(vistos => quando(vistos[vistos.length - 1]!.intersectionRatio >= limite), {
        root: caixa === pagina ? doc : caixa, threshold: limite,
        rootMargin: lado === "top" ? `${-corte}px 99999px 99999px` : `99999px 99999px ${-corte}px`,
      });
      olho.observe(alvo);
      olhos.push(olho);
    };
    const medir = () => {
      const nova = quemRola(no), fora = Number.parseFloat(getComputedStyle(no)[lado]) || 0, altura = no.offsetHeight, naPagina = nova === pagina;
      if (nova !== caixa) publicar(caixa, no);
      caixa = nova;
      no.toggleAttribute("data-edge", naPagina && !fora);
      if (avisar) publicar(caixa, no, { lado, cobre: fora + altura });
      // O gap de uma caixa flex ou grid contaria a sentinela.
      sentinela.style.setProperty("--_vao", `${Number.parseFloat(getComputedStyle(no.parentElement!).rowGap) || 0}px`);
      if (caixa === observada && medida === (medida = `${fora} ${titulo?.current ? altura : ""}`)) return;
      observada = caixa;
      olhos.forEach(o => o.disconnect());
      olhos = [];
      vigiar(sentinela, fora, 0.5, livre => no.toggleAttribute("data-livre", livre));
      if (titulo?.current) vigiar(titulo.current, fora + altura, 0.25, aVista => no.toggleAttribute("data-titled", !aVista));
    };
    const tamanho = new ResizeObserver(medir);
    medir();
    tamanho.observe(no);
    no.dataset.gBar = lado;

    // O que está na barra já está à vista, mas fica dentro do scroll-padding, e o navegador rolaria até o alto para "mostrá-lo".
    // O Chromium rola antes do evento: quem resolve é o scroll-margin de data-g-bar. O Safari rola pouco depois: aqui a posição volta, antes de pintar.
    let esquecer = () => {}, guardado: number | null = null;
    /** Repete a cada quadro, por até `faltam` quadros. Quem clica ou rola quer sair do lugar: aí, para. */
    const porQuadros = (faltam: number, passo: () => boolean | void, gestos: readonly string[], fim?: () => void) => {
      // Por quadros, e não por tempo: num aparelho lento, a rolagem do foco também demora.
      const contar = () => { if (passo() || !--faltam) esquecer(); else vez = requestAnimationFrame(contar); };
      let vez = requestAnimationFrame(contar);
      esquecer = () => { esquecer = () => {}; cancelAnimationFrame(vez); gestos.forEach(g => doc.removeEventListener(g, parar, true)); fim?.(); };
      const parar = () => esquecer();
      gestos.forEach(g => doc.addEventListener(g, parar, { capture: true, passive: true }));
    };
    const segurar = () => {
      // Um segundo Tab antes de a tela se desenhar vale pela posição do primeiro.
      const area = caixa, y = guardado ?? area.scrollTop, quem = area === pagina ? doc : area;
      const voltar = () => { if (Math.abs(area.scrollTop - y) >= 1) area.scrollTo({ top: y, behavior: "instant" }); };
      esquecer();
      guardado = y;
      quem.addEventListener("scroll", voltar);
      porQuadros(10, () => {}, GESTOS, () => { quem.removeEventListener("scroll", voltar); guardado = null; });
    };
    // Nem todo navegador conta o scroll-padding de quem já está em parte na tela.
    const descobrir = (alvo: HTMLElement) => {
      if (!alvo.matches(":focus-visible")) return;
      const a = alvo.getBoundingClientRect(), b = no.getBoundingClientRect(), de = Math.max(a.top, b.top), ate = Math.min(a.bottom, b.bottom);
      // Mais alto que o espaço livre: não há como mostrar tudo. E a barra pode estar atrás de uma janela.
      if (ate <= de || a.height > caixa.clientHeight - b.height || !no.contains(doc.elementFromPoint(a.left + a.width / 2, (de + ate) / 2))) return;
      caixa.scrollBy({ top: lado === "top" ? a.top - b.bottom - 8 : a.bottom - b.top + 8, behavior: "instant" });
    };
    const mostrarFoco = ({ target }: FocusEvent) => {
      const alvo = target as HTMLElement;
      if (no.contains(alvo)) return segurar();
      esquecer();
      // Uma rolagem suave que já vinha de antes pode levar o alvo para baixo da barra: vale onde ele para.
      let y = alvo.getBoundingClientRect().top, parado = 0;
      porQuadros(120, () => {
        const agora = alvo.getBoundingClientRect().top;
        if (agora === y) { parado++; descobrir(alvo); } else parado = 0;
        y = agora;
        return parado > 4;
      }, [...GESTOS, "keydown"]);
    };
    doc.addEventListener("focusin", mostrarFoco);
    return () => {
      doc.removeEventListener("focusin", mostrarFoco);
      esquecer();
      tamanho.disconnect();
      olhos.forEach(o => o.disconnect());
      publicar(caixa, no);
    };
  }, [barra, marca, lado, titulo, avisar, chave]);
}
