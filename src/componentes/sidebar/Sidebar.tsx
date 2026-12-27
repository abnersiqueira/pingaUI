"use client";

import { ChevronDown, PanelLeft } from "lucide-react";
import { Children, createContext, forwardRef, isValidElement, useCallback, useContext, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type ElementType, type HTMLAttributes, type ReactNode } from "react";
import { traco } from "../../pecas/icone";
import { Vao } from "../../pecas/Vao";
import { Button, type ButtonProps } from "../button/Button";
import { Drawer, DrawerContent } from "../drawer/drawer";
import { Tooltip } from "../tooltip/tooltip";
import styles from "./sidebar.module.css";

interface SidebarState {
  /** Aberta ou recolhida, em tela larga. */
  open: boolean;
  setOpen: (open: boolean) => void;
  /** Em tela estreita, a barra é uma gaveta. */
  mobile: boolean;
  /** Recolhe ou expande; em tela estreita, abre ou fecha a gaveta. */
  toggle: () => void;
}
const Estado = createContext<(SidebarState & { gaveta: boolean; setGaveta: (aberta: boolean) => void; quemAbriu: { current: Element | null } }) | null>(null);
const useEstado = () => {
  const estado = useContext(Estado);
  if (!estado) throw new Error("As peças da Sidebar precisam estar dentro de <SidebarProvider>.");
  return estado;
};
export function useSidebar(): SidebarState {
  const { open, setOpen, mobile, toggle } = useEstado();
  return { open, setOpen, mobile, toggle };
}

const estreita = "(max-width: 860px)";
const ouvirLargura = (avisar: () => void) => {
  const busca = window.matchMedia?.(estreita);
  busca?.addEventListener("change", avisar);
  return () => busca?.removeEventListener("change", avisar);
};

export interface SidebarProviderProps {
  open?: boolean;
  defaultOpen?: boolean;
  /** Guarde a escolha da pessoa aqui. */
  onOpenChange?: (open: boolean) => void;
  /** ⌘B ou Ctrl+B recolhe e expande. */
  shortcut?: boolean;
  children: ReactNode;
}

export function SidebarProvider({ open: controlada, defaultOpen = true, onOpenChange, shortcut = true, children }: SidebarProviderProps) {
  const [interna, setInterna] = useState(defaultOpen);
  const [gaveta, setGaveta] = useState(false);
  const mobile = useSyncExternalStore(ouvirLargura, () => window.matchMedia?.(estreita).matches ?? false, () => false);
  const quemAbriu = useRef<Element | null>(null);
  const open = controlada ?? interna;
  const setOpen = useCallback((nova: boolean) => { setInterna(nova); onOpenChange?.(nova); }, [onOpenChange]);
  const toggle = useCallback(() => {
    if (!mobile) { setOpen(!open); return; }
    if (!gaveta) quemAbriu.current = document.activeElement;
    setGaveta(!gaveta);
  }, [mobile, open, gaveta, setOpen]);

  useEffect(() => {
    if (!shortcut) return;
    const teclar = (e: KeyboardEvent) => {
      if (e.defaultPrevented || !(e.metaKey || e.ctrlKey) || e.shiftKey || e.altKey || e.key.toLowerCase() !== "b") return;
      // Ali, ⌘B é negrito.
      if (e.target instanceof Element && e.target.closest("input, textarea, select, [contenteditable]:not([contenteditable='false'])")) return;
      e.preventDefault();
      toggle();
    };
    addEventListener("keydown", teclar);
    return () => removeEventListener("keydown", teclar);
  }, [toggle, shortcut]);

  const estado = useMemo(() => ({ open, setOpen, mobile, toggle, gaveta: gaveta && mobile, setGaveta, quemAbriu }), [open, setOpen, mobile, toggle, gaveta]);
  return <Estado.Provider value={estado}>{children}</Estado.Provider>;
}

const Nome = createContext("");
/** Recolhida: só os ícones aparecem. Na gaveta, nunca. */
const useRecolhida = () => { const { open, mobile } = useEstado(); return !open && !mobile; };

export interface SidebarProps extends HTMLAttributes<HTMLDivElement> {
  /** Nome da navegação, e título da gaveta em tela estreita. */
  label?: string;
}

export const Sidebar = forwardRef<HTMLDivElement, SidebarProps>(function Sidebar({ label = "Principal", className, children, ...props }, ref) {
  const { mobile, gaveta, setGaveta, quemAbriu } = useEstado(), recolhida = useRecolhida();
  const conteudo = <Nome.Provider value={label}>{children}</Nome.Provider>;
  if (mobile) return (
    <Drawer open={gaveta} onOpenChange={setGaveta}>
      <DrawerContent title={label} side="left" className={styles.gaveta} aria-describedby={undefined}
        // A gaveta não tem um gatilho do Radix para onde voltar. Se a página nova já levou o foco, ele fica lá.
        onCloseAutoFocus={e => { e.preventDefault(); if (document.activeElement === document.body && quemAbriu.current instanceof HTMLElement) quemAbriu.current.focus(); }}
      >
        <div className={styles.dentro}>{conteudo}</div>
      </DrawerContent>
    </Drawer>
  );
  return <div ref={ref} className={[styles.sidebar, className].filter(Boolean).join(" ")} data-collapsed={recolhida || undefined} {...props}><div className={styles.dentro}>{conteudo}</div></div>;
});

