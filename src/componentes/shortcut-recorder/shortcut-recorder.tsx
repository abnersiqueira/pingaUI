"use client";

import { Keyboard, RotateCcw, Search, X } from "lucide-react";
import { forwardRef, useEffect, useId, useRef, useState, type HTMLAttributes, type ReactNode } from "react";
import { useEsc } from "../../ganchos/useEsc";
import { useEvento } from "../../ganchos/useEvento";
import { useValor } from "../../ganchos/useValor";
import { juntar } from "../../pecas/aparencia";
import { combina, palavras, paraBusca } from "../../pecas/busca";
import campo from "../../pecas/campo.module.css";
import fechar from "../../pecas/fechar.module.css";
import { traco } from "../../pecas/icone";
import leitor from "../../pecas/so-leitor.module.css";
import toque from "../../pecas/toque.module.css";
import { Vao } from "../../pecas/Vao";
import { formatShortcut, keyId, normalizeShortcut, shortcutFromEvent, shortcutTokens, splitShortcut, usePlatform, type Platform } from "./modelo";
import styles from "./shortcut-recorder.module.css";

export { formatShortcut, keyId, matchesShortcut, normalizeShortcut, shortcutFromEvent, shortcutTokens, usePlatform, type Platform, type ShortcutToken } from "./modelo";

const NADA: ReadonlySet<string> = new Set();

/** As teclas apertadas agora, pelos nomes de `shortcutTokens`. */
export function usePressedKeys(enabled = true): ReadonlySet<string> {
  const [presas, setPresas] = useState(NADA);
  useEffect(() => {
    if (!enabled) { setPresas(NADA); return; }
    const descer = (e: KeyboardEvent) => { const id = keyId(e); if (id && !e.repeat) setPresas(p => new Set(p).add(id)); };
    // Com ⌘ preso, o Mac não avisa quando a outra tecla sobe: soltar o ⌘ solta todas.
    const subir = (e: KeyboardEvent) => { const id = keyId(e); setPresas(p => { if (id === "meta" || !id) return NADA; const novas = new Set(p); novas.delete(id); return novas; }); };
    const soltar = () => setPresas(NADA);
    addEventListener("keydown", descer);
    addEventListener("keyup", subir);
    addEventListener("blur", soltar);
    return () => { removeEventListener("keydown", descer); removeEventListener("keyup", subir); removeEventListener("blur", soltar); };
  }, [enabled]);
  return presas;
}

export interface ShortcutKbdProps extends HTMLAttributes<HTMLElement> {
  children: ReactNode;
  pressed?: boolean;
  size?: "sm" | "md";
}
export const ShortcutKbd = forwardRef<HTMLElement, ShortcutKbdProps>(function ShortcutKbd({ pressed = false, size = "md", className, ...props }, ref) {
  return <kbd {...props} ref={ref} className={juntar(styles.tecla, className)} data-size={size} data-pressed={pressed || undefined} />;
});

export interface ShortcutKeysProps {
  shortcut: string;
  platform?: Platform;
  /** O que `usePressedKeys` devolve: as teclas daqui que estão nele afundam. */
  pressed?: ReadonlySet<string>;
  size?: "sm" | "md";
  className?: string;
}
export function ShortcutKeys({ shortcut, platform: pedida, pressed, size = "md", className }: ShortcutKeysProps) {
  const platform = usePlatform(pedida);
  return (
    <span className={juntar(styles.teclas, className)} role="img" aria-label={formatShortcut(shortcut, platform).spoken}>
      {shortcutTokens(shortcut, platform).map(t => <ShortcutKbd key={t.id} size={size} pressed={pressed?.has(t.id)}>{t.label}</ShortcutKbd>)}
    </span>
  );
}

export interface ShortcutBinding {
  shortcut: string;
  label: string;
}
export interface ShortcutRecorderProps {
  label: string;
  hideLabel?: boolean;
  /** `"mod+k"`: `mod` é ⌘ no Mac e Ctrl nos outros. */
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null, details: { replaced?: ShortcutBinding }) => void;
  /** Para onde o botão de voltar leva. Sem isto, `defaultValue`. */
  resetValue?: string | null;
  /** Os atalhos que já têm dono, para avisar do conflito. */
  bindings?: ShortcutBinding[];
  /** Avisa dos que o navegador já usa. */
  warnReserved?: boolean;
  /** Exige ⌘, Ctrl ou Alt: uma letra sozinha dispararia ao digitar. */
  requireModifier?: boolean;
  platform?: Platform;
  placeholder?: string;
  description?: string;
  disabled?: boolean;
  id?: string;
  className?: string;
}

const reservados: Record<string, string> = {
  "mod+w": "Fechar aba", "mod+t": "Nova aba", "mod+n": "Nova janela", "mod+shift+t": "Reabrir aba", "mod+shift+n": "Janela anônima", "mod+q": "Sair", "mod+r": "Recarregar", "mod+l": "Barra de endereço",
  "mod+c": "Copiar", "mod+v": "Colar", "mod+x": "Recortar", "mod+a": "Selecionar tudo", "mod+z": "Desfazer", "mod+shift+z": "Refazer",
};

