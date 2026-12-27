"use client";

import * as Popover from "@radix-ui/react-popover";
import { useRef, useState, type HTMLAttributes, type KeyboardEvent } from "react";
import { useEsc } from "../ganchos/useEsc";
import { useIsoLayoutEffect } from "../ganchos/useIsoLayoutEffect";
import { useCamada } from "../tema/PingaTheme";
import css from "./ancorado.module.css";
import camada from "./camada.module.css";
import { Moldura } from "./Moldura";
import { DentroDoVidro, useVidro } from "./vidro";

type No<T extends Element = HTMLElement> = { readonly current: T | null };
const FOLGA = 8;

export interface AncoradoProps extends HTMLAttributes<HTMLDivElement> {
  aberto: boolean;
  /** Pedido para fechar: Esc, clique fora ou Tab para fora do painel. No Esc, quem usa pode gastar a tecla em outra coisa e continuar aberto. */
  aoFechar: (motivo: "esc" | "fora") => void;
  /** De onde o painel sai. */
  ancora: No;
  /** Área em que clicar ou focar não fecha, como o campo inteiro. Sem ela, a própria âncora. */
  raiz?: No;
  /** Quem recebe o foco que estava no painel. Sem ele, a âncora. */
  volta?: No;
  /** O painel pega o foco ao abrir. Sem isto, o foco continua no campo. */
  aoFocar?: (painel: HTMLElement) => void;
  side?: "top" | "bottom";
  align?: "start" | "center" | "end";
  alignOffset?: number;
  /** Distância mínima das bordas da tela, para ficar dentro de uma coluna. */
  margem?: { left: number; right: number };
  /** Cobre a âncora e cresce a partir dela, em vez de abrir ao lado. */
  cresce?: boolean;
  /** Sem vidro: para quem mostra cor. */
  solido?: boolean;
  /** Id da opção ativa: a lista rola até ela, e a página fica parada. */
  ativa?: string;
  /** Abre com a opção ativa no meio. */
  centro?: boolean;
  /** Quando muda, a altura vai da atual até a nova. */
  conteudo?: unknown;
}

const medir = (no: Element) => { const { top, right, bottom, left } = no.getBoundingClientRect(); return { top, right, bottom, left }; };
const focaveis = (painel: HTMLElement) => [...painel.querySelectorAll<HTMLElement>("a[href], button, input, textarea, [tabindex]")]
  .filter(n => n.tabIndex >= 0 && !n.matches(":disabled") && !n.closest("[inert]") && n.getClientRects().length);

/** Leva a opção para dentro da área que rola. offsetTop, e não a posição na tela: na entrada, o painel ainda está encolhido. */
function mostrar(id: string | undefined, centro: boolean) {
  const opcao = id ? document.getElementById(id) : null, rola = opcao?.closest<HTMLElement>(`.${css.rola}`);
  // Sob o mouse a opção já está à vista, e rolar a tiraria de lá.
  if (!opcao || !rola || !centro && opcao.matches(":hover")) return;
  let topo = 0;
  for (let n: HTMLElement | null = opcao; n && n !== rola; n = n.offsetParent as HTMLElement | null) topo += n.offsetTop;
  const fim = topo + opcao.offsetHeight;
  if (centro) rola.scrollTop = topo - (rola.clientHeight - opcao.offsetHeight) / 2;
  else if (topo < rola.scrollTop) rola.scrollTop = topo;
  else if (fim > rola.scrollTop + rola.clientHeight) rola.scrollTop = fim - rola.clientHeight;
}
function Acompanhar({ ativa }: { ativa?: string }) {
  useIsoLayoutEffect(() => mostrar(ativa, false), [ativa]);
  return null;
}

/** Classe da parte que rola, quando não é o painel inteiro. */
export const rola = css.rola!;
export const opcaoDeLista = css.opcao!;

/**
 * Lista ou painel que um campo abre. Fica na camada do tema, então atravessa caixas que rolam; vira para cima quando falta espaço e rola por dentro no que sobra.
 * `children` só precisa existir enquanto aberto: a saída mostra o último conteúdo.
 */
