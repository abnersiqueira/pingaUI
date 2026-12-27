import * as Radix from "@radix-ui/react-popover";
import { GripVertical, Pin, X, type LucideProps } from "lucide-react";
import { useLayoutEffect, useRef, type ComponentPropsWithoutRef, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { barra, livre, quemCorta, recortar, telaLivre, type Area } from "../../pecas/aVista";
import css from "./fixar.module.css";
import type { Guarda, PopoverPinProps } from "./popover";

/** Distância até a borda da tela. No contêiner ele pode encostar: o botão que o abriu costuma estar na borda. */
const FOLGA = 8;
const TUDO: Area = { left: -Infinity, top: -Infinity, right: Infinity, bottom: Infinity };
const EIXOS = [["left", "right", "offsetWidth", "--_x"], ["top", "bottom", "offsetHeight", "--_y"]] as const;
const SETAS: Record<string, [number, number]> = { ArrowLeft: [-8, 0], ArrowUp: [0, -8], ArrowRight: [8, 0], ArrowDown: [0, 8] };
/** O mesmo corte do CSS: no toque e em tela estreita, o painel fica no pé e não se arrasta. */
const noPe = () => window.matchMedia?.("(pointer: coarse), (max-width: 640px)").matches;
/** Um painel por contêiner: fixar outro fecha o que estava. */
const fixados = new WeakMap<Element, () => void>();
/** O que o Tab alcança dentro de `painel`, na ordem do HTML. */
const focaveis = (painel: HTMLElement) => [...painel.querySelectorAll<HTMLElement>("a[href], button, input, select, textarea, [tabindex]")]
  .filter(n => n.tabIndex >= 0 && !n.matches(":disabled") && !n.closest("[inert]") && n.getClientRects().length);
const semFoco = () => !document.activeElement || document.activeElement === document.body;
const focar = (no: HTMLElement) => no.focus({ preventScroll: true });

type DoRadix = ComponentPropsWithoutRef<typeof Radix.Content>;

/** O que o painel fixado muda no do Radix: só o x e o Esc com o foco dentro o fecham, e o Tab sai dele. */
export const doPainel = (guarda: Guarda, aoFixar: (v: boolean) => void, { onKeyDown, onEscapeKeyDown, onCloseAutoFocus }: DoRadix): DoRadix => ({
  onInteractOutside: event => event.preventDefault(),
  // O Radix dá à camada mais nova o Esc de qualquer lugar da página. Só ele, que lê logo em seguida, vê a tecla como usada: ela continua valendo para o resto da página.
  onEscapeKeyDown: event => { Object.defineProperty(event, "defaultPrevented", { configurable: true, get: () => delete (event as { defaultPrevented?: boolean }).defaultPrevented }); },
  onKeyDown: event => {
    onKeyDown?.(event);
    const no = event.currentTarget, nativo = event.nativeEvent, [botao] = guarda.caminho;
    // Um menu aberto daqui chega por fora do DOM do painel.
    if (event.defaultPrevented || !no.contains(event.target as Node)) return;
    // 229: a tecla é do teclado de composição (acentos, japonês).
    if (event.key === "Escape" && event.keyCode !== 229) {
      onEscapeKeyDown?.(nativo);
      if (nativo.defaultPrevented) return;
      event.preventDefault();
      if (guarda.gesto) { guarda.gesto(); guarda.gesto = undefined; } else guarda.fechar();
    }
    // O painel mora no fim da página, e o Radix daria a volta nele. Sair é voltar ao botão que o abriu e, no Tab, deixar o navegador seguir dali.
    if (event.key === "Tab" && botao?.isConnected && document.activeElement === focaveis(no).at(event.shiftKey ? 0 : -1)) {
      if (event.shiftKey) event.preventDefault();
      focar(botao);
    }
  },
  onCloseAutoFocus: event => {
    // Fechou de verdade: o modo estrito do React também passa por aqui, com o painel na página.
    if (!(event.currentTarget as Element).isConnected) aoFixar(false);
    onCloseAutoFocus?.(event);
    if (event.defaultPrevented) return;
    event.preventDefault();
    // Quem já foi para outro lugar fica lá. Se o botão saiu da página, vale o contêiner mais próximo que aceite o foco.
    for (const no of guarda.caminho) if (semFoco() && no.isConnected) focar(no);
  },
});

interface CabecalhoProps extends Pick<PopoverPinProps, "pinContainer" | "labels" | "classNames"> { fixo: boolean; guarda: Guarda; botao: string; traco: LucideProps; guardarDuploClique: (event: Event) => void; titulo: ReactNode; aoFixar: (v: boolean) => void }

/** O cabeçalho, e com ele o lugar do painel fixado. */
export function Cabecalho({ fixo, guarda, botao, traco, guardarDuploClique, pinContainer, titulo, labels: { pin = "Fixar", pinHint = "Fixar na página", move = "Mover com as setas", close = "Fechar" } = {}, classNames: c = {}, aoFixar }: CabecalhoProps) {
  const cabeca = useRef<HTMLDivElement>(null), alca = useRef<HTMLButtonElement>(null);
  // `quer`: onde a pessoa pôs. `esta`: onde coube. Se o espaço volta, o painel volta.
  const lugar = useRef({ quer: [0, 0], esta: [0, 0], acomodar: () => {} }).current;
  const mover = (x: number, y: number) => { lugar.quer = [x, y]; lugar.acomodar(); };

  // Esta parte só chega ao navegador, então não há servidor para avisar.
  useLayoutEffect(() => {
    if (!fixo) return;
    const no = cabeca.current!.parentElement!, capa = no.parentElement!, html = document.documentElement;
    const caixa = pinContainer?.current, dono = caixa ?? html, corta = quemCorta(caixa), todas = caixa ? [caixa, ...corta] : corta, fim = new AbortController();
    const fechar = guarda.fechar = () => (cabeca.current!.lastElementChild as HTMLElement).click();
    // Fixar e a alça são o mesmo botão, e o foco fica nele. No toque a alça some.
    if (noPe() && document.activeElement === alca.current) focar(no);
    /** Só grava o que mudou: quem vigia o estilo é avisado a cada gravação. */
    const gravar = (de: HTMLElement, nome: string, px?: number) => {
      const valor = px === undefined ? "" : `${Math.round(px)}px`;
      if (de.style.getPropertyValue(nome) !== valor) de.style.setProperty(nome, valor);
    };
    lugar.acomodar = () => {
      const pe = noPe(), tela = telaLivre(cabeca.current!, FOLGA);
      let limite = TUDO;
      if (pe) {
        // No pé da tela o painel só foge das barras: a largura é a do aparelho.
        for (const cada of todas) if (cada.matches("[data-g-sticky]")) tela.bottom = Math.min(tela.bottom, recortar(TUDO, cada).bottom - FOLGA);
      } else if (caixa) {
        limite = recortar(TUDO, caixa);
        limite.bottom -= barra(caixa, "--g-list-end");
      }
      gravar(capa, "--_alto", Math.min(tela.bottom - tela.top, limite.bottom - limite.top));
      gravar(capa, "--_largo", Math.min(tela.right - tela.left, limite.right - limite.left));
      // Primeiro a tela, depois o contêiner: se ele sai da tela, o painel vai junto, como um position: sticky.
      lugar.esta = EIXOS.map(([de, ate, tamanho, nome], i) => {
        const onde = [pe ? tela : corta.reduce(recortar, tela), limite].reduce((n, area) => Math.max(area[de], Math.min(n, area[ate] - no[tamanho])), pe ? Infinity : lugar.quer[i]!);
        gravar(capa, nome, onde);
        return onde;
      });
      gravar(html, "--g-pin-bottom", pe ? html.clientHeight - lugar.esta[1]! + FOLGA : undefined);
    };
    const seguir = () => lugar.acomodar(), tamanho = new ResizeObserver(seguir), estilo = new MutationObserver(seguir);
    const comecar = () => {
      if (fim.signal.aborted) return;
      // Aberto já fixado, ele espera o Popper dizer onde fica o botão.
      if (capa.style.transform.includes("%")) { requestAnimationFrame(comecar); return; }
      const { left, top } = capa.getBoundingClientRect();
      guarda.caminho = [];
      for (let el = document.querySelector<HTMLElement>(`[aria-controls="${no.id}"]`); el; el = el.parentElement) guarda.caminho.push(el);
      const [botao] = guarda.caminho;
      // Fixado, o botão leva ao painel. Fechá-lo jogaria fora o que a pessoa escreveu nele.
      botao?.addEventListener("click", event => { if (no.dataset.state === "open") { event.preventDefault(); focar(no); } }, { signal: fim.signal });
      // Fixado dentro de uma janela, continua na frente dela.
      capa.style.setProperty("--_z", botao?.closest("[role=dialog]") ? "var(--g-z-menu)" : "");
      // Já com o material, que muda a largura no pé: medido antes, ele mudaria de rumo no meio do caminho.
      gravar(capa, "--_x", left);
      gravar(capa, "--_y", top);
      capa.dataset.material = "solid";
      mover(left, top);
      fixados.get(dono)?.();
      fixados.set(dono, fechar);
      // O estilo diz quando uma barra abre ou fecha; o tamanho, quando a página muda sem rolar.
      for (const el of [no, document.body, ...todas]) tamanho.observe(el);
      for (const el of [html, ...todas]) estilo.observe(el, { attributeFilter: ["style"] });
      for (const alvo of [window, window.visualViewport]) for (const tipo of ["scroll", "resize"]) alvo?.addEventListener(tipo, seguir, { capture: true, signal: fim.signal });
    };
    comecar();
    return () => {
      fim.abort();
      tamanho.disconnect();
      estilo.disconnect();
      gravar(html, "--g-pin-bottom");
      // Durante a saída o painel fica onde está.
      if (no.dataset.state === "open") delete capa.dataset.material;
      if (fixados.get(dono) === fechar) fixados.delete(dono);
    };
  }, [fixo, guarda, lugar, pinContainer]);

  // O Safari marca o texto da página ao arrastar, mesmo saindo de um `user-select: none`. Só o mousedown impede.
  const pegar = (event: PointerEvent<HTMLElement>) => {
    const botao = (event.target as Element).closest("button"), [x, y] = lugar.esta as [number, number];
    if (!fixo || event.button || (botao && botao !== alca.current)) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    // Com o foco dentro, Esc desiste do arraste.
    focar(alca.current!);
    const { clientX, clientY } = event;
    guarda.gesto = (ateX = clientX, ateY = clientY) => mover(x + ateX - clientX, y + ateY - clientY);
  };
  const teclar = (event: KeyboardEvent) => {
    const seta = SETAS[event.key], vezes = event.shiftKey ? 4 : 1, [x, y] = lugar.esta as [number, number];
    if (!seta || event.altKey || event.metaKey) return;
    event.preventDefault();
    mover(x + seta[0] * vezes, y + seta[1] * vezes);
  };

  return (
    <div
      ref={cabeca} className={`${css.cabeca} ${livre} ${c.header ?? ""}`} onPointerDown={pegar} onMouseDown={event => { if (guarda.gesto) event.preventDefault(); }} onLostPointerCapture={() => { guarda.gesto = undefined; }}
      onPointerMove={event => guarda.gesto?.(event.clientX, event.clientY)}
    >
      {titulo ? <Radix.Title className={`${css.titulo} ${c.heading ?? ""}`}>{titulo}</Radix.Title> : null}
      <button ref={alca} type="button" className={`${botao} ${fixo ? css.alca : css.fixar}`} aria-label={fixo ? move : pinHint} onKeyDown={fixo ? teclar : undefined} onClick={event => { guardarDuploClique(event.nativeEvent); if (!fixo) aoFixar(true); }}>
        {fixo ? <GripVertical size={16} {...traco} /> : <><Pin size={14} {...traco} />{pin}</>}
      </button>
      <Radix.Close className={botao} aria-label={close} onClick={event => guardarDuploClique(event.nativeEvent)}><X size={16} {...traco} /></Radix.Close>
    </div>
  );
}
