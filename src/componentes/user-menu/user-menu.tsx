"use client";

import * as Radix from "@radix-ui/react-dropdown-menu";
import { ChevronDown, LogOut, Monitor, Moon, Sun, SunMoon } from "lucide-react";
import { forwardRef, useState, type ReactNode, type Ref } from "react";
import { juntar } from "../../pecas/aparencia";
import gatilho from "../../pecas/gatilho.module.css";
import { traco } from "../../pecas/icone";
import { Linha } from "../../pecas/menu";
import menu from "../../pecas/menu.module.css";
import { CaixaDeMenu, Itens } from "../../pecas/MenuDeAcoes";
import sinal from "../../pecas/sinal.module.css";
import { Avatar } from "../avatar/avatar";
import { Badge } from "../badge/badge";
import styles from "./user-menu.module.css";

export type UserStatus = "available" | "busy" | "away";
export type ThemePreference = "light" | "dark" | "system";
export const userStatuses: { value: UserStatus; label: string }[] = [{ value: "available", label: "Disponível" }, { value: "busy", label: "Ocupado" }, { value: "away", label: "Ausente" }];

export interface UserMenuUser {
  name: string;
  email: string;
  plan?: string;
  avatarSrc?: string;
  avatarSrcSet?: string;
}
export interface UserMenuItem {
  label: string;
  icon?: ReactNode;
  /** O atalho, tecla por tecla. Só aparece: quem o ouve é o sistema. */
  keys?: string[];
  onSelect?: () => void;
}
export interface UserMenuProps {
  user: UserMenuUser;
  status?: UserStatus;
  defaultStatus?: UserStatus;
  /** Com ela, ou com `status`, o menu mostra as situações. */
  onStatusChange?: (status: UserStatus) => void;
  theme?: ThemePreference;
  defaultTheme?: ThemePreference;
  onThemeChange?: (theme: ThemePreference) => void;
  showTheme?: boolean;
  items?: UserMenuItem[];
  /** Se devolve uma promessa, o menu espera por ela. */
  onSignOut?: () => void | Promise<unknown>;
  signOutKeys?: string[];
  align?: "start" | "center" | "end";
  showName?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  portal?: boolean;
  ref?: Ref<HTMLButtonElement>;
  className?: string;
}

const formas = { available: "cheia", busy: "barra", away: "lua", offline: "vazada" };
const temas = [["light", "Claro", Sun], ["dark", "Escuro", Moon], ["system", "Do sistema", Monitor]] as const;

/** A presença pela forma e pela cor. O nome dela fica por conta do texto ao lado. */
export function PresenceDot({ status, className }: { status: UserStatus | "offline"; className?: string }) {
  return <i className={juntar(sinal.sinal, styles.presenca, className)} data-forma={formas[status]} data-status={status} aria-hidden="true" />;
}

const Teclas = ({ keys }: { keys: string[] }) => <span className={styles.teclas}>{keys.join(" ")}</span>;

export const UserMenu = forwardRef<HTMLButtonElement, Omit<UserMenuProps, "ref">>(function UserMenu({
  user, status, defaultStatus = "available", onStatusChange, theme, defaultTheme = "system", onThemeChange, showTheme = true, items = [], onSignOut, signOutKeys, align = "end", showName = false, open, defaultOpen = false, onOpenChange, portal = true, className,
}, ref) {
  const [situacaoPropria, setSituacao] = useState(defaultStatus), [temaProprio, setTema] = useState(defaultTheme), [abertoProprio, setAberto] = useState(defaultOpen);
  const [saindo, setSaindo] = useState<"" | "espera" | "falhou">("");
  const situacao = status ?? situacaoPropria, tema = theme ?? temaProprio, temSituacao = status !== undefined || !!onStatusChange;
  const abrir = (abre: boolean) => { if (abre) setSaindo(""); setAberto(abre); onOpenChange?.(abre); };
  const sair = (event: Event) => {
    const resposta = onSignOut!();
    if (!(resposta instanceof Promise)) return;
    event.preventDefault();
    setSaindo("espera");
    resposta.then(() => abrir(false), () => setSaindo("falhou"));
  };
  const foto = (
    <span className={styles.foto}>
      <Avatar name={user.name} src={user.avatarSrc} srcSet={user.avatarSrcSet} className={styles.avatar} aria-hidden="true" />
      {temSituacao ? <PresenceDot status={situacao} className={styles.noCanto} /> : null}
    </span>
  );
  return (
    <Radix.Root open={open ?? abertoProprio} onOpenChange={abrir}>
      <Radix.Trigger ref={ref} className={juntar(styles.conta, className)} aria-label={`Conta de ${user.name}${temSituacao ? `, ${userStatuses.find(s => s.value === situacao)!.label.toLowerCase()}` : ""}`}>
        {foto}{showName ? <span className={styles.nome}>{user.name}</span> : null}<ChevronDown size={16} {...traco} className={gatilho.seta} />
      </Radix.Trigger>
      <CaixaDeMenu align={align} solto={!portal} className={styles.menu}>
        <div className={styles.quem}>
          {foto}
          <div className={styles.dados}>
            <span className={styles.linha}><strong>{user.name}</strong>{user.plan ? <Badge pill className={styles.plano}>{user.plan}</Badge> : null}</span>
            <span className={styles.email}>{user.email}</span>
          </div>
        </div>
        {temSituacao ? <>
          <Radix.Separator className={menu.separator} />
          <Radix.RadioGroup value={situacao} aria-label="Situação" onValueChange={v => { setSituacao(v as UserStatus); onStatusChange?.(v as UserStatus); }}>
            {userStatuses.map(s => <Radix.RadioItem key={s.value} value={s.value} className={menu.item} onSelect={event => event.preventDefault()}><Linha icon={<PresenceDot status={s.value} />}>{s.label}</Linha><Radix.ItemIndicator className={styles.escolhida} /></Radix.RadioItem>)}
          </Radix.RadioGroup>
        </> : null}
        {items.length ? <><Radix.Separator className={menu.separator} /><Itens reserva itens={items.map(({ keys, ...item }) => ({ ...item, fim: keys ? <Teclas keys={keys} /> : null }))} /></> : null}
        {showTheme ? <>
          <Radix.Separator className={menu.separator} />
          <div className={styles.tema}>
            <Linha icon={<SunMoon {...traco} />}>Tema</Linha>
            <Radix.RadioGroup value={tema} aria-label="Tema" className={styles.temas} onValueChange={v => { setTema(v as ThemePreference); onThemeChange?.(v as ThemePreference); }}>
              {temas.map(([valor, nome, Icone]) => <Radix.RadioItem key={valor} value={valor} aria-label={nome} title={nome} className={styles.opcao} onSelect={event => event.preventDefault()}><Icone size={14} {...traco} /></Radix.RadioItem>)}
            </Radix.RadioGroup>
          </div>
        </> : null}
        {onSignOut ? <>
          <Radix.Separator className={menu.separator} />
          <Radix.Item className={menu.item} disabled={saindo === "espera"} onSelect={sair}><Linha icon={<LogOut {...traco} />}>{saindo === "espera" ? "Saindo…" : "Sair"}</Linha>{signOutKeys ? <Teclas keys={signOutKeys} /> : null}</Radix.Item>
          <div role="alert" className={styles.falha}>{saindo === "falhou" ? "Não foi possível sair. Tente de novo." : ""}</div>
        </> : null}
      </CaixaDeMenu>
    </Radix.Root>
  );
});
