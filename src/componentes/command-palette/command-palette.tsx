"use client";

import * as Radix from "@radix-ui/react-dialog";
import { Command, Delete, Search, X } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";
import { rola } from "../../pecas/Ancorado";
import { juntar } from "../../pecas/aparencia";
import { combina, palavras, paraBusca } from "../../pecas/busca";
import { traco } from "../../pecas/icone";
import { LembrarQuemAbriu, useVoltarFoco } from "../../pecas/quemAbriu";
import { Realce } from "../../pecas/Realce";
import leitor from "../../pecas/so-leitor.module.css";
import veu from "../../pecas/veu.module.css";
import { DentroDoVidro, useVidro } from "../../pecas/vidro";
import { useCamada } from "../../tema/PingaTheme";
import { Kbd } from "../kbd/kbd";
import styles from "./command-palette.module.css";

export interface CommandItem {
  id: string;
  label: string;
  description?: string;
  group?: string;
  /** Outras palavras que também acham o comando. */
  keywords?: string[];
  icon?: ReactNode;
  /** Só mostra o atalho: `"N"`, `"mod+shift+c"`. */
  shortcut?: string;
}
export interface CommandPaletteProps {
  items: CommandItem[];
  placeholder?: string;
  onSelect?: (item: CommandItem) => void;
  /** Esc com a busca vazia. */
  onClose?: () => void;
  label?: string;
  autoFocus?: boolean;
}
export interface CommandPaletteDialogProps extends Omit<CommandPaletteProps, "autoFocus" | "onClose"> {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CommandPalette(props: CommandPaletteProps) { return <Paleta {...props} />; }

function Paleta({ items, placeholder = "Buscar comandos", onSelect, onClose, label = "Paleta de comandos", autoFocus = false, janela }: CommandPaletteProps & { janela?: boolean }) {
  const id = useId(), campo = useRef<HTMLInputElement>(null), lista = useRef<HTMLDivElement>(null), porTecla = useRef(false), [busca, setBusca] = useState(""), [ativo, setAtivo] = useState<string>();
  const prontos = useMemo(() => items.map(item => ({ item, texto: paraBusca([item.label, item.description, item.group, ...(item.keywords ?? [])].join(" ")) })), [items]);
  const digitadas = palavras(busca), achados = prontos.filter(p => combina(p.texto, digitadas)).map(p => p.item);
  const grupos = [...new Set(achados.map(i => i.group ?? ""))].map(nome => ({ nome, itens: achados.filter(i => (i.group ?? "") === nome) })), emOrdem = grupos.flatMap(g => g.itens);
  const atual = emOrdem.find(i => i.id === ativo) ?? emOrdem[0];
  useEffect(() => { if (autoFocus) campo.current?.focus({ preventScroll: true }); }, [autoFocus]);
  // Só pelo teclado: com o mouse, a lista andaria sob ele.
  useIsoLayoutEffect(() => {
    const caixa = lista.current, opcao = porTecla.current ? caixa?.querySelector<HTMLElement>("[aria-selected=true]") : null;
    porTecla.current = false;
    if (!caixa || !opcao) return;
    const c = caixa.getBoundingClientRect(), o = opcao.getBoundingClientRect(), topo = atual === emOrdem[0] ? 40 : 8;
    if (o.top < c.top + topo) caixa.scrollTop -= c.top + topo - o.top; else if (o.bottom > c.bottom - 8) caixa.scrollTop += o.bottom - c.bottom + 8;
  }, [atual]);

  const procurar = (texto: string) => { setBusca(texto); setAtivo(undefined); if (lista.current) lista.current.scrollTop = 0; };
  const teclar = (e: KeyboardEvent) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "Escape" && (busca || onClose)) { e.preventDefault(); e.stopPropagation(); if (busca) { procurar(""); campo.current?.focus(); } else onClose?.(); return; }
    if (e.target !== campo.current) return;
    if (e.key === "Enter") { e.preventDefault(); if (atual && !e.repeat) onSelect?.(atual); return; }
    const onde = atual ? emOrdem.indexOf(atual) : -1, vai = { ArrowDown: onde + 1, ArrowUp: onde - 1, PageDown: onde + 8, PageUp: onde - 8, Home: 0, End: emOrdem.length - 1 }[e.key];
    if (vai === undefined || onde < 0 || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
    e.preventDefault();
    porTecla.current = true;
    setAtivo(emOrdem[Math.min(emOrdem.length - 1, Math.max(0, vai))]!.id);
  };
  return (
    <div className={styles.paleta} data-janela={janela || undefined} onKeyDown={teclar}>
      <div className={styles.topo}>
        <Search {...traco} size={18} />
        <input ref={campo} id={id} type="text" role="combobox" aria-label={label} aria-autocomplete="list" aria-expanded="true" aria-controls={`${id}-lista`} aria-activedescendant={atual ? `${id}-${atual.id}` : undefined} placeholder={placeholder} autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="go" value={busca} onChange={e => procurar(e.target.value)} />
        {busca ? <button type="button" className={styles.botao} aria-label="Limpar busca" onClick={() => { procurar(""); campo.current?.focus(); }}><Delete {...traco} size={16} /></button> : null}
        {onClose ? <button type="button" className={styles.botao} aria-label={`Fechar ${label.toLowerCase()}`} onClick={onClose}><span>Esc</span><X {...traco} size={16} /></button> : null}
        <span className={styles.dica} aria-hidden="true"><Kbd keys="mod+k" size="sm" /></span>
      </div>
      <div ref={lista} className={juntar(rola, styles.rolagem)}>
        <div id={`${id}-lista`} role="listbox" aria-label="Resultados">
          {grupos.map(({ nome, itens }) => (
            <div key={nome} role={nome ? "group" : "presentation"} aria-label={nome || undefined} className={styles.grupo}>
              {nome ? <div className={styles.nome} aria-hidden="true">{nome}</div> : null}
              {itens.map(item => (
                <div key={item.id} id={`${id}-${item.id}`} role="option" aria-selected={item === atual} className={styles.opcao} onPointerMove={e => { if (e.pointerType === "mouse" && item !== atual) setAtivo(item.id); }} onPointerDown={e => e.preventDefault()} onClick={() => onSelect?.(item)}>
                  <span className={styles.icone} aria-hidden="true">{item.icon ?? <Command {...traco} size={16} />}</span>
                  <span className={styles.texto}><span><Realce texto={item.label} quer={busca} /></span>{item.description ? <span className={styles.detalhe}>{item.description}</span> : null}</span>
                  {item.shortcut ? <Kbd keys={item.shortcut} size="sm" className={styles.atalho} /> : null}
                </div>
              ))}
            </div>
          ))}
        </div>
        {emOrdem.length ? null : <div className={styles.vazio}><Search {...traco} size={18} /><strong>{busca ? `Nenhum resultado para “${busca}”` : "Nenhum comando"}</strong>{busca ? <span>Tente outra palavra ou limpe a busca.</span> : null}</div>}
      </div>
      <span role="status" className={leitor.srOnly}>{busca ? (emOrdem.length ? `${emOrdem.length} ${emOrdem.length === 1 ? "resultado" : "resultados"}` : "Nenhum resultado") : ""}</span>
    </div>
  );
}

