"use client";

import * as Radix from "@radix-ui/react-popover";
import { useEffect, useRef, useState, type PointerEvent, type ReactElement, type ReactNode } from "react";
import { juntar } from "../../pecas/aparencia";
import { nasce } from "../../pecas/menu";
import { DentroDoVidro, useVidro } from "../../pecas/vidro";
import { useCamada } from "../../tema/PingaTheme";
import { Avatar } from "../avatar/avatar";
import styles from "./hover-card.module.css";

export interface HoverCardProps {
  /** Um elemento só, que aceite foco: a prévia também abre pelo teclado. */
  children: ReactElement;
  content: ReactNode;
  side?: "top" | "bottom" | "left" | "right";
  align?: "start" | "center" | "end";
  /** Em ms, com o ponteiro parado. */
  openDelay?: number;
  closeDelay?: number;
  className?: string;
}

/** Uma prévia, e nada que só exista nela: no toque ela não abre. */
export function HoverCard({ children, content, side = "bottom", align = "start", openDelay = 350, closeDelay = 180, className }: HoverCardProps) {
  const [aberto, setAberto] = useState(false), espera = useRef<ReturnType<typeof setTimeout>>(undefined);
  const vidro = useVidro(), camada = useCamada();
  const ir = (abre: boolean, ms: number) => { clearTimeout(espera.current); espera.current = setTimeout(() => setAberto(abre), ms); };
  useEffect(() => () => clearTimeout(espera.current), []);
  const mouse = (abre: boolean) => (event: PointerEvent) => { if (event.pointerType !== "touch") ir(abre, abre ? openDelay : closeDelay); };
  return (
    <Radix.Root open={aberto} onOpenChange={abre => { clearTimeout(espera.current); setAberto(abre); }}>
      <Radix.Anchor asChild onPointerEnter={mouse(true)} onPointerLeave={mouse(false)} onFocus={event => { if (event.target.matches(":focus-visible")) ir(true, openDelay); }} onBlur={() => ir(false, 0)}>{children}</Radix.Anchor>
      <DentroDoVidro>
        <Radix.Portal container={camada}>
          <Radix.Content
            role="group" side={side} align={align} sideOffset={6} collisionPadding={10} {...vidro.atributos} className={juntar(vidro.classe, nasce, styles.cartao, className)}
            onOpenAutoFocus={event => event.preventDefault()} onCloseAutoFocus={event => event.preventDefault()}
            onPointerEnter={mouse(true)} onPointerLeave={mouse(false)}
          >{content}</Radix.Content>
        </Radix.Portal>
      </DentroDoVidro>
    </Radix.Root>
  );
}

export interface HoverCardStat {
  label: string;
  value: string | number;
}
export interface HoverCardProfileProps {
  name: string;
  role?: string;
  /** O endereço da foto, ou outra peça no lugar dela. */
  avatar?: string | ReactNode;
  bio?: string;
  stats?: HoverCardStat[];
  meta?: ReactNode;
}

export function HoverCardProfile({ name, role, avatar, bio, stats = [], meta }: HoverCardProfileProps) {
  return (
    <div className={styles.perfil}>
      <div className={styles.topo}>
        {avatar === undefined || avatar === null || typeof avatar === "string" ? <Avatar name={name} src={avatar} size="lg" aria-hidden="true" /> : avatar}
        <div className={styles.nomes}><strong>{name}</strong>{role ? <span>{role}</span> : null}</div>
      </div>
      {bio ? <p>{bio}</p> : null}
      {stats.length ? <dl className={styles.numeros}>{stats.map(s => <div key={s.label}><dt>{s.label}</dt><dd>{typeof s.value === "number" ? s.value.toLocaleString("pt-BR") : s.value}</dd></div>)}</dl> : null}
      {meta ? <div className={styles.meta}>{meta}</div> : null}
    </div>
  );
}

export default HoverCard;