export function ShortcutRecorder({ label, hideLabel = false, value, defaultValue = null, onValueChange, resetValue = defaultValue, bindings = [], warnReserved = true, requireModifier = true, platform: pedida, placeholder = "Gravar atalho", description, disabled = false, id, className }: ShortcutRecorderProps) {
  const auto = useId(), meu = id ?? `${auto}-button`, rotulo = `${meu}-label`, recado = `${meu}-message`, platform = usePlatform(pedida);
  const [atual, mudar] = useValor<string | null, [{ replaced?: ShortcutBinding }]>(value, defaultValue, onValueChange);
  const [gravando, setGravando] = useState(false), [presas, setPresas] = useState(""), [dica, setDica] = useState(false), [aviso, setAviso] = useState("");
  const [conflito, setConflito] = useState<{ atalho: string; por: ReactNode; dono?: ShortcutBinding } | null>(null);
  const botao = useRef<HTMLButtonElement>(null), dizer = (s: string) => formatShortcut(s, platform).spoken, igual = (a: string | null, b: string | null) => (a && normalizeShortcut(a, platform)) === (b && normalizeShortcut(b, platform));
  const auxiliares = platform === "mac" ? "⌘, ⌃ ou ⌥" : "Ctrl ou Alt";

  const parar = () => { setGravando(false); setPresas(""); setDica(false); };
  const desistir = () => { parar(); setConflito(null); setAviso("Gravação cancelada"); botao.current?.focus(); };
  const guardar = (novo: string | null, dono?: ShortcutBinding) => {
    parar();
    setConflito(null);
    setAviso(novo ? `Atalho definido: ${dizer(novo)}` : "Atalho removido");
    if (!igual(novo, atual)) mudar(novo, dono ? { replaced: dono } : {});
  };
  const gravar = useEvento((event: KeyboardEvent) => {
    if (event.key === "Escape" || (event.key === "Tab" && !event.metaKey && !event.ctrlKey && !event.altKey)) return;
    event.preventDefault();
    // O atalho gravado não pode disparar o que a página já faz com ele.
    event.stopPropagation();
    if (event.repeat || event.isComposing) return;
    const novo = shortcutFromEvent(event, platform);
    if (!novo) { setPresas(vivas(event)); return; }
    const { mods, key } = splitShortcut(novo);
    if (!mods.size && (key === "backspace" || key === "delete")) { guardar(null); return; }
    if (requireModifier && !/^f\d+$/.test(key) && ![...mods].some(m => m !== "shift")) { setPresas(""); setDica(true); setAviso(`Inclua ${auxiliares}`); return; }
    const dono = igual(novo, atual) ? undefined : bindings.find(b => igual(b.shortcut, novo)), reservado = warnReserved && !igual(novo, atual) ? reservados[novo] : undefined;
    if (dono || reservado) {
      parar();
      setConflito({ atalho: novo, dono, por: dono ? <>Já usado por <strong>{dono.label}</strong></> : <>Reservado para <strong>{reservado}</strong></> });
      setAviso(`${dizer(novo)} ${dono ? `está em uso por ${dono.label}` : `está reservado para ${reservado}`}. Use assim mesmo ou grave outro.`);
    } else guardar(novo);
  });
  const vivas = (e: KeyboardEvent) => [e.metaKey && "meta", e.ctrlKey && "ctrl", e.altKey && "alt", e.shiftKey && "shift"].filter(Boolean).join("+");
  useEffect(() => {
    if (!gravando) return;
    const subir = (e: KeyboardEvent) => { e.preventDefault(); setPresas(vivas(e)); };
    addEventListener("keydown", gravar, true);
    addEventListener("keyup", subir, true);
    return () => { removeEventListener("keydown", gravar, true); removeEventListener("keyup", subir, true); };
  }, [gravando, gravar]);
  useEsc(gravando || conflito !== null, desistir);

  const mostra = conflito?.atalho ?? (gravando ? presas : atual) ?? "", estado = gravando ? "recording" : conflito ? "conflict" : "idle";
  const mensagem = conflito ? (
    <>{conflito.por}<span className={styles.saidas}><button type="button" onClick={() => { guardar(conflito.atalho, conflito.dono); botao.current?.focus(); }}>Usar assim mesmo</button><button type="button" onClick={desistir}>Cancelar</button></span></>
  ) : gravando ? dica ? `Inclua ${auxiliares}` : "Esc cancela, Backspace limpa" : description;
  const podeVoltar = resetValue !== null && !igual(resetValue, atual) && !gravando && !disabled;
  return (
    <div className={juntar(campo.field, className)}>
      <span id={rotulo} className={hideLabel ? leitor.srOnly : campo.label}>{label}</span>
      <div className={styles.caixa} data-state={estado} data-disabled={disabled || undefined}>
        <button
          ref={botao} id={meu} type="button" className={styles.gravar} disabled={disabled} aria-labelledby={`${rotulo} ${meu}`} aria-describedby={mensagem ? recado : undefined} aria-pressed={gravando}
          onClick={() => { if (gravando) return; setConflito(null); setGravando(true); setAviso("Gravando. Pressione o novo atalho, ou Esc para cancelar."); }}
          // No Safari, clicar em um botão não dá foco a ele.
          onPointerUp={event => event.currentTarget.focus()} onBlur={() => { if (gravando) parar(); }}
        >
          <span className={leitor.srOnly}>{gravando ? "Gravando" : mostra ? dizer(mostra) : placeholder}</span>
          <span className={styles.teclas} aria-hidden="true">
            {gravando ? <Keyboard {...traco} size={16} className={styles.teclado} /> : null}
            {mostra ? shortcutTokens(mostra, platform).map(t => <ShortcutKbd key={t.id} pressed={gravando} data-tone={conflito ? "warning" : undefined}>{t.label}</ShortcutKbd>) : <span className={styles.vazio}>{gravando ? "Pressione as teclas" : placeholder}</span>}
          </span>
        </button>
        {podeVoltar ? <button type="button" className={juntar(fechar.fechar, toque.toque, styles.acao)} aria-label={`Voltar para ${dizer(resetValue)}`} title="Voltar ao padrão" onClick={() => { guardar(resetValue); botao.current?.focus(); }}><RotateCcw {...traco} size={14} /></button> : null}
        {atual && estado === "idle" && !disabled ? <button type="button" className={juntar(fechar.fechar, toque.toque, styles.acao)} aria-label="Remover atalho" title="Remover atalho" onClick={() => { guardar(null); botao.current?.focus(); }}><X {...traco} size={16} /></button> : null}
      </div>
      <Vao open={Boolean(mensagem)}><div id={recado} className={styles.recado} data-tone={conflito ? "warning" : undefined}>{mensagem}</div></Vao>
      <span className={leitor.srOnly} role="status" aria-live="polite">{aviso}</span>
    </div>
  );
}

