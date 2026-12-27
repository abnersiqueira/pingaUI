"use client";

import * as Radix from "@radix-ui/react-toast";
import { CircleCheck, Info, OctagonAlert, TriangleAlert, X } from "lucide-react";
import { useEffect, useRef, useSyncExternalStore, type RefObject } from "react";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";
import camada from "../../pecas/camada.module.css";
import { guardarDuploClique } from "../../pecas/duploClique";
import fechar from "../../pecas/fechar.module.css";
import { traco } from "../../pecas/icone";
import indicador from "../../pecas/indicador.module.css";
import { Moldura } from "../../pecas/Moldura";
import toque from "../../pecas/toque.module.css";
import vidro from "../../pecas/vidro.module.css";
import { arrastar, Pilha } from "./Pilha";
import { agir, emUso, toast, toastStore, type ToastItem } from "./toast";
import styles from "./toast.module.css";

const icons = { info: Info, success: CircleCheck, warning: TriangleAlert, danger: OctagonAlert };

export interface ToasterProps { label?: string; regionLabel?: string; closeLabel?: string }

export function Toaster({ label = "Aviso", regionLabel = "Avisos ({hotkey})", closeLabel = "Fechar" }: ToasterProps) {
  const items = useSyncExternalStore(toastStore.subscribe, toastStore.get, toastStore.getServer);
  const viewport = useRef<HTMLOListElement>(null), regiao = useRef<HTMLDivElement>(null);
  // Uma janela aberta puxa de volta o foco que sai dela; sem isto, F8 não chegaria aos avisos.
  // shortcut: só cala o que foi registrado depois; o Toaster precisa montar antes de a janela abrir.
  useEffect(() => {
    const release = (event: FocusEvent) => {
      const next = event.type === "focusin" ? event.target : event.relatedTarget;
      if (next instanceof Node && viewport.current?.parentElement?.contains(next)) event.stopImmediatePropagation();
    };
    // Com o foco nos avisos, Esc fecha o aviso. O Radix o entregaria à camada mais nova, que pode ser a janela.
    const escape = (event: KeyboardEvent) => {
      const region = viewport.current;
      const focused = document.activeElement;
      if (event.key !== "Escape" || !region?.contains(focused)) return;
      const open = [...region.querySelectorAll<HTMLElement>("[data-toast-id][data-state=open]")];
      const target = open.find(node => node.contains(focused)) ?? open.at(-1);
      if (!region.querySelector("[data-toast-id]")) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (!target) return; // O aviso ainda está saindo: um Esc repetido não pode fechar a janela.
      region.focus();
      toast.dismiss(target.dataset.toastId!);
    };
    window.addEventListener("keydown", escape, true);
    document.addEventListener("focusin", release);
    document.addEventListener("focusout", release);
    return () => {
      window.removeEventListener("keydown", escape, true);
      document.removeEventListener("focusin", release);
      document.removeEventListener("focusout", release);
    };
  }, []);

  return (
    <Radix.Provider label={label} swipeThreshold={80}>
      <Pilha lista={viewport}>
        {items.map(item => <Aviso key={item.id} {...{ item, closeLabel, viewport, regiao }} />)}
        <Radix.Viewport ref={viewport} className={styles.viewport} label={regionLabel} data-toast-list="" />
      </Pilha>
      {/* Existem antes do texto. O Radix só anuncia o aviso que nasce, não o que muda. */}
      <div ref={regiao} className={styles.srOnly}><div aria-live="polite" /><div aria-live="assertive" /></div>
    </Radix.Provider>
  );
}

interface AvisoProps { item: ToastItem; closeLabel: string; viewport: RefObject<HTMLOListElement | null>; regiao: RefObject<HTMLDivElement | null> }

