"use client";

import { ChevronDown } from "lucide-react";
import { forwardRef, useCallback, useImperativeHandle, useMemo, useRef, useState, type HTMLAttributes, type KeyboardEvent, type ReactElement } from "react";
import { useEvento } from "../../ganchos/useEvento";
import { useGuardarFoco } from "../../ganchos/useGuardarFoco";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";
import { juntar, type Appearance } from "../../pecas/aparencia";
import { guardarDuploClique } from "../../pecas/duploClique";
import { traco } from "../../pecas/icone";
import leitor from "../../pecas/so-leitor.module.css";
import { Moldura } from "../../pecas/Moldura";
import painel from "../../pecas/painel.module.css";
import { Popover, PopoverContent, PopoverTrigger } from "../popover/popover";
import { PainelContexto, textos, type ControlPanelLabels, type ControlPanelPart, type ControlPart } from "./contexto";
import css from "./control-panel.module.css";
import { Pedidos } from "./pedidos";

export { ControlChoice, ControlRange, ControlSection, ControlToggle, type ControlChoiceProps, type ControlOption, type ControlRangeProps, type ControlSectionProps, type ControlToggleProps } from "./linhas";
export type { ControlPanelLabels, ControlPanelPart, ControlPart };

export interface ControlPanelProps extends HTMLAttributes<HTMLDivElement> {
  /** Nome do painel. */
  label: string;
  /** O botão que abre o painel, que então é de vidro e flutua. Sem ele, o painel fica parado na página, sólido. */
  trigger?: ReactElement;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  side?: "top" | "right" | "bottom" | "left";
  align?: "start" | "center" | "end";
  /** Seção aberta. `null`: a lista principal. */
  section?: string | null;
  defaultSection?: string | null;
  onSectionChange?: (section: string | null) => void;
  /** Só parado na página. */
  appearance?: Appearance;
  labels?: Partial<ControlPanelLabels>;
  classNames?: Partial<Record<ControlPanelPart, string>>;
}
const semClasses = {};
/** Distância do botão e das bordas da tela. */
const VAO = 6, BORDA = 4;

