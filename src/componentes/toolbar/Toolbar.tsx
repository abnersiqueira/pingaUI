"use client";

import { ArrowLeft } from "lucide-react";
import { Component, forwardRef, useContext, useEffect, useImperativeHandle, useMemo, useRef, useState, type HTMLAttributes, type KeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useEsc } from "../../ganchos/useEsc";
import { useEvento } from "../../ganchos/useEvento";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";
import { inerte } from "../../lib/inerte";
import { juntar, type Appearance } from "../../pecas/aparencia";
import { guardarDuploClique } from "../../pecas/duploClique";
import { traco } from "../../pecas/icone";
import { aoParar, ritmo } from "../../pecas/ritmo";
import { useVidro } from "../../pecas/vidro";
import { caber, fila, itens, vizinho } from "./barra";
import { ToolbarButton, type ToolbarButtonProps } from "./Botao";
import { Ativo, BarraContexto, Caminho, useBarra, type ToolbarLabels, type ToolbarPart, type ToolbarSide } from "./contexto";
import { Mais } from "./Mais";
import css from "./toolbar.module.css";

export { ToolbarButton, type ToolbarButtonProps, type ToolbarLabels, type ToolbarPart, type ToolbarSide };

export interface ToolbarProps extends HTMLAttributes<HTMLDivElement> {
  /** Nome da barra. */
  label: string;
  /** Flutua, de vidro, presa a um lado do elemento posicionado em volta. */
  floating?: boolean;
  placement?: ToolbarSide;
  /** Onde a barra fica ao longo do lado. */
  align?: "start" | "center" | "end";
  /** Flutuando em um dos lados, `vertical`; no resto, `horizontal`. */
  orientation?: "horizontal" | "vertical";
  /** Só parada. */
  appearance?: Appearance;
  /** Ferramenta aberta. Uma dentro de outra: "texto/cor". */
  activePanel?: string | null;
  defaultActivePanel?: string | null;
  onActivePanelChange?: (panel: string | null) => void;
  labels?: Partial<ToolbarLabels>;
  classNames?: Partial<Record<ToolbarPart, string>>;
}
const oposto = { top: "bottom", bottom: "top", left: "right", right: "left" } as const;
const lados = ["top", "right", "bottom", "left"] as const;
/** Para dentro da barra é positivo nos quatro lados, como em `inset`. */
const sentido = (lado: typeof lados[number]) => lado === "right" || lado === "bottom" ? -1 : 1;
const semClasses: Partial<Record<ToolbarPart, string>> = {};
const pai = (caminho: string) => caminho.slice(0, Math.max(0, caminho.lastIndexOf("/")));

/** Avisa um instante antes de a página mudar: depois disso, não há como saber de que tamanho a barra estava. */
class Antes extends Component<{ de: string; avisar: () => void }> {
  getSnapshotBeforeUpdate(antes: { de: string }) { if (antes.de !== this.props.de) this.props.avisar(); return null; }
  componentDidUpdate() {}
  render() { return null; }
}

