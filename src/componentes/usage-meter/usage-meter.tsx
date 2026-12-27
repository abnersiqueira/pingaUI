"use client";

import { CircleAlert, TriangleAlert } from "lucide-react";
import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { traco } from "../../pecas/icone";
import { Numero } from "../../pecas/Numero";
import { andar } from "../../pecas/setas";
import leitor from "../../pecas/so-leitor.module.css";
import { Badge } from "../badge/badge";
import styles from "./usage-meter.module.css";

export interface UsageMeterSegment { id: string; label: string; value: number }
export interface UsageMeterProps {
  label: string;
  segments: UsageMeterSegment[];
  limit: number;
  unit?: string;
  decimals?: number;
  freeLabel?: string;
  overLabel?: string;
  /** Fração do limite a partir da qual o resumo avisa que está quase cheio. */
  warnAt?: number;
}

const SOBRA = " sobra";

export function UsageMeter({ label, segments, limit, unit = "", decimals = 1, freeLabel = "Livre", overLabel = "Acima do limite", warnAt = 0.9 }: UsageMeterProps) {
  const id = useId(), legenda = useRef<HTMLDivElement>(null), dedo = useRef(false);
  // `sob`: o mouse ou o foco do teclado passa por cima. `preso`: a pessoa escolheu.
  const [sob, setSob] = useState<string>(), [preso, setPreso] = useState<string>(), [parada, setParada] = useState<string>();
  const teto = Math.max(0, limit) || 0, partes = segments.map(s => ({ ...s, value: Math.max(0, s.value) || 0 })), usado = partes.reduce((soma, s) => soma + s.value, 0), falta = teto - usado;
  const status = falta < 0 ? "over" : teto && usado / teto >= warnAt ? "near" : "ok", cheio = Math.max(teto, usado) || 1;
  const itens = [...partes, { id: SOBRA, label: falta < 0 ? overLabel : freeLabel, value: Math.abs(falta) }], ativo = itens.find(i => i.id === (sob ?? preso)), tab = itens.find(i => i.id === parada) ?? itens[0]!;
  const casas = (v: number, min = decimals) => new Intl.NumberFormat("pt-BR", { minimumFractionDigits: min, maximumFractionDigits: decimals }).format(v), com = (v: number, min?: number) => `${casas(v, min)}${unit ? ` ${unit}` : ""}`;
  const uso = `${com(usado)} de ${com(teto, 0)} em uso`, fatia = (v: number) => (teto ? ` · ${Math.round((v / teto) * 100)}% do plano` : "");
  const situacao = { ok: `${com(falta)} livres`, near: "Quase cheio", over: `${com(-falta)} a mais` }[status];

  useEffect(() => {
    if (preso === undefined) return;
    const soltar = (e: PointerEvent) => { if (!legenda.current?.contains(e.target as Node)) setPreso(undefined); };
    document.addEventListener("pointerdown", soltar);
    return () => document.removeEventListener("pointerdown", soltar);
  }, [preso]);
  const teclar = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key === "Escape" && ativo) { e.stopPropagation(); setPreso(undefined); setSob(undefined); return; }
    andar(e, e.currentTarget.querySelectorAll("button"));
  };
  const mouse = (qual: string) => ({ onPointerEnter: (e: { pointerType: string }) => { if (e.pointerType === "mouse") setSob(qual); }, onPointerLeave: () => setSob(undefined) });
  let antes = 0;
  return (
    <div role="group" aria-labelledby={id} className={styles.raiz} data-status={status} data-realce={ativo ? "" : undefined}>
      <div className={styles.topo}>
        <span id={id}>{label}</span>
        <Badge size="lg" className={styles.situacao} tone={status === "over" ? "danger" : status === "near" ? "warning" : "neutral"} icon={status === "over" ? <TriangleAlert {...traco} size={14} /> : status === "near" ? <CircleAlert {...traco} size={14} /> : undefined}>{situacao}</Badge>
      </div>
      <p className={styles.total}>
        <span className={leitor.srOnly}>{uso}</span>
        <span aria-hidden="true" className={styles.grande}><Numero texto={casas(ativo?.value ?? usado)} valor={ativo?.value ?? usado} /></span>
        <span aria-hidden="true">{ativo ? `${unit} ${ativo.id === SOBRA ? "·" : "em"} ${ativo.label}${fatia(ativo.value)}` : `${unit} de ${com(teto, 0)} em uso`}</span>
      </p>
      <div className={styles.barra}>
        <div role="img" className={styles.track} aria-label={`${label}: ${uso}. ${partes.map(s => `${s.label} ${com(s.value)}`).join(", ")}. ${falta < 0 ? `${overLabel} em ${com(-falta)}.` : `${com(falta)} livres${status === "near" ? ", quase cheio" : ""}.`}`}>
          {partes.map((s, i) => {
            const de = antes;
            antes += s.value;
            return <span key={s.id} className={styles.segment} data-ultimo={i === partes.length - 1 || undefined} data-highlight={ativo?.id === s.id ? "on" : undefined} style={{ "--_i": i, insetInlineStart: `${(de / cheio) * 100}%`, "--_w": `${(s.value / cheio) * 100}%` } as CSSProperties} {...mouse(s.id)} />;
          })}
          {falta < 0 ? <span className={styles.excesso} style={{ insetInlineStart: `${(teto / cheio) * 100}%` }} /> : null}
        </div>
        {/* O fim do uso, ou o limite que ele passou. */}
        {usado ? <span className={styles.end} data-limite={falta < 0 || undefined} style={{ insetInlineStart: `${(Math.min(usado, teto) / cheio) * 100}%` }} aria-hidden="true" /> : null}
      </div>
      <div ref={legenda} role="group" aria-label={`${label} por categoria`} className={styles.legenda} onKeyDown={teclar}>
        {itens.map((item, i) => (
          <button key={item.id} type="button" aria-label={`${item.label}, ${com(item.value)}`} aria-pressed={preso === item.id} tabIndex={item === tab ? 0 : -1} data-highlight={ativo === item ? "on" : undefined} {...mouse(item.id)}
            onPointerDown={() => { dedo.current = true; }} onFocus={() => { setParada(item.id); if (!dedo.current) setSob(item.id); }} onBlur={() => { dedo.current = false; setSob(undefined); }}
            onClick={() => { dedo.current = false; setPreso(preso === item.id ? undefined : item.id); }}>
            {item.id === SOBRA && falta < 0 ? <TriangleAlert {...traco} size={14} className={styles.alerta} /> : <i data-livre={item.id === SOBRA || undefined} style={{ "--_i": i } as CSSProperties} aria-hidden="true" />}
            <span className={styles.rotulo}>{item.label}</span>
            <span className={styles.valor}><b><Numero texto={casas(item.value)} valor={item.value} /></b>{unit ? ` ${unit}` : ""}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export default UsageMeter;
