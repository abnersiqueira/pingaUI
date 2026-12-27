"use client";

import { ArrowLeft, X } from "lucide-react";
import {
  Component, forwardRef, Fragment, useEffect, useId, useImperativeHandle, useRef, useState,
  type CSSProperties, type FocusEvent, type HTMLAttributes, type KeyboardEvent, type PointerEvent, type ReactNode, type Ref,
} from "react";
import { flushSync } from "react-dom";
import { useEvento } from "../../ganchos/useEvento";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";
import { inerte } from "../../lib/inerte";
import { juntar, type Appearance } from "../../pecas/aparencia";
import { guardarDuploClique } from "../../pecas/duploClique";
import leitor from "../../pecas/so-leitor.module.css";
import fecharCss from "../../pecas/fechar.module.css";
import { traco } from "../../pecas/icone";
import painelCss from "../../pecas/painel.module.css";
import { aoParar } from "../../pecas/ritmo";
import toque from "../../pecas/toque.module.css";
import { SobreVidro, useVidro } from "../../pecas/vidro";
import { Button } from "../button/Button";
import { arrastar } from "../../pecas/arrastar";
import css from "./split-view.module.css";

/** `column`: ao lado da lista. `drawer`: gaveta por cima dela. `full`: no lugar dela. */
export type SplitViewMode = "column" | "drawer" | "full";
export type SplitViewArea = "list" | "inspector";
export interface SplitViewControls {
  /** Leva o foco ao último controle usado da área. */
  focus: (area: SplitViewArea) => void;
  /** Antes de trocar de item: responde `true` se pode, na hora ou depois de a pessoa decidir o que fazer com o que não salvou. */
  confirmLeave: () => Promise<boolean>;
}
export interface SplitViewLabels {
  list: string; inspector: string; back: string; close: string; resize: string;
  opened: (name: string) => string;
  question: string; keep: string; discard: string;
}
export type SplitViewPart = "list" | "divider" | "inspector" | "header" | "title" | "body" | "question" | "footer";

export interface SplitViewProps extends HTMLAttributes<HTMLDivElement> {
  /** A lista. */
  children: ReactNode;
  /** O registro aberto. Dê uma `key` por registro. Ao fechar, o último continua à vista até a saída terminar. */
  inspector: ReactNode;
  /** Título do inspetor e nome dele para o leitor de tela. */
  inspectorLabel: string;
  open: boolean;
  /** Chamada com `false` por fechar, voltar, Esc ou arrastar a gaveta, já com a resposta sobre o que não foi salvo. */
  onOpenChange: (open: boolean) => void;
  /** Nada escolhido: ocupa a coluna. Na gaveta e na tela cheia, não aparece. */
  placeholder?: ReactNode;
  /** Há alterações não salvas: sair pergunta antes. */
  unsaved?: boolean;
  /** Botões ao lado do título. */
  actions?: ReactNode;
  /** Preso ao pé do inspetor: Salvar, Cancelar. */
  footer?: ReactNode;
  /** Largura da coluna, em px. */
  width?: number;
  defaultWidth?: number;
  /** Ao soltar o divisor e a cada tecla, não a cada quadro. */
  onWidthChange?: (width: number) => void;
  minWidth?: number;
  maxWidth?: number;
  /** A partir de que largura do contêiner vale cada modo. Abaixo de `drawer`, tela cheia. */
  breakpoints?: { column?: number; drawer?: number };
  appearance?: Appearance;
  labels?: Partial<SplitViewLabels>;
  classNames?: Partial<Record<SplitViewPart, string>>;
  controls?: Ref<SplitViewControls>;
}

const textos: SplitViewLabels = {
  list: "Lista", inspector: "Detalhes", back: "Voltar", close: "Fechar", resize: "Largura dos detalhes",
  opened: nome => `${nome} aberto ao lado. F6 muda de área.`,
  question: "Descartar as alterações?", keep: "Continuar editando", discard: "Descartar",
};
const modos: SplitViewMode[] = ["full", "drawer", "column"];
/** Trocar de modo pode tirar a barra de rolagem da página, e a largura que ela devolve desfaria a troca, sem fim. */
const FOLGA = 20;
const focavel = "a[href], button, input, select, textarea, [contenteditable], [tabindex]";
const digitavel = "input, select, textarea, [contenteditable]:not([contenteditable='false'])";
const semClasses: Partial<Record<SplitViewPart, string>> = {};