export function CommandPaletteDialog({ open, onOpenChange, onSelect, ...props }: CommandPaletteDialogProps) {
  const naTela = useCamada(), vidro = useVidro("thick"), [abertura, voltar] = useVoltarFoco();
  // O foco volta antes de avisar: se o comando abrir outra janela, ela guarda o botão certo.
  const escolher = (item: CommandItem) => { flushSync(() => onOpenChange(false)); voltar(); onSelect?.(item); };
  return (
    <Radix.Root open={open} onOpenChange={onOpenChange}>
      <Radix.Portal container={naTela}>
        <Radix.Overlay className={veu.veu} />
        {/* O Esc é da paleta: primeiro limpa a busca. */}
        <Radix.Content aria-describedby={undefined} className={juntar(vidro.classe, styles.janela)} {...vidro.atributos} onEscapeKeyDown={e => e.preventDefault()} onCloseAutoFocus={voltar}>
          <LembrarQuemAbriu abertura={abertura} />
          <Radix.Title className={leitor.srOnly}>{props.label ?? "Paleta de comandos"}</Radix.Title>
          <DentroDoVidro><Paleta {...props} janela autoFocus onSelect={escolher} onClose={() => onOpenChange(false)} /></DentroDoVidro>
        </Radix.Content>
      </Radix.Portal>
    </Radix.Root>
  );
}

export default CommandPalette;