/** Barra de ferramentas que vira o que a ferramenta escolhida precisa. */
export const Toolbar = forwardRef<HTMLDivElement, ToolbarProps>(function Toolbar({
  label, floating = false, placement = "bottom", align = floating ? "center" : "start", orientation, appearance = "none",
  activePanel, defaultActivePanel, onActivePanelChange, labels, classNames = semClasses, className, children, ...props
}, ref) {
  const raiz = useRef<HTMLDivElement>(null), caixa = useRef<HTMLDivElement>(null), principal = useRef<HTMLDivElement>(null), regua = useRef<HTMLSpanElement>(null);
  const [palco, setPalco] = useState<HTMLDivElement | null>(null);
  const [interno, setInterno] = useState(defaultActivePanel ?? "");
  const ativo = activePanel === undefined ? interno : activePanel ?? "";
  const deLado = floating && (placement === "left" || placement === "right"), vertical = orientation ? orientation === "vertical" : deLado;
  const material = useVidro(ativo ? "regular" : "thin");
  useImperativeHandle(ref, () => raiz.current!);

  const daqui = useRef(false), menu = useRef(false), anterior = useRef(ativo);
  const face = useEvento(() => [...palco?.children ?? []].find(f => (f as HTMLElement).dataset.face === ativo));
  const mudar = useEvento((caminho: string) => {
    if (caminho === ativo) return;
    if (activePanel === undefined) setInterno(caminho);
    onActivePanelChange?.(caminho || null);
  });
  const ir = useEvento((caminho: string, evento?: Event) => {
    // No mesmo ponto da tela, agora há outra ação.
    guardarDuploClique(evento);
    daqui.current = true;
    mudar(caminho);
  });
  /** Entrando, o primeiro controle da ferramenta. Voltando, o botão que a abriu, ou "Mais", se ele está lá. */
  const focar = useEvento((de: string) => {
    const atual = face(), lista = itens(atual);
    const veio = [...atual?.querySelectorAll<HTMLElement>("[data-abre]") ?? []].find(b => `${de}/`.startsWith(`${b.dataset.abre}/`));
    const alvo = veio && (lista.includes(veio) ? veio : lista.find(b => b.matches("[data-mais]")));
    (alvo ?? lista.find(b => !b.matches("[data-voltar]")) ?? lista[0])?.focus({ preventScroll: true });
  });

  /** As bordas da caixa desenhada, contadas a partir da área, também no meio de uma mudança. */
  const desenhadas = () => {
    const a = raiz.current!.getBoundingClientRect(), b = caixa.current!.getBoundingClientRect(), falta = getComputedStyle(caixa.current!, "::before");
    return lados.map(l => (b[l] - (l === "right" || l === "left" ? a.left : a.top)) * sentido(l) + (parseFloat(falta[l]) || 0));
  };
  const antes = useRef<number[] | null>(null), crescendo = useRef<Animation[]>([]);
  const medir = useEvento(() => {
    const area = raiz.current, face0 = principal.current;
    if (!area || !face0) return;
    caber(face0, regua.current!, vertical);
    fila(face());
    const r = face0.getBoundingClientRect();
    // Quanto a barra ocupa do lado, para a área que rola não esconder nada embaixo dela.
    if (floating) area.parentElement!.style.setProperty(`--g-toolbar-${placement}`, `${Math.ceil((deLado ? r.width : r.height) + 2 * (parseFloat(getComputedStyle(area)[placement]) || 0))}px`);
  });
  useEffect(() => {
    const area = raiz.current?.parentElement;
    return () => { if (floating) area?.style.removeProperty(`--g-toolbar-${placement}`); };
  }, [floating, placement]);

  // O tamanho novo vale na hora, e só o desenho da caixa anda até ele, de onde está: nada dentro dela é esticado.
  useIsoLayoutEffect(() => {
    const no = caixa.current!, de = antes.current;
    if (!de || !no.animate) return;
    crescendo.current.forEach(a => a.cancel());
    crescendo.current = [];
    const ate = desenhadas(), falta = de.map((v, i) => v - ate[i]!), tempo = ritmo(no, "--g-spring");
    if (!(tempo.duration > 0) || falta.every(v => Math.abs(v) < 0.5)) return;
    const raio = getComputedStyle(no).borderTopLeftRadius, recorte = (v: number[]) => `inset(${v.map(n => `${n}px`).join(" ")} round ${raio})`;
    crescendo.current = [
      no.animate(Object.fromEntries(lados.map((l, i) => [l, [`${falta[i]}px`, "0px"]])), { ...tempo, pseudoElement: "::before" }),
      palco!.animate({ clipPath: [recorte(falta), recorte([0, 0, 0, 0])] }, tempo),
    ];
  }, [ativo]);

  useEffect(() => {
    const de = anterior.current;
    anterior.current = ativo;
    if (de === ativo) return;
    const nossa = daqui.current || caixa.current!.contains(document.activeElement);
    daqui.current = false;
    // O menu "Mais" segura o foco até terminar de sair.
    if (nossa && !menu.current) focar(de);
  }, [ativo]);

  /** A ferramenta aberta saiu da tela, ou nunca existiu. */
  const conferir = useEvento(() => { if (palco && !face()) mudar(pai(ativo)); });
  // Antes de pintar, para a barra não aparecer passando da área.
  useIsoLayoutEffect(() => {
    if (!palco) return;
    const vistos = new WeakSet<Element>(), tamanho = new ResizeObserver(() => medir());
    const olhar = () => {
      // Observar de novo quem já é observado avisaria outra vez, sem fim.
      for (const el of [regua.current!, ...principal.current!.children]) if (!vistos.has(el)) { vistos.add(el); tamanho.observe(el); }
      medir();
    };
    const conteudo = new MutationObserver(mudancas => {
      conferir();
      if (mudancas.some(m => m.type === "childList" && principal.current!.contains(m.target))) olhar();
      else fila(face());
    });
    conteudo.observe(palco, { subtree: true, childList: true, attributes: true, attributeFilter: ["tabindex", "disabled"] });
    olhar();
    return () => { tamanho.disconnect(); conteudo.disconnect(); };
  }, [palco, vertical, floating, placement]);
  useEffect(conferir, [palco, ativo]);

  useEsc(ativo !== "", () => {
    const foco = document.activeElement;
    // Uma lista aberta por um campo da barra fecha antes.
    if ((foco !== document.body && !caixa.current!.contains(foco)) || foco?.getAttribute("aria-expanded") === "true") return false;
    ir(pai(ativo));
  });

  const teclar = (event: KeyboardEvent) => {
    const alvo = event.target as HTMLElement;
    // Os menus abertos daqui chegam pelo React, mas não estão na barra.
    if (!caixa.current!.contains(alvo)) return;
    // Enter segurado abre a ferramenta; repetido, acionaria a primeira ação dela.
    if (event.repeat && event.key === "Enter" && !alvo.matches("textarea, [contenteditable=true]")) event.preventDefault();
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    const proximo = vizinho(face(), alvo, event.key, vertical && !ativo);
    if (!proximo) return;
    event.preventDefault();
    event.stopPropagation();
    proximo.focus();
  };

  const { back = "Voltar", more = "Mais" } = labels ?? {}, dica: ToolbarSide = floating ? oposto[placement] : vertical ? "right" : "top";
  const contexto = useMemo(() => ({ ir, palco, dica, labels: { back, more }, classNames }), [ir, palco, dica, back, more, classNames]);
  const ponta = placement === "right" || placement === "bottom" ? "end" : "start";
  return (
    <BarraContexto.Provider value={contexto}><Ativo.Provider value={ativo}>
      <div
        ref={raiz} role="toolbar" aria-label={label} aria-orientation={vertical && !ativo ? "vertical" : "horizontal"} {...props}
        className={juntar(css.toolbar, floating && css.flutua, className)} data-vertical={vertical || undefined}
        data-x={floating && deLado ? ponta : align} data-y={floating ? deLado ? align : ponta : "start"}
      >
        <div
          ref={caixa} className={juntar(css.caixa, floating && material.barra, classNames.bar)} data-appearance={floating ? undefined : appearance} {...(floating ? material.atributos : null)}
          onKeyDownCapture={teclar} onFocus={event => fila(face(), event.target)} onBlur={event => { if (!caixa.current!.contains(event.relatedTarget)) fila(face()); }}
        >
          <Antes de={ativo} avisar={() => { antes.current = desenhadas(); }} />
          <div ref={setPalco} className={css.palco}>
            <div ref={principal} className={css.face} data-face="" data-inativa={ativo ? "" : undefined} inert={inerte(ativo !== "")}>
              {children}
              <Mais face={principal} aberto={menu} vertical={vertical} aoFechar={event => { if (ativo) { event.preventDefault(); focar(""); } }} />
            </div>
          </div>
        </div>
        <span ref={regua} className={css.regua} />
      </div>
    </Ativo.Provider></BarraContexto.Provider>
  );
});