export interface ShortcutListItem {
  label: string;
  shortcut: string;
  /** Outras palavras que acham o atalho. */
  keywords?: string;
}
export interface ShortcutListGroup {
  label: string;
  items: ShortcutListItem[];
}
export interface ShortcutListProps {
  groups: ShortcutListGroup[];
  label?: string;
  searchable?: boolean;
  searchPlaceholder?: string;
  /** As teclas apertadas agora afundam na lista. */
  highlightPressed?: boolean;
  platform?: Platform;
  className?: string;
}
export function ShortcutList({ groups, label = "Atalhos de teclado", searchable = true, searchPlaceholder = "Buscar atalhos", highlightPressed = true, platform: pedida, className }: ShortcutListProps) {
  const [texto, setTexto] = useState(""), platform = usePlatform(pedida), presas = usePressedKeys(highlightPressed), busca = useRef<HTMLInputElement>(null), digitadas = palavras(texto);
  const achados = groups.map(g => ({ ...g, items: g.items.filter(i => { const f = formatShortcut(i.shortcut, platform); return !texto.trim() || combina(paraBusca(`${i.label} ${i.keywords ?? ""} ${g.label} ${f.spoken}`), digitadas) && digitadas.length > 0 || f.text.toLowerCase() === texto.trim().toLowerCase(); }) })).filter(g => g.items.length);
  const total = achados.reduce((n, g) => n + g.items.length, 0);
  return (
    <section className={juntar(styles.lista, className)} aria-label={label}>
      {searchable ? (
        <div className={juntar(campo.grupo, styles.busca)}>
          <Search {...traco} size={16} className={styles.teclado} />
          <input ref={busca} type="search" className={campo.input} placeholder={searchPlaceholder} aria-label={searchPlaceholder} autoComplete="off" spellCheck={false} value={texto} onChange={event => setTexto(event.target.value)} />
          {texto ? <button type="button" className={juntar(fechar.fechar, toque.toque, styles.acao)} aria-label="Limpar busca" onClick={() => { setTexto(""); busca.current?.focus(); }}><X {...traco} size={14} /></button> : null}
          <span className={leitor.srOnly} aria-live="polite">{texto ? total === 1 ? "1 resultado" : `${total} resultados` : ""}</span>
        </div>
      ) : null}
      {achados.map(g => (
        <section key={g.label} className={styles.grupo} aria-label={g.label}>
          <h4>{g.label}</h4>
          <ul>{g.items.map(i => <li key={`${i.label} ${i.shortcut}`}><span>{i.label}</span><ShortcutKeys shortcut={i.shortcut} platform={platform} pressed={presas} size="sm" /></li>)}</ul>
        </section>
      ))}
      {total ? null : <p className={styles.nada}>{texto ? `Nenhum atalho para “${texto}”` : "Nenhum atalho"}</p>}
    </section>
  );
}
