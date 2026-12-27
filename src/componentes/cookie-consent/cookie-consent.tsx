"use client";

import { ChartColumn, Cookie, LockKeyhole, Megaphone, Settings2, X } from "lucide-react";
import { forwardRef, useEffect, useId, useImperativeHandle, useRef, useState, type ReactNode } from "react";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";
import { useValor } from "../../ganchos/useValor";
import { PingaLink } from "../../lib/pinga-provider";
import { juntar } from "../../pecas/aparencia";
import fechar from "../../pecas/fechar.module.css";
import { traco } from "../../pecas/icone";
import leitor from "../../pecas/so-leitor.module.css";
import toque from "../../pecas/toque.module.css";
import { DentroDoVidro, useVidro } from "../../pecas/vidro";
import { Badge } from "../badge/badge";
import { Button } from "../button/Button";
import { Switch } from "../switch/switch";
import styles from "./cookie-consent.module.css";

export interface CookieCategory {
  id: string;
  label: string;
  description?: string;
  /** Sempre ligada: a pessoa não pode recusar. */
  required?: boolean;
  /** Já vem ligada na primeira vez que as preferências abrem. */
  defaultEnabled?: boolean;
}
export type CookieConsentValue = Record<string, boolean>;
export type CookieConsentAction = "accept-all" | "reject-all" | "save" | "reset";
export interface StoredCookieConsent { value: CookieConsentValue; version: string; updatedAt: string }
export interface CookieConsentHandle {
  openPreferences: () => void;
  closePreferences: () => void;
  /** Esquece a escolha e volta a perguntar. */
  reset: () => void;
}
export interface CookieConsentLabels {
  message: ReactNode;
  customize: string;
  acceptAll: string;
  rejectAll: string;
  save: string;
  preferencesTitle: string;
  preferencesDescription: ReactNode;
  reopen: string;
  alwaysOn: string;
  close: string;
}
export interface CookieConsentProps {
  categories?: CookieCategory[];
  /** `null` enquanto a pessoa não escolheu. */
  value?: CookieConsentValue | null;
  defaultValue?: CookieConsentValue | null;
  onChange?: (value: CookieConsentValue | null, detail: { action: CookieConsentAction; updatedAt: Date }) => void;
  /** Guarda a escolha no `localStorage`, com este nome. */
  storageKey?: string;
  /** Mude quando os cookies mudarem: a escolha antiga deixa de valer. */
  version?: string;
  preferencesOpen?: boolean;
  defaultPreferencesOpen?: boolean;
  onPreferencesOpenChange?: (open: boolean) => void;
  policy?: { label: string; href?: string; onClick?: () => void };
  position?: "bottom" | "bottom-left" | "bottom-right";
  /** `absolute` prende a peça à caixa em volta. */
  strategy?: "fixed" | "absolute";
  /** O botão redondo que reabre as preferências depois da escolha. */
  showReopenButton?: boolean;
  reopenSide?: "left" | "right";
  labels?: Partial<CookieConsentLabels>;
  className?: string;
}

export const defaultCookieCategories: CookieCategory[] = [
  { id: "necessary", label: "Estritamente necessários", description: "Login, segurança e carrinho.", required: true },
  { id: "preferences", label: "Preferências", description: "Lembram idioma e ajustes de exibição." },
  { id: "analytics", label: "Análise", description: "Contam visitas de forma agregada." },
  { id: "marketing", label: "Marketing", description: "Medem campanhas e personalizam anúncios." },
];
const textos: CookieConsentLabels = {
  message: "Cookies opcionais lembram ajustes, medem visitas e personalizam anúncios.", customize: "Personalizar", acceptAll: "Aceitar todos", rejectAll: "Rejeitar todos", save: "Salvar escolhas",
  preferencesTitle: "Preferências de cookies", preferencesDescription: "Mude suas escolhas quando quiser.", reopen: "Preferências de cookies", alwaysOn: "Sempre ativos", close: "Fechar preferências",
};
const icones: Record<string, typeof Cookie> = { necessary: LockKeyhole, preferences: Settings2, analytics: ChartColumn, marketing: Megaphone };

/** A escolha guardada, ou `null` se não há, se é de outra versão ou se está corrompida. */
export function readCookieConsent(storageKey: string, version?: string): StoredCookieConsent | null {
  try {
    const lido = JSON.parse(localStorage.getItem(storageKey) ?? "null") as StoredCookieConsent | null;
    if (!lido || typeof lido.value !== "object" || !lido.value || typeof lido.version !== "string" || (version !== undefined && lido.version !== version)) return null;
    return { value: lido.value, version: lido.version, updatedAt: lido.updatedAt };
  } catch { return null; }
}