function Aviso({ item, closeLabel, viewport, regiao }: AvisoProps) {
  const { id, title, description, action, tone = "info" } = item;
  const node = useRef<HTMLLIElement>(null), apertado = useRef(false);
  return (
    <Radix.Root
      ref={node}
      className={`${camada.espera} ${vidro.vidro} ${styles.toast}`}
      data-tone={tone}
      data-toast-id={id}
      open={item.open}
      type={tone === "danger" ? "foreground" : "background"}
      duration={Infinity}
      onOpenChange={open => {
        // O Radix fecha o aviso mais novo com qualquer Esc da página. Com o foco nos avisos, quem cuida é o Toaster.
        if (!open && (window.event as KeyboardEvent | undefined)?.key !== "Escape") toast.dismiss(id);
      }}
      // Depois de um arrasto, o Radix cancela o próximo clique. Em toque esse clique não vem, e ele cancelaria o de outro gesto.
      onPointerDown={event => {
        if (event.currentTarget.dataset.swipe) event.currentTarget.dispatchEvent(new MouseEvent("click"));
        apertado.current = true;
      }}
      onPointerUp={() => { apertado.current = false; }}
      // Solto fora do aviso, o arrasto não termina para o Radix, e o aviso grudaria no mouse.
      onPointerMove={event => { if (apertado.current && event.pointerType === "mouse" && !event.buttons) event.currentTarget.dispatchEvent(new PointerEvent("pointerup", event.nativeEvent)); }}
      style={{ touchAction: "pan-y" }}
      onSwipeCancel={event => arrastar(event.currentTarget, event.detail.delta.x, "--g-spring")}
      onSwipeEnd={event => arrastar(event.currentTarget, event.detail.delta.x - event.currentTarget.offsetWidth - 48, "--g-enter")}
      // O Radix não trata o gesto que o navegador interrompe, e o aviso ficaria parado fora do lugar.
      onPointerCancel={event => event.currentTarget.dispatchEvent(new PointerEvent("pointerup", event.nativeEvent))}
    >
      <Vida {...{ item, node, viewport, regiao }} />
      {tone === "loading" ? <span key={tone} className={`${indicador.spinner} ${styles.icon}`} data-spinning="" data-icon="" /> : <Icone key={tone} tone={tone} />}
      <div className={styles.text}>
        <Radix.Title key={`t${title}`} className={styles.title} data-title>{title}</Radix.Title>{" "}
        {description ? <Radix.Description key={`d${description}`} className={styles.description}>{description}</Radix.Description> : null}{" "}
        {action ? (
          <Radix.Action
            className={`${toque.toque} ${styles.action}`} altText={action.label}
            onClick={event => {
              if (event.defaultPrevented) return; // fim de um arrasto que começou no botão
              guardarDuploClique(event.nativeEvent, viewport.current);
              agir(item);
              // A ação trocou este aviso, como "Tentar de novo" que vira "Enviando": ele continua, e o Radix não o fecha.
              if (toastStore.get().find(outro => outro.id === id) !== item) event.preventDefault();
            }}
          >
            {action.label}
          </Radix.Action>
        ) : null}
      </div>
      <Radix.Close className={`${toque.toque} ${fechar.fechar} ${styles.close}`} aria-label={closeLabel} data-toast-close="" onClick={event => guardarDuploClique(event.nativeEvent, viewport.current)}><X size={14} {...traco} /></Radix.Close>
    </Radix.Root>
  );
}

const Icone = ({ tone }: { tone: keyof typeof icons }) => { const Desenho = icons[tone]; return <Desenho className={styles.icon} size={18} data-icon {...traco} />; };

/** Dentro do Radix.Root, para existir só enquanto o aviso está na página: assim, um update anuncia aqui ou, se o aviso voltou a nascer, no Radix. */
function Vida({ item, node, viewport, regiao }: Omit<AvisoProps, "closeLabel"> & { node: RefObject<HTMLLIElement | null> }) {
  const { vez } = item, lida = useRef(vez), nasceu = useRef(performance.now());
  useIsoLayoutEffect(() => {
    // O mais novo aparece, a não ser que a pessoa esteja usando os outros.
    const lista = viewport.current;
    if (lista && !emUso(lista)) lista.scrollTop = lista.scrollHeight;
  }, [viewport]);
  useEffect(() => {
    if (lida.current === vez) return;
    lida.current = vez;
    // Um elemento por fala: num só, frases iguais ou seguidas se perderiam.
    const fala = document.createElement("p");
    fala.textContent = [item.title, item.description, item.action?.label].filter(Boolean).join(" ");
    const alvo = regiao.current?.querySelector(`[aria-live="${item.tone === "danger" ? "assertive" : "polite"}"]`);
    const falar = () => { alvo?.append(fala); setTimeout(() => fala.remove(), 1000); };
    // O Radix anuncia o nascimento dois quadros depois. Um resultado imediato, falado antes, terminaria em "Enviando".
    const falta = nasceu.current + 100 - performance.now();
    if (falta > 0) setTimeout(falar, falta); else falar();
  });
  return <Moldura node={node} texto={vez} eixo="height">{null}</Moldura>;
}
