"use client";

import { ArrowRight, ChevronDown, ChevronUp, Pause, Play, X } from "lucide-react";
import { forwardRef, useEffect, useId, useState, type ReactNode } from "react";
import { useEvento } from "../../ganchos/useEvento";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";
import { useValor } from "../../ganchos/useValor";
import { PingaLink } from "../../lib/pinga-provider";
import { juntar } from "../../pecas/aparencia";
import { traco } from "../../pecas/icone";
import { calmo } from "../../pecas/letras";
import { Troca } from "../../pecas/Troca";
import { Vao } from "../../pecas/Vao";
import { Button } from "../button/Button";
import { Countdown, toEpoch } from "../countdown/countdown";
import styles from "./announcement-bar.module.css";

export interface AnnouncementAction {
  label: string;
  /** Com endereço é um link; sem, um botão. */
  href?: string;
  onClick?: () => void;
}
export interface Announcement {
  id: string;
  message: ReactNode;
  action?: AnnouncementAction;
  countdown?: { to: Date | string | number; label?: string };
}
export interface AnnouncementBarProps {
  messages: Announcement[];
  /** Guarda no navegador que a pessoa dispensou, e a faixa não volta. */
  id?: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  index?: number;
  defaultIndex?: number;
  onIndexChange?: (index: number) => void;
  /** Quanto tempo cada aviso fica, em ms. */
  interval?: number;
  autoPlay?: boolean;
  /** Botões de anterior, próximo e pausar. */
  controls?: boolean;
  dismissible?: boolean;
  tone?: "neutral" | "inverted";
  onAction?: (announcement: Announcement) => void;
  onCountdownEnd?: (announcement: Announcement) => void;
  label?: string;
  className?: string;
}

const chave = (id: string) => `pinga-announcement:${id}`;
/** Faz a faixa com este `id` voltar a aparecer. */
export function clearAnnouncementDismissal(id: string): void { try { localStorage.removeItem(chave(id)); } catch { /* Armazenamento bloqueado: não havia o que apagar. */ } }

function Contagem({ to, label, aoAcabar }: { to: Date | string | number; label?: string; aoAcabar: () => void }) {
  const [acabou, setAcabou] = useState(false), dias = toEpoch(to) - Date.now() >= 86_400_000;
  return <span className={styles.contagem}>{label && !acabou ? <span>{label}</span> : null}<Countdown target={to} variant="compact" label={label} units={dias ? undefined : ["hours", "minutes", "seconds"]} completeLabel="Encerrado" onComplete={() => { setAcabou(true); aoAcabar(); }} /></span>;
}

export const AnnouncementBar = forwardRef<HTMLElement, AnnouncementBarProps>(function AnnouncementBar({ messages, id, open, defaultOpen = true, onOpenChange, index, defaultIndex = 0, onIndexChange, interval = 6000, autoPlay = true, controls = false, dismissible = true, tone = "neutral", onAction, onCountdownEnd, label = "Avisos", className }, ref) {
  const [aberta, setAberta] = useValor(open, defaultOpen, onOpenChange), [onde, setOnde] = useValor(index, defaultIndex, onIndexChange), [jaVista, setJaVista] = useState(false);
  const [parada, setParada] = useState(false), [perto, setPerto] = useState(false), [foco, setFoco] = useState(false), [escondida, setEscondida] = useState(false), [gira, setGira] = useState(autoPlay), meu = `${useId()}-aviso`;
  const total = messages.length, atual = total ? ((onde % total) + total) % total : 0, aviso = messages[atual], varios = total > 1, rodando = varios && aberta && gira && !parada;
  const ir = (passo: number) => setOnde((atual + passo + total) % total);
  // Antes de pintar: quem já dispensou não vê a faixa piscar.
  useIsoLayoutEffect(() => { let vista = false; try { vista = !!id && open === undefined && localStorage.getItem(chave(id)) !== null; } catch { /* Armazenamento bloqueado: a faixa aparece. */ } setJaVista(vista); }, [id, open]);
  // Movimento reduzido vale também para texto que troca sozinho.
  useEffect(() => {
    setGira(autoPlay && !calmo());
    const ver = () => setEscondida(document.hidden);
    ver();
    document.addEventListener("visibilitychange", ver);
    return () => document.removeEventListener("visibilitychange", ver);
  }, [autoPlay]);
  const passar = useEvento(() => ir(1)), anda = rodando && !perto && !foco && !escondida;
  useEffect(() => { if (!anda) return; const espera = setTimeout(passar, interval); return () => clearTimeout(espera); }, [anda, atual, interval, passar]);
  if (jaVista || !aviso) return null;

  const dispensar = () => { if (id) try { localStorage.setItem(chave(id), "dismissed"); } catch { /* Sem onde guardar, vale até recarregar. */ } setAberta(false); };
  const { action } = aviso, agir = () => { action?.onClick?.(); onAction?.(aviso); }, seta = <ArrowRight {...traco} size={14} />;
  return (
    <Vao open={aberta}>
      <section ref={ref} aria-label={label} aria-roledescription={varios ? "carrossel" : undefined} className={juntar(styles.raiz, className)} data-tone={tone} data-controles={(varios && controls) || undefined}
        onPointerEnter={e => { if (e.pointerType === "mouse") setPerto(true); }} onPointerLeave={() => setPerto(false)} onFocus={() => setFoco(true)} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setFoco(false); }}>
        <div id={meu} className={styles.palco} aria-live={rodando ? "off" : "polite"} aria-atomic="false">
          <Troca chave={aviso.id} eixo="height">
            <div className={styles.aviso} {...(varios ? { role: "group", "aria-roledescription": "aviso", "aria-label": `${atual + 1} de ${total}` } : {})}>
              <span>{aviso.message}</span>
              {aviso.countdown ? <Contagem {...aviso.countdown} aoAcabar={() => onCountdownEnd?.(aviso)} /> : null}
              {action ? action.href ? <PingaLink href={action.href} className={styles.acao} onClick={agir}>{action.label}{seta}</PingaLink> : <button type="button" className={styles.acao} onClick={agir}>{action.label}{seta}</button> : null}
            </div>
          </Troca>
        </div>
        <div className={styles.botoes}>
          {varios && controls ? (
            <>
              <Button variant="ghost" size="sm" iconOnly aria-label="Aviso anterior" aria-controls={meu} onClick={() => ir(-1)}><ChevronUp {...traco} size={16} /></Button>
              {gira ? <Button variant="ghost" size="sm" iconOnly aria-label="Pausar avisos" aria-pressed={parada} onClick={() => setParada(!parada)}>{parada ? <Play {...traco} size={14} /> : <Pause {...traco} size={14} />}</Button> : null}
              <Button variant="ghost" size="sm" iconOnly aria-label="Próximo aviso" aria-controls={meu} onClick={() => ir(1)}><ChevronDown {...traco} size={16} /></Button>
            </>
          ) : null}
          {dismissible ? <Button variant="ghost" size="sm" iconOnly aria-label="Dispensar" onClick={dispensar}><X {...traco} size={16} /></Button> : null}
        </div>
      </section>
    </Vao>
  );
});

export default AnnouncementBar;
