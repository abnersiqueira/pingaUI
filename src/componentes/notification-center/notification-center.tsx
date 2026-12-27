"use client";

import { Bell, Check, CheckCheck, Mail, MessageCircle, TriangleAlert, X } from "lucide-react";
import { useId, useRef, useState } from "react";
import { useGuardarFoco } from "../../ganchos/useGuardarFoco";
import { traco } from "../../pecas/icone";
import leitor from "../../pecas/so-leitor.module.css";
import { Vao } from "../../pecas/Vao";
import { Avatar } from "../avatar/avatar";
import { Button } from "../button/Button";
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from "../popover/popover";
import styles from "./notification-center.module.css";

export interface NotificationItem {
  id: string;
  title: string;
  description?: string;
  /** Texto pronto, como "5 min". */
  time: string;
  read?: boolean;
  tone?: "info" | "success" | "warning";
  /** Quem fez: a foto fica no lugar do ícone. */
  actor?: { name: string; photo?: string };
}
export interface NotificationCenterProps {
  /** A lista do seu sistema. Um aviso novo nela aparece na hora. */
  notifications: NotificationItem[];
  label?: string;
  onReadChange?: (notification: NotificationItem, read: boolean) => void;
  onDismiss?: (notification: NotificationItem) => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  avoidCollisions?: boolean;
}

const icones = { info: MessageCircle, success: Check, warning: TriangleAlert };
/** O que a pessoa fez aqui, e o que o sistema dizia naquela hora. */
interface Mudanca { base: boolean; lida: boolean; fora: boolean }

export function NotificationCenter({ notifications, label = "Notificações", onReadChange, onDismiss, open, onOpenChange, avoidCollisions = true }: NotificationCenterProps) {
  const lista = useRef<HTMLDivElement>(null), base = useId();
  const [mudancas, setMudancas] = useState<Record<string, Mudanca>>({}), [filtro, setFiltro] = useState<"todas" | "novas">("todas"), [aberta, setAberta] = useState("");
  useGuardarFoco(lista);
  // O sistema mandou outro valor, ou tirou o aviso: vale o dele daqui em diante.
  const vencidas = Object.keys(mudancas).filter(id => { const n = notifications.find(x => x.id === id); return !n || !!n.read !== mudancas[id]!.base; });
  if (vencidas.length) setMudancas(m => Object.fromEntries(Object.entries(m).filter(([id]) => !vencidas.includes(id))));

  const lida = (n: NotificationItem) => mudancas[n.id]?.lida ?? !!n.read;
  const presentes = notifications.filter(n => !mudancas[n.id]?.fora), lidas = presentes.filter(lida), novas = presentes.filter(n => !lida(n));
  const mudar = (itens: NotificationItem[], parte: Partial<Mudanca>) => setMudancas(m => ({ ...m, ...Object.fromEntries(itens.map(n => [n.id, { base: !!n.read, lida: lida(n), fora: false, ...parte }])) }));
  const marcar = (itens: NotificationItem[], valor: boolean) => { mudar(itens, { lida: valor }); itens.forEach(n => onReadChange?.(n, valor)); };
  const dispensar = (itens: NotificationItem[]) => { mudar(itens, { fora: true }); itens.forEach(n => onDismiss?.(n)); };
  const visiveis = filtro === "novas" ? novas : presentes, quantas = novas.length;

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="sm" iconOnly className={styles.sino} aria-label={quantas ? `${label}, ${quantas} ${quantas === 1 ? "não lida" : "não lidas"}` : label}>
          <Bell size={20} {...traco} />
          {quantas ? <span className={styles.conta} aria-hidden="true">{quantas > 99 ? "99+" : quantas}</span> : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="center" aria-label={label} avoidCollisions={avoidCollisions} className={styles.painel}>
        <span aria-live="polite" className={leitor.srOnly}>{quantas === 0 ? "Nenhuma novidade" : quantas === 1 ? "1 novidade espera por você" : `${quantas} novidades esperam por você`}</span>
        <div className={styles.topo}>
          <strong>{label}</strong>
          <PopoverClose asChild><Button variant="ghost" size="sm" iconOnly aria-label="Fechar"><X size={18} {...traco} /></Button></PopoverClose>
          <div role="group" aria-label="Mostrar" className={styles.filtros}>
            {([["todas", "Todas"], ["novas", "Não lidas"]] as const).map(([valor, nome]) => <button key={valor} type="button" aria-pressed={filtro === valor} onClick={() => setFiltro(valor)}>{nome}</button>)}
          </div>
          {quantas ? <Button variant="ghost" size="sm" className={styles.acao} onClick={() => marcar(novas, true)}><CheckCheck size={14} {...traco} />Marcar todas como lidas</Button> : null}
        </div>
        <div ref={lista} tabIndex={-1} className={styles.lista}>
          {visiveis.length ? <ul>{visiveis.map(n => {
            const Icone = icones[n.tone ?? "info"], ja = lida(n), mostra = aberta === n.id, detalhe = `${base}-${n.id}`;
            return (
              <li key={n.id} className={styles.item} data-aberta={mostra || undefined} data-lida={ja || undefined}>
                <button type="button" className={styles.linha} aria-expanded={mostra} aria-controls={mostra ? detalhe : undefined} onClick={() => setAberta(mostra ? "" : n.id)}>
                  {n.actor ? <Avatar name={n.actor.name} src={n.actor.photo} size="sm" aria-hidden="true" /> : <span className={styles.icone}><Icone size={16} {...traco} /></span>}
                  <span className={styles.titulo}>{n.title}{ja ? null : <i aria-hidden="true" />}<span className={leitor.srOnly}>{ja ? "lida" : "não lida"}</span></span>
                  <span className={styles.hora}>{n.time}</span>
                  <span className={styles.texto}>{n.description ?? "Ver ações"}</span>
                </button>
                <Vao open={mostra}>
                  <div id={detalhe} className={styles.acoes}>
                    <Button variant="secondary" size="sm" className={styles.acao} onClick={() => marcar([n], !ja)}>{ja ? <Mail size={14} {...traco} /> : <Check size={14} {...traco} />}{ja ? "Marcar como não lida" : "Marcar como lida"}</Button>
                    <Button variant="ghost" size="sm" className={styles.acao} onClick={() => dispensar([n])}><X size={14} {...traco} />Dispensar</Button>
                  </div>
                </Vao>
              </li>
            );
          })}</ul> : (
            <div className={styles.vazio}>
              <Check size={18} {...traco} />
              <strong>{presentes.length ? "Nada por ler" : "Tudo limpo"}</strong>
              <span>{presentes.length ? "Você já viu todas as novidades." : "As novidades aparecem aqui."}</span>
              {presentes.length ? <Button variant="ghost" size="sm" className={styles.acao} onClick={() => setFiltro("todas")}>Ver todas</Button> : null}
            </div>
          )}
        </div>
        {lidas.length ? <div className={styles.pe}><span>{lidas.length === 1 ? "1 lida" : `${lidas.length} lidas`}</span><Button variant="ghost" size="sm" className={styles.acao} onClick={() => dispensar(lidas)}>Limpar lidas</Button></div> : null}
      </PopoverContent>
    </Popover>
  );
}
