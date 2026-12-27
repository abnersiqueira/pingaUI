"use client";

import type { ReactNode, SVGProps } from "react";
import { juntar } from "../../pecas/aparencia";
import styles from "./icon-morph.module.css";

export type IconMorphName = "menu" | "play" | "plus" | "copy" | "theme" | "chevron" | "bell" | "heart";
export interface IconMorphIconProps extends Omit<SVGProps<SVGSVGElement>, "ref" | "children"> {
  /** `false` é o primeiro desenho; `true`, o segundo. */
  state?: boolean;
  size?: number;
  strokeWidth?: number;
}
export interface IconMorphProps extends IconMorphIconProps {
  name: IconMorphName;
}

function Quadro({ state = false, size = 24, strokeWidth = 1.75, className, children, ...props }: IconMorphIconProps & { children: ReactNode }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth * 24 / size} strokeLinecap="round" strokeLinejoin="round" aria-hidden={props["aria-label"] ? undefined : true} {...props} className={juntar(styles.icone, className)} data-on={state || undefined}>
      {children}
    </svg>
  );
}
/** Dois desenhos no mesmo lugar: um gira e encolhe enquanto o outro chega. */
const Troca = ({ de, para, ...props }: IconMorphIconProps & { de: ReactNode; para: ReactNode }) => <Quadro {...props}><g className={styles.de}>{de}</g><g className={styles.para}>{para}</g></Quadro>;

/** Três linhas que viram um X. */
export function MenuIcon({ state, ...props }: IconMorphIconProps) {
  return <Quadro {...props} state={state}><path d="M4 6h16" className={styles.alto} /><path d="M4 12h16" className={styles.meio} /><path d="M4 18h16" className={styles.baixo} /></Quadro>;
}
/** Tocar vira pausar. */
export function PlayPauseIcon({ state, ...props }: IconMorphIconProps) {
  return <Troca {...props} state={state} fill="currentColor" de={<path d="M7 4.5v15l12-7.5z" />} para={<><rect x="6" y="5" width="3.5" height="14" rx="0.6" /><rect x="14.5" y="5" width="3.5" height="14" rx="0.6" /></>} />;
}
/** Adicionar vira feito. */
export function PlusCheckIcon({ state, ...props }: IconMorphIconProps) {
  return <Troca {...props} state={state} de={<path d="M12 5v14M5 12h14" />} para={<path d="m5 12.5 4.5 4.5L19 7.5" />} />;
}
/** Copiar vira copiado. */
export function CopyCheckIcon({ state, ...props }: IconMorphIconProps) {
  return <Troca {...props} state={state} de={<><rect x="9" y="9" width="11" height="11" rx="2.5" /><path d="M5.5 15A1.5 1.5 0 0 1 4 13.5v-7A2.5 2.5 0 0 1 6.5 4h7A1.5 1.5 0 0 1 15 5.5" /></>} para={<path d="m5 12.5 4.5 4.5L19 7.5" />} />;
}
/** Sol vira lua. */
export function SunMoonIcon({ state, ...props }: IconMorphIconProps) {
  return <Troca {...props} state={state} de={<><circle cx="12" cy="12" r="4" /><path d="M12 3v1.5M12 19.5V21M3 12h1.5M19.5 12H21M5.6 5.6l1.1 1.1M17.3 17.3l1.1 1.1M5.6 18.4l1.1-1.1M17.3 6.7l1.1-1.1" /></>} para={<path d="M20 14.2A8.2 8.2 0 0 1 9.8 4a8.2 8.2 0 1 0 10.2 10.2z" />} />;
}
export interface ChevronIconProps extends IconMorphIconProps {
  /** Quantos graus a seta gira. */
  turn?: number;
  pointing?: "down" | "right";
}
export function ChevronIcon({ state, turn = 180, pointing = "down", ...props }: ChevronIconProps) {
  return <Quadro {...props} state={state}><g className={styles.gira} style={{ rotate: `${(pointing === "right" ? -90 : 0) + (state ? turn : 0)}deg` }}><path d="m6 9.5 6 6 6-6" /></g></Quadro>;
}
/** O sino balança e ganha um ponto. */
export function BellIcon({ state, ...props }: IconMorphIconProps) {
  return <Quadro {...props} state={state}><g className={styles.sino}><path d="M6 9.5a6 6 0 0 1 12 0c0 4.5 1.2 5.8 2 6.8.4.5 0 1.2-.6 1.2H4.6c-.6 0-1-.7-.6-1.2.8-1 2-2.3 2-6.8" /><path d="M10 20.5a2.2 2.2 0 0 0 4 0" /></g><circle cx="18" cy="6" r="3" className={styles.ponto} /></Quadro>;
}
/** O coração se enche. */
export function HeartIcon({ state, className, ...props }: IconMorphIconProps) {
  return <Quadro {...props} state={state} className={juntar(styles.coracao, className)}><path d="M12 20.3C5.6 16 3 12.8 3 9.3A4.8 4.8 0 0 1 7.8 4.5c1.8 0 3.3.9 4.2 2.4.9-1.5 2.4-2.4 4.2-2.4A4.8 4.8 0 0 1 21 9.3c0 3.5-2.6 6.7-9 11z" /></Quadro>;
}

const icones = { menu: MenuIcon, play: PlayPauseIcon, plus: PlusCheckIcon, copy: CopyCheckIcon, theme: SunMoonIcon, chevron: ChevronIcon, bell: BellIcon, heart: HeartIcon };

export function IconMorph({ name, ...props }: IconMorphProps) {
  const Icone = icones[name];
  return <Icone {...props} />;
}

export default IconMorph;