export interface ToolbarGroupProps extends HTMLAttributes<HTMLDivElement> {
  /** Nome do grupo. */
  label: string;
  /** Sem espaço, o grupo de menor número vai antes para "Mais"; no empate, o último. */
  priority?: number;
}
export const ToolbarGroup = forwardRef<HTMLDivElement, ToolbarGroupProps>(function ToolbarGroup({ label, priority = 0, className, ...props }, ref) {
  return <div ref={ref} role="group" aria-label={label} {...props} data-prioridade={priority} className={juntar(css.grupo, className)} />;
});

export const ToolbarSeparator = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(function ToolbarSeparator({ className, ...props }, ref) {
  return <div ref={ref} role="separator" {...props} className={juntar(css.separador, className)} />;
});

export interface ToolbarPanelProps extends Omit<ToolbarButtonProps, "value" | "pressed"> {
  /** Identifica a ferramenta em `activePanel`. */
  value: string;
  /** Os controles da ferramenta. */
  children: ReactNode;
}
/** O botão de uma ferramenta e o que a barra mostra quando ela é escolhida. */
export const ToolbarPanel = forwardRef<HTMLButtonElement, ToolbarPanelProps>(function ToolbarPanel({ value, children, onClick, ...botao }, ref) {
  const { ir, palco, labels, classNames } = useBarra(), ativo = useContext(Ativo), fora = useContext(Caminho), caminho = fora ? `${fora}/${value}` : value;
  const atual = ativo === caminho, aberto = `${ativo}/`.startsWith(`${caminho}/`);
  const no = useRef<HTMLDivElement>(null), [fica, setFica] = useState(aberto);
  if (aberto && !fica) setFica(true);
  // Fechada, a ferramenta some da página depois de apagar.
  useIsoLayoutEffect(() => { if (!aberto && fica) return aoParar(no.current, () => setFica(false)); }, [aberto, fica]);
  return (
    <>
      <ToolbarButton ref={ref} aria-expanded={aberto} {...botao} data-abre={caminho} onClick={event => { onClick?.(event); if (!event.defaultPrevented) ir(caminho, event.nativeEvent); }} />
      {fica && palco ? createPortal(
        <Caminho.Provider value={caminho}>
          <div ref={no} role="group" aria-label={botao.label} className={juntar(css.face, css.painel, classNames.panel)} data-face={caminho} data-inativa={atual ? undefined : ""} inert={inerte(!atual)}>
            <ToolbarButton label={labels.back} shortcut="Esc" icon={<ArrowLeft size={18} {...traco} />} className={classNames.back} data-voltar="" onClick={event => ir(fora, event.nativeEvent)} />
            {children}
          </div>
        </Caminho.Provider>, palco) : null}
    </>
  );
});
