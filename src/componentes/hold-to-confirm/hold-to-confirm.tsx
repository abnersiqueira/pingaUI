"use client";

import { Check, Trash2 } from "lucide-react";
import { useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode } from "react";
import { useEvento } from "../../ganchos/useEvento";
import { juntar } from "../../pecas/aparencia";
import { traco } from "../../pecas/icone";
import leitor from "../../pecas/so-leitor.module.css";
import { Troca } from "../../pecas/Troca";
import styles from "./hold-to-confirm.module.css";

export interface HoldToConfirmProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "onClick" | "onDrag" | "onDragEnd" | "onDragStart" | "onAnimationStart" | "onAnimationEnd"> {
  label: string;
  confirmedLabel?: string;
  onConfirm: () => void;
  /** Quanto segurar, em ms. */
  duration?: number;
  icon?: ReactNode;
  tone?: "accent" | "danger" | "neutral";
  /** Controla se já foi confirmado. Sem ela, confirma uma vez e fica assim. */
  confirmed?: boolean;
  onHoldChange?: (holding: boolean) => void;
}

export function HoldToConfirm({ label, confirmedLabel = "Feito", onConfirm, duration = 1200, icon, tone = "accent", confirmed, onHoldChange, className, disabled, onPointerDown, onPointerUp, onPointerLeave, onPointerCancel, onKeyDown, onKeyUp, onBlur, onContextMenu, style, ...props }: HoldToConfirmProps) {
  const dica = useId(), espera = useRef<ReturnType<typeof setTimeout>>(undefined), armado = useRef(0);
  const [feito, setFeito] = useState(false), [segurando, setSegurando] = useState(false), [pedido, setPedido] = useState("");
  const pronto = confirmed ?? feito;
  const confirmar = useEvento(() => { setFeito(true); onConfirm(); });
  const segurar = () => {
    if (disabled || pronto || espera.current) return;
    setSegurando(true);
    onHoldChange?.(true);
    espera.current = setTimeout(() => { largar(); confirmar(); }, duration);
  };
  const largar = useEvento(() => {
    if (!espera.current) return;
    clearTimeout(espera.current);
    espera.current = undefined;
    setSegurando(false);
    onHoldChange?.(false);
  });
  useEffect(() => () => clearTimeout(espera.current), []);
  // O leitor de tela e o controle por voz só sabem clicar: para eles, vale acionar duas vezes.
  const clicar = (event: MouseEvent) => {
    if (event.detail || pronto) return;
    if (event.timeStamp - armado.current < 6000 && armado.current) { armado.current = 0; setPedido(""); confirmar(); return; }
    armado.current = event.timeStamp;
    setPedido("Acione de novo para confirmar.");
  };
  const tecla = (event: KeyboardEvent) => event.key === "Enter" || event.key === " ";
  return (
    <>
      <button
        type="button" aria-describedby={pronto ? undefined : dica} {...props} disabled={disabled} className={juntar(styles.botao, className)} style={{ ...style, "--_tempo": `${duration}ms` } as CSSProperties} data-tone={tone} data-segurando={segurando || undefined} data-feito={pronto || undefined}
        onPointerDown={(event: PointerEvent<HTMLButtonElement>) => { onPointerDown?.(event); if (event.button === 0) segurar(); }}
        onPointerUp={event => { onPointerUp?.(event); largar(); }} onPointerLeave={event => { onPointerLeave?.(event); largar(); }} onPointerCancel={event => { onPointerCancel?.(event); largar(); }}
        onKeyDown={event => { onKeyDown?.(event); if (tecla(event)) { event.preventDefault(); segurar(); } }} onKeyUp={event => { onKeyUp?.(event); if (tecla(event)) { event.preventDefault(); largar(); } }}
        onBlur={event => { onBlur?.(event); largar(); }} onClick={clicar}
        // O toque longo do celular abriria o menu do navegador.
        onContextMenu={event => { onContextMenu?.(event); event.preventDefault(); }}
      >
        <Troca chave={String(pronto)}>
          <span className={styles.face}>{pronto ? <Check size={18} {...traco} /> : <span className={styles.icone} aria-hidden="true">{icon ?? <Trash2 size={18} {...traco} />}</span>}{pronto ? confirmedLabel : label}</span>
        </Troca>
        {pronto ? null : <span className={styles.cheio} aria-hidden="true"><span className={styles.face}><span className={styles.icone}>{icon ?? <Trash2 size={18} {...traco} />}</span><span data-copia={label} /></span></span>}
      </button>
      <span id={dica} hidden>{`Segure por ${(duration / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} s para confirmar.`}</span>
      <span role="status" className={leitor.srOnly}>{pronto ? confirmedLabel : pedido}</span>
    </>
  );
}

export default HoldToConfirm;