const parte = (nome: "cabecalho" | "rodape") => forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(function ParteDaSidebar({ className, ...props }, ref) {
  return <div ref={ref} className={[styles[nome], className].filter(Boolean).join(" ")} {...props} />;
});
export const SidebarHeader = parte("cabecalho");
export const SidebarFooter = parte("rodape");

export const SidebarContent = forwardRef<HTMLElement, HTMLAttributes<HTMLElement>>(function SidebarContent({ className, ...props }, ref) {
  return <nav ref={ref} aria-label={useContext(Nome)} className={[styles.conteudo, className].filter(Boolean).join(" ")} {...props} />;
});

export interface SidebarGroupProps extends HTMLAttributes<HTMLDivElement> { label?: string }

export const SidebarGroup = forwardRef<HTMLDivElement, SidebarGroupProps>(function SidebarGroup({ label, className, children, ...props }, ref) {
  const id = useId();
  return (
    <div ref={ref} className={[styles.grupo, className].filter(Boolean).join(" ")} {...props}>
      {label ? <div id={id} className={styles.titulo}>{label}</div> : null}
      <ul role="list" aria-labelledby={label ? id : undefined}>{children}</ul>
    </div>
  );
});

export interface SidebarItemProps {
  icon?: ReactNode;
  href?: string;
  /** O link do roteador do sistema, como o do Next. */
  linkAs?: ElementType;
  /** Sem `href`, o item é um botão. */
  onSelect?: () => void;
  /** Página atual. */
  active?: boolean;
  /** Contagem ou aviso curto, à direita. Recolhida, vira um ponto no ícone. */
  badge?: string | number;
  children: string;
  className?: string;
}

export function SidebarItem({ icon, href, linkAs: Link = "a", onSelect, active = false, badge, children, className }: SidebarItemProps) {
  const { setGaveta } = useEstado(), recolhida = useRecolhida();
  const aviso = badge !== undefined && badge !== 0 && badge !== "";
  const comum = {
    className: [styles.item, className].filter(Boolean).join(" "),
    "aria-label": aviso ? `${children}, ${badge}` : undefined,
    onClick: () => { onSelect?.(); setGaveta(false); },
  };
  const dentro = (
    <>
      {icon ? <span className={styles.icone} data-aviso={aviso || undefined} aria-hidden="true">{icon}</span> : null}
      <span className={styles.texto}><span>{children}</span>{aviso ? <span className={styles.contagem}>{badge}</span> : null}</span>
    </>
  );
  return (
    <li>
      <Tooltip content={children} side="right" disabled={!recolhida}>
        {href !== undefined ? <Link {...comum} href={href} aria-current={active ? "page" : undefined}>{dentro}</Link>
          : <button {...comum} type="button" aria-current={active ? "page" : undefined}>{dentro}</button>}
      </Tooltip>
    </li>
  );
}

export interface SidebarSubmenuProps { icon?: ReactNode; label: string; defaultOpen?: boolean; children: ReactNode }

export function SidebarSubmenu({ icon, label, defaultOpen, children }: SidebarSubmenuProps) {
  const { setOpen } = useEstado(), recolhida = useRecolhida(), id = useId();
  // Fechado, os itens não existem na página: o atual é achado entre os filhos diretos.
  const temAtual = Children.toArray(children).some(f => isValidElement<{ active?: boolean }>(f) && f.props.active);
  const [aberto, setAberto] = useState(defaultOpen ?? temAtual);
  const visivel = aberto && !recolhida;
  useEffect(() => { if (temAtual) setAberto(true); }, [temAtual]);
  return (
    <li>
      <Tooltip content={label} side="right" disabled={!recolhida}>
        <button type="button" className={styles.item} aria-expanded={visivel} aria-controls={visivel ? id : undefined} data-current={temAtual || undefined}
          onClick={() => { if (recolhida) { setOpen(true); setAberto(true); } else setAberto(!aberto); }}>
          {icon ? <span className={styles.icone} aria-hidden="true">{icon}</span> : null}
          <span className={styles.texto}><span>{label}</span><ChevronDown {...traco} className={styles.seta} size={16} /></span>
        </button>
      </Tooltip>
      <Vao open={visivel}><ul id={id} role="list" aria-label={label} className={styles.submenu}>{children}</ul></Vao>
    </li>
  );
}

export interface SidebarTriggerProps extends Omit<ButtonProps, "children" | "asChild" | "aria-label"> {
  labels?: { collapse?: string; expand?: string; open?: string };
}

export const SidebarTrigger = forwardRef<HTMLButtonElement, SidebarTriggerProps>(function SidebarTrigger({ labels, onClick, ...props }, ref) {
  const { open, mobile, toggle } = useEstado();
  const nome = mobile ? (labels?.open ?? "Abrir menu") : open ? (labels?.collapse ?? "Recolher menu") : (labels?.expand ?? "Expandir menu");
  return (
    <Button ref={ref} variant="ghost" size="sm" iconOnly aria-label={nome} title={nome} {...props} onClick={e => { onClick?.(e); if (!e.defaultPrevented) toggle(); }}>
      <PanelLeft {...traco} size={18} />
    </Button>
  );
});