/** Painel de ajustes rápidos: o que muda várias vezes por dia, sem passar pela página de configurações. */
export const ControlPanel = forwardRef<HTMLDivElement, ControlPanelProps>(function ControlPanel({
  label, trigger, open, defaultOpen, onOpenChange, side = "bottom", align = "end", section, defaultSection = null, onSectionChange,
  appearance = "panel", labels, classNames = semClasses, className, children, onKeyDown, ...props
}, ref) {
  const raiz = useRef<HTMLDivElement>(null), principal = useRef<HTMLDivElement>(null), gatilho = useRef<HTMLButtonElement>(null), aviso = useRef<HTMLSpanElement>(null);
  const [palco, setPalco] = useState<HTMLElement | null>(null), [interna, setInterna] = useState(defaultSection), [pedidos] = useState(() => new Pedidos()), [aoLado, setAoLado] = useState<"left" | "right" | null>(null);
  const secao = section === undefined ? interna : section, anterior = useRef(secao), daqui = useRef(false), rolagem = useRef(0), parar = useRef<(() => void) | null>(null);
  useImperativeHandle(ref, () => raiz.current!);
  useGuardarFoco(raiz);

  const mudar = useEvento((nova: string | null) => {
    if (nova === secao) return;
    if (section === undefined) setInterna(nova);
    onSectionChange?.(nova);
  });
  const ir = useEvento((nova: string | null, evento?: Event) => {
    // No mesmo ponto da tela, agora há outra ação.
    guardarDuploClique(evento);
    daqui.current = true;
    if (nova !== null) rolagem.current = raiz.current!.scrollTop;
    mudar(nova);
  });
  const cobrir = useEvento((coberta: boolean) => { if (principal.current) principal.current.hidden = coberta; });
  const avisar = useEvento((texto: string) => { if (aviso.current) aviso.current.textContent = texto; });

  /** Chamado quando o painel nasce, ainda com a altura toda. */
  const nascer = useCallback((no: HTMLDivElement | null) => {
    raiz.current = no;
    parar.current?.();
    if (!no) return;
    const b = gatilho.current?.getBoundingClientRect();
    if (b) {
      const falta = Math.max(b.top, innerHeight - b.bottom) - VAO - BORDA < no.scrollHeight, cabe = no.offsetWidth + VAO + BORDA;
      // Nem em cima nem embaixo do botão cabe inteiro, como no celular deitado: ao lado, a altura é a da tela.
      setAoLado(!falta ? null : b.left >= cabe ? "left" : innerWidth - b.right >= cabe ? "right" : null);
    }
    const ver = () => { no.toggleAttribute("data-more", no.scrollHeight - no.clientHeight - no.scrollTop > 2); };
    const olho = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(ver);
    [no, ...no.children].forEach(n => olho?.observe(n));
    no.addEventListener("scroll", ver, { passive: true });
    parar.current = () => { olho?.disconnect(); no.removeEventListener("scroll", ver); };
  }, []);

  useIsoLayoutEffect(() => {
    const de = anterior.current, no = raiz.current;
    anterior.current = secao;
    if (de === secao || !no) return;
    const nossa = daqui.current || no.contains(document.activeElement);
    daqui.current = false;
    no.scrollTop = secao === null ? rolagem.current : 0;
    if (!nossa) return;
    // Entrando, a opção escolhida ou o primeiro controle. Voltando, a linha que abriu a seção.
    const alvo = secao === null
      ? principal.current!.querySelector<HTMLElement>(`[data-abre="${CSS.escape(de!)}"]`)
      : palco!.querySelector<HTMLElement>("input:checked:enabled") ?? [...palco!.querySelectorAll<HTMLElement>("button, input, a[href], [tabindex='0']")].find(n => n.tabIndex >= 0 && !n.matches(":disabled, [data-voltar]")) ?? palco!.querySelector("button");
    alvo?.focus({ preventScroll: true });
  }, [secao, palco]);

  const contexto = useMemo(() => ({ secao, palco, ir, cobrir, pedidos, avisar, labels: { ...textos, ...labels }, classNames }), [secao, palco, ir, cobrir, pedidos, avisar, labels, classNames]);
  const partes = <><div ref={setPalco} /><div ref={principal} className={css.face}>{children}</div><div className={css.mais} aria-hidden="true"><ChevronDown size={16} {...traco} /></div></>;
  const comum = { ...props, ref: nascer, "aria-label": label, tabIndex: -1 };
  return (
    <PainelContexto.Provider value={contexto}>
      <Moldura node={raiz} texto={secao} eixo="height">
        {trigger ? (
          <Popover open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange}>
            <PopoverTrigger asChild ref={gatilho}>{trigger}</PopoverTrigger>
            <PopoverContent
              {...comum} data-weight="thick" side={aoLado ?? side} align={align} sideOffset={VAO} {...(aoLado && { collisionPadding: BORDA })} className={juntar(css.painel, className)} onKeyDown={onKeyDown}
              onEscapeKeyDown={event => { if (secao !== null) { event.preventDefault(); ir(null); } }}
              // Já saiu da tela: na próxima vez, abre no começo.
              onCloseAutoFocus={() => { mudar(null); pedidos.esquecer(); }}
            >{partes}</PopoverContent>
          </Popover>
        ) : (
          <div
            role="group" {...comum} className={juntar(painel.painel, css.painel, className)} data-appearance={appearance}
            onKeyDown={(event: KeyboardEvent<HTMLDivElement>) => {
              onKeyDown?.(event);
              if (event.key !== "Escape" || event.defaultPrevented || secao === null) return;
              event.preventDefault();
              ir(null);
            }}
          >{partes}</div>
        )}
      </Moldura>
      <span ref={aviso} role="status" className={leitor.srOnly} />
    </PainelContexto.Provider>
  );
});