export function Ancorado({ aberto, aoFechar, ancora, raiz = ancora, volta = ancora, aoFocar, side = "bottom", align = "start", alignOffset, margem, cresce, solido, ativa, centro = false, conteudo, className, children, onKeyDown, onMouseDown, role, ...props }: AncoradoProps) {
  const painel = useRef<HTMLDivElement>(null), ultimo = useRef(children);
  const vidro = useVidro("regular");
  // `lado`: onde a lista abriu; sem ele, filtrar a faria pular de cima para baixo. `sobre`: quanto um painel que não cabe em nenhum lado cobre o campo.
  const [antes, setAntes] = useState(aberto), [lado, setLado] = useState<"top" | "bottom">(), [sobre, setSobre] = useState(0);
  if (antes !== aberto) { setAntes(aberto); if (aberto) { setLado(undefined); setSobre(0); } }

  useEsc(aberto, () => aoFechar("esc"));
  useIsoLayoutEffect(() => { if (aberto) ultimo.current = children; });
  useIsoLayoutEffect(() => {
    const no = painel.current;
    if (!no) return;
    // Antes do inert, que largaria o foco na página. Um clique no vazio já o largou.
    const foco = document.activeElement;
    if (!aberto && (no.contains(foco) || aoFocar && (!foco || foco === document.body))) volta.current?.focus({ preventScroll: true });
    no.toggleAttribute("inert", !aberto);
    if (aberto) aoFocar?.(no);
    if (cresce) {
      ancora.current?.toggleAttribute("data-coberto", aberto);
      if (!aberto) recortar(no);
    }
  }, [aberto]);

  /** Recorte com que o painel cabe exatamente em cima da âncora. */
  const recortar = (no: HTMLElement, ate = medir(no)) => {
    const de = ancora.current?.getBoundingClientRect();
    if (!de) return;
    const lados = [de.top - ate.top, ate.right - de.right, ate.bottom - de.bottom, de.left - ate.left].map(n => `${Math.max(0, n)}px`);
    no.style.setProperty("--de", `inset(${lados.join(" ")} round ${getComputedStyle(ancora.current!).borderRadius})`);
  };
  const aoPosicionar = () => {
    const no = painel.current, campo = ancora.current?.getBoundingClientRect();
    if (!no || !campo) return;
    const { left, right, ...caixa } = medir(no);
    let { top, bottom } = caixa;
    if (role === "dialog" && no.scrollHeight > no.clientHeight + 1) {
      const altura = Math.min(no.scrollHeight + no.offsetHeight - no.clientHeight, innerHeight - 2 * FOLGA), base = cresce ? campo.top : campo.bottom + FOLGA;
      const cobre = Math.max(0, base + altura + FOLGA - innerHeight);
      top = base - cobre;
      bottom = top + altura;
      setLado("bottom");
      setSobre(cobre);
    } else setLado(no.dataset.side as "top" | "bottom");
    if (centro) mostrar(ativa, true);
    if (cresce) {
      recortar(no, { top, right, bottom, left });
      void no.offsetWidth;
      no.dataset.pronto = "";
      ancora.current!.dataset.coberto = "";
    }
  };

  const teclar = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (event.key !== "Tab" || event.defaultPrevented || !aoFocar) return;
    const todos = focaveis(event.currentTarget), i = todos.indexOf(document.activeElement as HTMLElement);
    if (event.shiftKey ? i > 0 : i !== todos.length - 1) return;
    // O painel mora no fim da página: sair dele é voltar ao campo e, no Tab, deixar o navegador seguir dali.
    if (event.shiftKey) event.preventDefault();
    volta.current?.focus({ preventScroll: true });
    aoFechar("fora");
  };

  return (
    <Moldura node={painel} texto={conteudo} eixo="height">
      <Popover.Root open={aberto} onOpenChange={abre => { if (!abre) aoFechar("fora"); }}>
        <Popover.Anchor virtualRef={ancora} />
        <Popover.Portal container={useCamada()}>
          <Popover.Content
            {...props}
            {...(solido ? {} : vidro.atributos)}
            // O tipo do Popover esconde onPlaced, mas ele chega ao Popper.
            {...{ onPlaced: aoPosicionar }}
            ref={painel}
            role={role ?? "presentation"}
            side={lado ?? side} align={align} alignOffset={alignOffset} collisionPadding={{ top: FOLGA, bottom: FOLGA, left: FOLGA, right: FOLGA, ...margem }}
            sideOffset={(cresce ? -(ancora.current?.offsetHeight ?? 0) : FOLGA) - sobre}
            // Uma janela que ainda está entrando move o campo por transform, e só assim o painel vai junto.
            updatePositionStrategy="always"
            hideWhenDetached={!aoFocar}
            className={[css.painel, css.rola, camada.espera, cresce ? css.cresce : camada.flutua, solido ? css.solido : vidro.classe, className].filter(Boolean).join(" ")}
            onOpenAutoFocus={event => { event.preventDefault(); if (painel.current) aoFocar?.(painel.current); }}
            onCloseAutoFocus={event => event.preventDefault()}
            onInteractOutside={event => { if (raiz.current?.contains(event.target as Node)) event.preventDefault(); }}
            onMouseDown={event => { onMouseDown?.(event); if (!aoFocar) event.preventDefault(); }}
            onKeyDown={teclar}
          >
            <DentroDoVidro>{aberto ? children : ultimo.current}</DentroDoVidro>
            <Acompanhar ativa={ativa} />
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    </Moldura>
  );
}