export const CookieConsent = forwardRef<CookieConsentHandle, CookieConsentProps>(function CookieConsent({ categories = defaultCookieCategories, value, defaultValue = null, onChange, storageKey, version = "1", preferencesOpen, defaultPreferencesOpen = false, onPreferencesOpenChange, policy, position = "bottom", strategy = "fixed", showReopenButton = true, reopenSide = position === "bottom-right" ? "right" : "left", labels, className }, ref) {
  const id = useId(), raiz = useRef<HTMLDivElement>(null), foco = useRef(false), t = { ...textos, ...labels }, vidro = useVidro("thick");
  const [meu, setMeu] = useState(defaultValue), [aberta, setAberta] = useValor(preferencesOpen, defaultPreferencesOpen, onPreferencesOpenChange), [rascunho, setRascunho] = useState<CookieConsentValue>({});
  // No servidor ainda não se sabe se a pessoa já escolheu: nada aparece até ler o navegador.
  const [leu, setLeu] = useState(!storageKey || value !== undefined), escolha = value === undefined ? meu : value;
  useEffect(() => { if (!storageKey || value !== undefined) return; setMeu(readCookieConsent(storageKey, version)?.value ?? defaultValue); setLeu(true); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [storageKey, version]);

  const decidir = (action: CookieConsentAction, ligada: (c: CookieCategory) => boolean) => {
    const updatedAt = new Date(), novo = action === "reset" ? null : Object.fromEntries(categories.map(c => [c.id, !!c.required || ligada(c)]));
    if (storageKey) try { if (novo) localStorage.setItem(storageKey, JSON.stringify({ value: novo, version, updatedAt: updatedAt.toISOString() } satisfies StoredCookieConsent)); else localStorage.removeItem(storageKey); } catch { /* Armazenamento cheio ou bloqueado: a escolha vale até recarregar. */ }
    foco.current = true;
    setMeu(novo);
    onChange?.(novo, { action, updatedAt });
    if (aberta) setAberta(false);
  };
  const mostrar = (abrir: boolean) => { foco.current = true; if (abrir !== aberta) setAberta(abrir); };
  useImperativeHandle(ref, () => ({ openPreferences: () => mostrar(true), closePreferences: () => mostrar(false), reset: () => decidir("reset", () => false) }));
  // Cada vez que abre, parte da escolha que vale; o que não foi salvo se perde.
  const [antes, setAntes] = useState(false);
  if (antes !== aberta) { setAntes(aberta); if (aberta) setRascunho(Object.fromEntries(categories.map(c => [c.id, escolha?.[c.id] ?? !!c.defaultEnabled]))); }

  const face = aberta ? "panel" : !escolha ? "bar" : showReopenButton ? "chip" : null;
  // Quem abriu, fechou ou escolheu continua com o foco aqui; quem só chegou à página, não.
  useIsoLayoutEffect(() => { if (!foco.current) return; foco.current = false; raiz.current?.querySelector<HTMLElement>("[data-foco]")?.focus({ preventScroll: true }); }, [face]);
  if (!leu || !face) return null;

  const politica = policy ? policy.href ? <PingaLink href={policy.href} onClick={policy.onClick}>{policy.label}</PingaLink> : <button type="button" onClick={policy.onClick}>{policy.label}</button> : null;
  const todos = <><Button variant="secondary" size="sm" onClick={() => decidir("reject-all", () => false)}>{t.rejectAll}</Button><Button variant="secondary" size="sm" onClick={() => decidir("accept-all", () => true)}>{t.acceptAll}</Button></>;
  const opcionais = categories.filter(c => !c.required);
  return (
    <div ref={raiz} className={juntar(styles.raiz, className)} data-position={position} data-strategy={strategy} data-face={face} data-lado={reopenSide}>
      <div key={face} className={juntar(vidro.classe, styles.caixa)} {...vidro.atributos}>
        <DentroDoVidro>
          {face === "chip" ? <button type="button" data-foco="" className={juntar(toque.toque, styles.chip)} aria-label={t.reopen} aria-haspopup="dialog" onClick={() => mostrar(true)}><Cookie {...traco} size={20} /></button> : face === "bar" ? (
            <div role="dialog" aria-modal="false" aria-label={t.preferencesTitle} aria-describedby={`${id}-texto`} className={styles.faixa}>
              <p id={`${id}-texto`}>{t.message} {politica}</p>
              <div className={styles.botoes}><Button variant="ghost" size="sm" data-foco="" onClick={() => mostrar(true)}>{t.customize}</Button>{todos}</div>
            </div>
          ) : (
            <div role="dialog" aria-modal="false" aria-labelledby={`${id}-titulo`} aria-describedby={`${id}-texto`} className={styles.painel} onKeyDown={e => { if (e.key === "Escape" && !e.nativeEvent.isComposing) { e.stopPropagation(); mostrar(false); } }}>
              <header><h2 id={`${id}-titulo`} tabIndex={-1} data-foco="">{t.preferencesTitle}</h2><button type="button" className={juntar(toque.toque, fechar.fechar)} aria-label={t.close} onClick={() => mostrar(false)}><X {...traco} size={16} /></button></header>
              <p id={`${id}-texto`}>{t.preferencesDescription} {politica}</p>
              <ul>
                {categories.map(c => {
                  const Icone = icones[c.id] ?? Cookie, chave = `${id}-${c.id}`;
                  return (
                    <li key={c.id}>
                      <Icone {...traco} size={16} />
                      <div>{c.required ? <span>{c.label}</span> : <label htmlFor={chave}>{c.label}</label>}{c.description ? <p id={`${chave}-ajuda`}>{c.description}</p> : null}</div>
                      {c.required ? <Badge pill variant="outline">{t.alwaysOn}</Badge> : <Switch id={chave} aria-describedby={c.description ? `${chave}-ajuda` : undefined} checked={!!rascunho[c.id]} onCheckedChange={ligada => setRascunho({ ...rascunho, [c.id]: ligada })} />}
                    </li>
                  );
                })}
              </ul>
              <footer>{todos}<Button size="sm" aria-describedby={`${id}-conta`} onClick={() => decidir("save", c => !!rascunho[c.id])}>{t.save}</Button><span id={`${id}-conta`} className={leitor.srOnly}>{opcionais.filter(c => rascunho[c.id]).length} de {opcionais.length} categorias opcionais permitidas</span></footer>
            </div>
          )}
        </DentroDoVidro>
      </div>
    </div>
  );
});

export default CookieConsent;
