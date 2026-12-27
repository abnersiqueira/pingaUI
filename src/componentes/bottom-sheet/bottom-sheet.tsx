"use client";

import * as Radix from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { juntar } from "../../pecas/aparencia";
import { arrastar } from "../../pecas/arrastar";
import camada from "../../pecas/camada.module.css";
import fechar from "../../pecas/fechar.module.css";
import { traco } from "../../pecas/icone";
import { LembrarQuemAbriu, useVoltarFoco } from "../../pecas/quemAbriu";
import leitor from "../../pecas/so-leitor.module.css";
import toque from "../../pecas/toque.module.css";
import veu from "../../pecas/veu.module.css";
import { DentroDoVidro, useVidro } from "../../pecas/vidro";
import { useCamada } from "../../tema/PingaTheme";
import styles from "./bottom-sheet.module.css";

export interface BottomSheetProps {
  trigger?: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  title: string;
  description?: string;
  /** Alturas em que o painel para, da menor à maior, como fração da tela. */
  detents?: number[];
  /** Em qual delas ele abre. */
  initialDetent?: number;
  onDetentChange?: (index: number) => void;
  closeLabel?: string;
  className?: string;
  children: ReactNode;
}
const paradasComuns = [0.45, 0.9];

export function BottomSheet({ trigger, open, defaultOpen = false, onOpenChange, ...props }: BottomSheetProps) {
  const naTela = useCamada();
  return (
    <Radix.Root open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange}>
      {trigger ? <Radix.Trigger asChild>{trigger}</Radix.Trigger> : null}
      <Radix.Portal container={naTela}><Folha {...props} /></Radix.Portal>
    </Radix.Root>
  );
}
export const BottomSheetClose = Radix.Close;

/** Montada a cada abertura: por isso volta sempre à altura inicial. */
function Folha({ title, description, detents = paradasComuns, initialDetent = 0, onDetentChange, closeLabel = "Fechar", className, children }: Omit<BottomSheetProps, "trigger" | "open" | "defaultOpen" | "onOpenChange">) {
  const paradas = detents.length ? detents.map(d => Math.min(1, Math.max(0.1, d))) : paradasComuns, ultima = paradas.length - 1;
  const [escolhida, setEscolhida] = useState(initialDetent), [fala, setFala] = useState(""), atual = Math.min(ultima, Math.max(0, escolhida)), inteira = atual === ultima;
  const fundo = useRef<HTMLDivElement>(null), folha = useRef<HTMLDivElement>(null), sair = useRef<HTMLButtonElement>(null), puxou = useRef(false), vidro = useVidro("thick"), [abertura, voltar] = useVoltarFoco();
  const parar = (i: number) => { if (i === atual || i < 0 || i > ultima) return; setEscolhida(i); setFala(i === ultima ? "Painel expandido" : i ? `Painel na altura ${i + 1} de ${ultima + 1}` : "Painel recolhido"); onDetentChange?.(i); };
  const puxar = (e: PointerEvent<HTMLElement>) => {
    const node = folha.current;
    puxou.current = false;
    if (!node || (e.target as Element).closest("button:not([data-alca])")) return;
    const alto = node.offsetHeight, tela = innerHeight, teto = paradas[ultima]! * tela;
    arrastar(e, {
      mover: dy => {
        puxou.current = true;
        node.dataset.puxada = "";
        const quer = alto - dy;
        // Passou do teto, resiste.
        node.style.height = `${Math.max(0, quer > teto ? teto + (quer - teto) * 0.2 : quer)}px`;
      },
      soltar: (dy, velocidade, valeu) => {
        delete node.dataset.puxada;
        // Vai para a parada mais perto de onde o gesto chegaria; abaixo da metade da menor, fecha.
        const chega = (alto - dy - velocidade * 180) / tela, perto = paradas.reduce((melhor, p, i) => (Math.abs(p - chega) < Math.abs(paradas[melhor]! - chega) ? i : melhor), 0);
        if (valeu && chega < paradas[0]! / 2) { sair.current?.click(); return; }
        node.style.height = "";
        if (valeu) parar(perto);
      },
    }, "y");
  };
  const teclar = (e: KeyboardEvent) => {
    const vai = { ArrowUp: atual + 1, ArrowDown: atual - 1, Home: ultima, End: 0 }[e.key];
    if (vai === undefined) return;
    e.preventDefault();
    parar(vai);
  };
  return (
    <>
      <Radix.Overlay ref={fundo} className={juntar(camada.espera, veu.veu, veu.esmaece, styles.veu)} />
      <Radix.Content
        ref={folha} {...(description ? {} : { "aria-describedby": undefined })} className={juntar(camada.espera, vidro.classe, styles.folha, className)} {...vidro.atributos} style={{ "--_parada": paradas[atual] } as CSSProperties}
        onOpenAutoFocus={e => { e.preventDefault(); folha.current?.focus({ preventScroll: true }); }} onCloseAutoFocus={voltar} onInteractOutside={e => { if (e.target !== fundo.current) e.preventDefault(); }}
      >
        <LembrarQuemAbriu abertura={abertura} />
        <header className={styles.topo} onPointerDown={puxar} onClickCapture={e => { if (puxou.current && e.detail) { puxou.current = false; e.preventDefault(); e.stopPropagation(); } }}>
          {ultima ? <button type="button" data-alca="" className={styles.alca} aria-label={inteira ? "Recolher painel" : "Expandir painel"} aria-expanded={inteira} onClick={() => parar(inteira ? 0 : atual + 1)} onKeyDown={teclar} /> : <span className={styles.alca} aria-hidden="true" />}
          <div><Radix.Title className={styles.titulo}>{title}</Radix.Title>{description ? <Radix.Description className={styles.ajuda}>{description}</Radix.Description> : null}</div>
          <Radix.Close ref={sair} className={juntar(toque.toque, fechar.fechar)} aria-label={closeLabel}><X {...traco} size={16} /></Radix.Close>
        </header>
        <div className={styles.corpo}><DentroDoVidro>{children}</DentroDoVidro></div>
        <span role="status" className={leitor.srOnly}>{fala}</span>
      </Radix.Content>
    </>
  );
}

export default BottomSheet;