/** Avisa um instante antes de a página mudar: depois, não há como saber onde a linha estava nem de onde o foco saiu. */
class Antes extends Component<{ de: string; avisar: () => void }> {
  getSnapshotBeforeUpdate(antes: { de: string }) { if (antes.de !== this.props.de) this.props.avisar(); return null; }
  componentDidUpdate() {}
  render() { return null; }
}

/** Lista com um inspetor ao lado, que vira coluna, gaveta ou tela cheia conforme a largura do contêiner, sem remontar. */
export const SplitView = forwardRef<HTMLDivElement, SplitViewProps>(function SplitView({
  children, inspector, inspectorLabel, open, onOpenChange, placeholder, unsaved = false, actions, footer,
  width, defaultWidth = 360, onWidthChange, minWidth = 280, maxWidth = 480, breakpoints, appearance = "flat",
  labels, classNames: c = semClasses, controls, className, onKeyDown, ...props
}, ref) {
  const raiz = useRef<HTMLDivElement>(null), lista = useRef<HTMLDivElement>(null), painel = useRef<HTMLElement>(null), corpo = useRef<HTMLDivElement>(null), continuar = useRef<HTMLButtonElement>(null);
  const arraste = useRef<(() => void) | undefined>(undefined);
  const l = { ...textos, ...labels }, id = useId(), vidro = useVidro("thick");
  useImperativeHandle(ref, () => raiz.current!);

  // Sem valor até medir: no servidor, quem escolhe é a consulta de contêiner do CSS.
  const [modo, setModo] = useState<SplitViewMode>();
  /** A coluna nunca passa de 60% do contêiner, como no CSS: o divisor não promete largura que não existe. */
  const [cabe, setCabe] = useState(Infinity), teto = Math.min(maxWidth, cabe);
  const estreitou = useRef(-Infinity), coluna = breakpoints?.column ?? 960, gaveta = breakpoints?.drawer ?? 600;
  const medir = useEvento(() => {
    const largura = raiz.current!.offsetWidth, novo = largura >= coluna ? "column" : largura >= gaveta ? "drawer" : "full";
    if (!largura) return;
    setCabe(novo === "column" && largura * .6 < maxWidth ? Math.floor(largura * .6) : Infinity);
    if (novo === modo) return;
    const desce = modo && modos.indexOf(novo) < modos.indexOf(modo);
    if (modo && !desce && largura - estreitou.current < FOLGA) return;
    estreitou.current = desce ? largura : -Infinity;
    setModo(novo);
  });
  useIsoLayoutEffect(() => {
    medir();
    // Na hora: um quadro no modo errado apareceria como um pisco.
    const regua = new ResizeObserver(() => flushSync(medir));
    regua.observe(raiz.current!);
    return () => regua.disconnect();
  }, [medir, coluna, gaveta]);

  const naColuna = !modo || modo === "column", vazio = !open && naColuna && placeholder != null;
  const [era, setEra] = useState(open), [saindo, setSaindo] = useState(false), [mexeu, setMexeu] = useState(false);
  if (era !== open) { setEra(open); setSaindo(!open && !vazio); setMexeu(true); }
  // Quem abre com a página, ou toma o lugar do aviso, só aparece.
  const ultimo = useRef({ inspector, inspectorLabel, actions, footer }), visto = open || !saindo ? { inspector, inspectorLabel, actions, footer } : ultimo.current;
  useIsoLayoutEffect(() => { if (open) ultimo.current = visto; });

  /** O último controle usado em cada área, e a linha de onde o registro atual foi aberto. */
  const naLista = useRef<HTMLElement | null>(null), dentro = useRef<HTMLElement | null>(null), origem = useRef<HTMLElement | null>(null);
  const anotar = (onde: typeof naLista) => ({ target, currentTarget }: FocusEvent<HTMLElement>) => { if (target !== currentTarget && currentTarget.contains(target) && !target.matches("[role=separator]")) onde.current = target as HTMLElement; };
  /** A linha pode ter sido excluída, ou o botão, desligado: aí vale a área. */
  const levar = (alvo: HTMLElement | null, caixa: HTMLElement | null) => {
    if (alvo?.isConnected && !alvo.closest("[inert]")) alvo.focus({ preventScroll: true });
    if (!alvo || document.activeElement !== alvo) caixa?.focus({ preventScroll: true });
    else if (caixa?.contains(alvo)) alvo.scrollIntoView?.({ block: "nearest", behavior: "instant" });
  };
  const focar = useEvento((area: SplitViewArea) => { if (area === "list") levar(naLista.current, lista.current); else levar(dentro.current, painel.current); });

  const ancora = useRef<{ alvo: Element; topo: number } | null>(null), focoNoPainel = useRef(false), clique = useRef<Event>(undefined);
  // Aqui `open` ainda é o de antes.
  const antes = useEvento(() => {
    focoNoPainel.current = Boolean(painel.current?.contains(document.activeElement));
    const caixa = lista.current!, area = caixa.getBoundingClientRect(), o = open ? origem.current : naLista.current, r = o?.getBoundingClientRect();
    const alvo = o && r && caixa.contains(o) && r.bottom > area.top && r.top < area.bottom ? o : document.elementFromPoint?.(area.left + area.width / 3, (Math.max(0, area.top) + Math.min(innerHeight, area.bottom)) / 2);
    ancora.current = alvo && alvo !== caixa && caixa.contains(alvo) ? { alvo, topo: alvo.getBoundingClientRect().top } : null;
  });
  const aberto = useRef(open);
  useIsoLayoutEffect(() => {
    if (aberto.current === open) return;
    aberto.current = open;
    // A lista mudou de largura, o texto quebrou em outro lugar, e a linha andou: a rolagem anda junto.
    if (ancora.current) {
      const { alvo, topo } = ancora.current, falta = alvo.getBoundingClientRect().top - topo;
      for (let p = alvo.parentElement; alvo.isConnected && Math.abs(falta) >= 1 && p && raiz.current!.contains(p); p = p.parentElement) {
        if (p.scrollHeight > p.clientHeight && /auto|scroll/.test(getComputedStyle(p).overflowY)) { p.scrollBy({ top: falta, behavior: "instant" }); break; }
      }
    }
    if (open) {
      const { activeElement: foco, body } = document;
      origem.current = foco && foco !== body && !raiz.current!.contains(foco) ? foco as HTMLElement : naLista.current;
      dentro.current = null;
      guardarDuploClique(clique.current, lista.current);
      return;
    }
    // A gaveta solta no meio do caminho sai de onde está.
    painel.current?.style.removeProperty("translate");
    if (focoNoPainel.current) levar(origem.current, lista.current);
    return aoParar(painel.current, () => setSaindo(false));
  }, [open]);
  useIsoLayoutEffect(() => {
    arraste.current?.();
    const foco = document.activeElement;
    // Quem ainda não mexeu em nada está lendo outra parte da página.
    const mexeram = mexeu || naLista.current || dentro.current;
    if (open && modo === "full" && mexeram && (foco === document.body || lista.current!.contains(foco))) focar("inspector");
  }, [open, modo, focar]);

  // Outro registro começa do alto.
  const registro = typeof inspector === "object" && inspector && "key" in inspector ? inspector.key : null;
  useIsoLayoutEffect(() => {
    if (corpo.current) corpo.current.scrollTop = 0;
    if (naLista.current && lista.current!.contains(document.activeElement)) origem.current = naLista.current;
  }, [registro]);

  const responder = useRef<((sai: boolean) => void) | null>(null), [perguntando, setPerguntando] = useState(false), voltarA = useRef<HTMLElement | null>(null);
  const naPergunta = () => continuar.current?.parentElement?.contains(document.activeElement);
  const decidir = useEvento((sai: boolean) => {
    setPerguntando(false);
    // Quem já foi para outro lugar fica lá.
    if (naPergunta()) levar(voltarA.current, painel.current);
    responder.current?.(sai);
    responder.current = null;
  });
  const confirmar = useEvento(() => {
    if (!open || !unsaved) return Promise.resolve(true);
    responder.current?.(false);
    const foco = document.activeElement;
    // O Safari não dá foco ao botão clicado.
    if (!naPergunta()) voltarA.current = foco === lista.current || foco === document.body ? naLista.current : foco as HTMLElement;
    setPerguntando(true);
    continuar.current?.focus();
    return new Promise<boolean>(r => { responder.current = r; });
  });
  const fechar = useEvento((evento?: Event) => {
    // No mesmo ponto da tela, agora há uma linha da lista.
    guardarDuploClique(evento);
    if (!unsaved) onOpenChange(false); else void confirmar().then(sai => { if (sai) onOpenChange(false); });
  });
  useImperativeHandle(controls, () => ({ focus: focar, confirmLeave: confirmar }), [focar, confirmar]);
  // Salvou: não há mais o que perder, e a pessoa segue para onde ia. Fechou por fora: não há mais para onde ir.
  useIsoLayoutEffect(() => { if (perguntando) { if (open && unsaved) continuar.current?.focus(); else decidir(open); } }, [perguntando, open, unsaved, decidir]);
  useEffect(() => () => { responder.current?.(false); arraste.current?.(); }, []);

  const [propria, setPropria] = useState(defaultWidth), largura = Math.min(width ?? propria, cabe);
  const limitar = (px: number) => Math.round(Math.min(teto, Math.max(minWidth, px)));
  const mudarLargura = (px: number) => { const nova = limitar(px); setPropria(nova); if (nova !== largura) onWidthChange?.(nova); };
  /** 1 quando o inspetor está à direita. */
  const sentido = () => getComputedStyle(raiz.current!).direction === "rtl" ? -1 : 1;

  const pegarDivisor = (e: PointerEvent<HTMLElement>) => {
    const no = painel.current!, l = lista.current!, de = no.offsetWidth, s = sentido();
    e.currentTarget.focus({ preventScroll: true });
    arraste.current = arrastar(e, {
      mover: dx => {
        // A lista fica como está até soltar: refazer mil linhas a cada quadro travaria o arraste.
        if (!l.style.flex) { l.style.flex = `0 0 ${l.offsetWidth}px`; no.dataset.resizing = ""; }
        no.style.width = `${limitar(de - dx * s)}px`;
      },
      soltar: (dx, _, valeu) => {
        if (valeu) flushSync(() => mudarLargura(de - dx * s));
        l.style.removeProperty("flex");
        no.style.removeProperty("width");
        delete no.dataset.resizing;
      },
    });
  };
  const teclarNoDivisor = (e: KeyboardEvent) => {
    const agora = painel.current!.offsetWidth || largura, passo = (e.shiftKey ? 64 : 16) * sentido();
    const nova = { ArrowLeft: agora + passo, ArrowRight: agora - passo, Home: minWidth, End: teto }[e.key];
    if (nova === undefined) return;
    e.preventDefault();
    mudarLargura(nova);
  };
  const pegarGaveta = (e: PointerEvent<HTMLElement>) => {
    if (modo !== "drawer" || !open || (e.target as Element).closest(focavel) !== painel.current) return;
    const no = painel.current!, s = sentido(), r = no.getBoundingClientRect(), fora = raiz.current!.getBoundingClientRect();
    // Pega no meio da entrada: segue de onde está.
    const de = s > 0 ? r.right - fora.right : fora.left - r.left;
    arraste.current = arrastar(e, {
      mover: dx => { const px = de + dx * s; no.dataset.dragging = ""; no.style.translate = `${s * (px > 0 ? px : -Math.sqrt(-px))}px`; },
      soltar: (dx, velocidade, valeu) => {
        const px = de + dx * s;
        delete no.dataset.dragging;
        if (valeu && px > 0 && (px > r.width / 3 || velocidade * s > 0.5)) flushSync(() => fechar());
        no.style.removeProperty("translate");
      },
    });
  };

  const teclar = (e: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(e);
    const alvo = e.target as Element;
    // Uma janela aberta daqui também manda as teclas dela.
    if (e.defaultPrevented || e.nativeEvent.isComposing || !open || !raiz.current!.contains(alvo)) return;
    if (e.key === "F6" && !e.ctrlKey && !e.altKey && !e.metaKey && modo !== "full") focar(painel.current!.contains(alvo) ? "list" : "inspector");
    else if (e.key !== "Escape") return;
    else if (perguntando) decidir(false);
    else if (naColuna || (lista.current!.contains(alvo) && alvo.matches(digitavel))) return;
    else fechar();
    e.preventDefault();
    e.stopPropagation();
  };

  const emGaveta = modo === "drawer", cheia = modo === "full", ficha = open || saindo;
  return (
    <div {...props} ref={raiz} className={juntar(painelCss.painel, css.raiz, className)} data-appearance={appearance} data-mode={modo} onKeyDown={teclar}>
      <Antes de={`${open}`} avisar={antes} />
      {/* Na tela cheia, o foco entra no inspetor, e o nome dele já é lido.
          Antes da lista: um irmão depois do inspetor faria o navegador recalcular o estilo de todas as linhas ao abrir. */}
      <span role="status" className={leitor.srOnly}>{open && mexeu && !cheia ? l.opened(inspectorLabel) : null}</span>
      <div ref={lista} role="group" aria-label={l.list} tabIndex={-1} className={juntar(css.lista, c.list)} inert={inerte(open && cheia)}
        onFocusCapture={anotar(naLista)} onClickCapture={e => { clique.current = e.nativeEvent; }}
        onPointerDownCapture={e => { const alvo = (e.target as Element).closest<HTMLElement>(focavel); if (alvo && alvo !== e.currentTarget && e.currentTarget.contains(alvo)) naLista.current = alvo; }}>
        {children}
      </div>
      {ficha || vazio ? (
        <section ref={painel} id={id} aria-label={ficha ? visto.inspectorLabel : l.inspector} tabIndex={-1} inert={inerte(!open && !vazio)} onFocusCapture={anotar(dentro)}
          {...(emGaveta ? vidro.atributos : null)} className={juntar(emGaveta && vidro.classe, css.painel, c.inspector)} style={{ "--_w": `${largura}px` } as CSSProperties}
          data-state={open || vazio ? "open" : "closed"} data-animated={mexeu && !vazio ? "" : undefined}>
          {naColuna && (open || vazio) ? (
            <div role="separator" tabIndex={0} aria-orientation="vertical" aria-label={l.resize} aria-controls={id} aria-valuenow={largura} aria-valuemin={Math.min(minWidth, teto)} aria-valuemax={teto} aria-valuetext={`${largura} px`}
              className={juntar(css.divisor, c.divider)} onPointerDown={pegarDivisor} onKeyDown={teclarNoDivisor} onDoubleClick={() => mudarLargura(defaultWidth)} />
          ) : null}
          <SobreVidro.Provider value={emGaveta || vidro.atributos["data-depth"] === ""}>
            {ficha ? (
              <header className={juntar(css.cabecalho, c.header)} onPointerDown={pegarGaveta}>
                {/* Um botão só nos três modos: quem está com o foco nele não o perde ao mudar de largura. */}
                <button type="button" className={juntar(toque.toque, fecharCss.fechar, css.fechar)} aria-label={cheia ? l.back : l.close} onClick={e => fechar(e.nativeEvent)}>{cheia ? <ArrowLeft {...traco} size={18} /> : <X {...traco} size={18} />}</button>
                <h2 className={juntar(css.titulo, c.title)}>{visto.inspectorLabel}</h2>
                {visto.actions != null ? <div className={css.acoes}>{visto.actions}</div> : null}
              </header>
            ) : null}
            <div ref={corpo} className={juntar(css.corpo, c.body)}><Fragment key={ficha ? "ficha" : "vazio"}>{ficha ? visto.inspector : placeholder}</Fragment></div>
            {perguntando ? (
              <div role="group" aria-labelledby={`${id}p`} className={juntar(css.pergunta, c.question)}>
                <span id={`${id}p`}>{l.question}</span>
                <Button ref={continuar} size="sm" variant="secondary" onClick={() => decidir(false)}>{l.keep}</Button>
                <Button size="sm" variant="danger" onClick={e => { guardarDuploClique(e.nativeEvent); decidir(true); }}>{l.discard}</Button>
              </div>
            ) : null}
            {ficha && visto.footer != null ? <footer className={juntar(css.rodape, c.footer)}>{visto.footer}</footer> : null}
          </SobreVidro.Provider>
        </section>
      ) : null}
    </div>
  );
});
