"use client";

import { ArrowLeft, Bold, Check, Code, Heading1, Heading2, Heading3, Italic, Link, List, ListOrdered, Minus, Pilcrow, Quote, SquareCode, Strikethrough, Unlink, type LucideIcon } from "lucide-react";
import { forwardRef, useEffect, useId, useImperativeHandle, useRef, useState, type ClipboardEvent, type CSSProperties, type DragEvent, type KeyboardEvent, type MouseEvent } from "react";
import { useEvento } from "../../ganchos/useEvento";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";
import { Ancorado, opcaoDeLista } from "../../pecas/Ancorado";
import { juntar } from "../../pecas/aparencia";
import { combina, palavras, paraBusca } from "../../pecas/busca";
import { traco } from "../../pecas/icone";
import { mover } from "../../pecas/opcoes";
import { andar } from "../../pecas/setas";
import leitor from "../../pecas/so-leitor.module.css";
import { apagarAntes, apagarDepois, atalho, enter, escrever, formatacao, ligar, linkEm, marcar, recuar, substituir, tornar, vazia, type Feito } from "./edicao";
import { deMarkdown, paraMarkdown } from "./markdown";
import { desenhar, ehLista, ler, lerHtml, linha, normalizeUrl, tamanho, texto, type BlockType, type Linha, type Lugar, type Marca, type Selecao, type Trecho } from "./modelo";
import styles from "./rich-text-editor.module.css";

export { htmlToMarkdown, markdownToHtml } from "./markdown";
export { normalizeUrl, sanitizeHtml, type BlockType } from "./modelo";

export interface RichTextValue {
  html: string;
  markdown: string;
  text: string;
  empty: boolean;
}
export interface RichTextEditorHandle {
  focus: () => void;
  getHTML: () => string;
  getMarkdown: () => string;
  getText: () => string;
  setHTML: (html: string) => void;
  setMarkdown: (markdown: string) => void;
  clear: () => void;
  undo: () => void;
  redo: () => void;
  element: HTMLDivElement | null;
}
export interface RichTextEditorProps {
  /** HTML. O que não é do editor é descartado. */
  value?: string;
  defaultValue?: string;
  defaultMarkdown?: string;
  onChange?: (value: RichTextValue) => void;
  onHistoryChange?: (state: { canUndo: boolean; canRedo: boolean }) => void;
  placeholder?: string;
  /** Na linha vazia em que o cursor está. */
  blockHint?: string;
  readOnly?: boolean;
  autoFocus?: boolean;
  "aria-label"?: string;
  className?: string;
  style?: CSSProperties;
}

const tipos: { tipo: BlockType; nome: string; sinal: string; Icone: LucideIcon; busca: string }[] = [
  { tipo: "p", nome: "Texto", sinal: "", Icone: Pilcrow, busca: "paragrafo" }, { tipo: "h1", nome: "Título 1", sinal: "#", Icone: Heading1, busca: "h1" }, { tipo: "h2", nome: "Título 2", sinal: "##", Icone: Heading2, busca: "h2" }, { tipo: "h3", nome: "Título 3", sinal: "###", Icone: Heading3, busca: "h3" },
  { tipo: "ul", nome: "Lista com marcadores", sinal: "-", Icone: List, busca: "itens" }, { tipo: "ol", nome: "Lista numerada", sinal: "1.", Icone: ListOrdered, busca: "itens" }, { tipo: "blockquote", nome: "Citação", sinal: ">", Icone: Quote, busca: "aspas" },
  { tipo: "pre", nome: "Bloco de código", sinal: "```", Icone: SquareCode, busca: "programacao" }, { tipo: "hr", nome: "Divisória", sinal: "---", Icone: Minus, busca: "linha separador" },
];
const marcas: { marca: Marca; nome: string; Icone: LucideIcon; tecla: string }[] = [{ marca: "b", nome: "Negrito", Icone: Bold, tecla: "b" }, { marca: "i", nome: "Itálico", Icone: Italic, tecla: "i" }, { marca: "s", nome: "Riscado", Icone: Strikethrough, tecla: "" }, { marca: "c", nome: "Código", Icone: Code, tecla: "e" }];
const daBarra: BlockType[] = ["h1", "h2", "blockquote"];

const elementos = (raiz: HTMLElement) => [...raiz.querySelectorAll<HTMLElement>("p, h1, h2, h3, li, blockquote, pre, hr")];
/** Onde um lugar do documento fica na página. */
function naPagina(raiz: HTMLElement, { l, em }: Lugar): [Node, number] {
  const el = elementos(raiz)[l];
  if (!el) return [raiz, 0];
  let falta = em, achado: [Node, number] | undefined, fim = 0;
  const andarPor = (no: Node) => {
    let i = 0;
    for (const filho of no.childNodes) {
      if (achado || /^[UO]L$/.test(filho.nodeName)) return;
      if (filho.nodeType === 3) { const n = (filho as Text).data.length; if (falta <= n) { achado = [filho, falta]; return; } falta -= n; }
      else if (filho.nodeName === "BR") { if (!falta) { achado = [no, i]; return; } falta--; } else andarPor(filho);
      i++;
      if (no === el) fim = i;
    }
  };
  andarPor(el);
  return achado ?? [el, fim];
}
const valorDe = (linhas: Linha[]): RichTextValue => {
  const html = desenhar(linhas), text = linhas.map(texto).join("\n");
  // O Markdown só é escrito se alguém o ler: onChange corre a cada tecla.
  return { html, text, empty: linhas.every(l => l.tipo === "p" && !tamanho(l)), get markdown() { return paraMarkdown(linhas); } };
};
interface Passo { linhas: Linha[]; sel: Selecao | null }
type Menu = { lugar: Lugar; quer: string };

export const RichTextEditor = forwardRef<RichTextEditorHandle, RichTextEditorProps>(function RichTextEditor({ value, defaultValue, defaultMarkdown, onChange, onHistoryChange, placeholder = "Comece a escrever", blockHint = "Digite / para blocos", readOnly = false, autoFocus = false, "aria-label": rotulo = "Editor", className, style }, ref) {
  const id = useId(), raiz = useRef<HTMLDivElement>(null), barra = useRef<HTMLDivElement>(null), campo = useRef<HTMLInputElement>(null);
  const passos = useRef<{ lista: Passo[]; em: number; digitou: number }>({ lista: [], em: 0, digitou: 0 }), podia = useRef("");
  // A formatação ligada sem nada escolhido vale para a próxima letra.
  const pendente = useRef<Omit<Trecho, "t"> | null>(null), emitido = useRef<string>(undefined), compondo = useRef(false), guardada = useRef<Selecao | null>(null), apertado = useRef(false), dispensada = useRef(false);
  const [vazio, setVazio] = useState(false), [marca, setMarca] = useState<{ sel: Selecao; com: Omit<Trecho, "t">; tipo?: BlockType } | null>(null), [link, setLink] = useState<{ url: string; tem: boolean } | null>(null), [menu, setMenu] = useState<Menu | null>(null), [ativa, setAtiva] = useState(0), [aviso, setAviso] = useState("");
  const recusado = useRef(-1);

  /** O documento e a escolha como estão na página agora. */
  const agora = (): Passo => {
    const el = raiz.current!, s = getSelection(), dentro = !!s?.rangeCount && el.contains(s.anchorNode) && el.contains(s.focusNode), r = dentro ? s.getRangeAt(0) : null;
    const { linhas, lugares } = ler(el, { fiel: true, pontos: r ? [{ node: r.startContainer, offset: r.startOffset }, { node: r.endContainer, offset: r.endOffset }] : [] });
    return { linhas: linhas.length ? linhas : [linha()], sel: lugares[0] ? { de: lugares[0], ate: lugares[1] ?? lugares[0] } : null };
  };
  const escolher = (sel: Selecao) => {
    const el = raiz.current!, s = getSelection(), r = document.createRange();
    r.setStart(...naPagina(el, sel.de));
    r.setEnd(...naPagina(el, sel.ate));
    s?.removeAllRanges();
    s?.addRange(r);
  };
  const pintar = ({ linhas, sel }: Passo) => {
    const el = raiz.current!;
    el.innerHTML = desenhar(linhas.length ? linhas : [linha()], true);
    if (sel && (document.activeElement === el || el.contains(document.activeElement))) escolher(sel);
  };
  const contar = (linhas: Linha[]) => {
    const { em, lista } = passos.current, pode = { canUndo: em > 0, canRedo: em < lista.length - 1 }, chave = `${pode.canUndo}${pode.canRedo}`;
    if (podia.current && podia.current !== chave) onHistoryChange?.(pode);
    podia.current = chave;
    const v = valorDe(linhas);
    setVazio(v.empty);
    if (v.html === emitido.current) return;
    const primeira = emitido.current === undefined;
    emitido.current = v.html;
    if (!primeira) onChange?.(v);
  };
  const lembrar = (passo: Passo, digitando = false) => {
    const h = passos.current, quando = Date.now(), junto = digitando && quando - h.digitou < 800 && h.em > 0;
    h.lista = h.lista.slice(0, junto ? h.em : h.em + 1).slice(-200);
    h.lista.push(passo);
    h.em = h.lista.length - 1;
    h.digitou = digitando ? quando : 0;
  };
  const fazer = (feito: Feito, digitando = false) => { pendente.current = null; pintar(feito); lembrar(feito, digitando); contar(feito.linhas); };
  /** Muda o documento a partir de como ele está. Devolver nada é não ter o que fazer. */
  const mudar = (f: (linhas: Linha[], sel: Selecao) => Feito | Linha[] | null, onde?: Selecao) => {
    const { linhas, sel } = agora(), em = onde ?? sel;
    if (!em || readOnly) return;
    const feito = f(linhas, em);
    if (feito) fazer(Array.isArray(feito) ? { linhas: feito, sel: em } : feito);
  };
  const voltar = useEvento((passo: 1 | -1) => {
    const h = passos.current, novo = h.lista[h.em + passo];
    if (!novo || readOnly) return;
    h.em += passo;
    h.digitou = 0;
    pintar(novo);
    contar(novo.linhas);
    setAviso(passo < 0 ? "Desfeito" : "Refeito");
  });
  const trocarTudo = (linhas: Linha[]) => { const fim = linhas.length ? linhas : [linha()], l = fim.length - 1, em = tamanho(fim[l]!); fazer({ linhas: fim, sel: { de: { l, em }, ate: { l, em } } }); };

  // O conteúdo é do editor, e não do React, que o apagaria a cada desenho.
  const primeiro = useRef(true);
  useIsoLayoutEffect(() => {
    if (primeiro.current) {
      primeiro.current = false;
      const linhas = value !== undefined ? lerHtml(value) : defaultValue !== undefined ? lerHtml(defaultValue) : deMarkdown(defaultMarkdown ?? ""), passo = { linhas: linhas.length ? linhas : [linha()], sel: null };
      pintar(passo);
      lembrar(passo);
      contar(passo.linhas);
      if (autoFocus && !readOnly) raiz.current!.focus();
      return;
    }
    if (value === undefined || value === emitido.current) return;
    const linhas = lerHtml(value);
    if (desenhar(linhas) === emitido.current) return;
    emitido.current = desenhar(linhas);
    const passo = { linhas: linhas.length ? linhas : [linha()], sel: null };
    pintar(passo);
    lembrar(passo);
    contar(passo.linhas);
  }, [value]);
  useImperativeHandle(ref, () => ({
    focus: () => raiz.current?.focus(), getHTML: () => desenhar(agora().linhas), getMarkdown: () => paraMarkdown(agora().linhas), getText: () => agora().linhas.map(texto).join("\n"),
    setHTML: html => trocarTudo(lerHtml(html)), setMarkdown: md => trocarTudo(deMarkdown(md)), clear: () => trocarTudo([]), undo: () => voltar(-1), redo: () => voltar(1),
    get element() { return raiz.current; },
  // eslint-disable-next-line react-hooks/exhaustive-deps -- só mexem em refs
  }), []);

  /** Depois que o navegador escreveu: arruma o que não é nosso, aplica os atalhos e avisa. */
  const depois = useEvento(() => {
    const el = raiz.current!;
    let passo = agora();
    if (!compondo.current) {
      const novo = passo.sel && vazia(passo.sel) ? atalho(passo.linhas, passo.sel.de) : null;
      if (novo) {
        // Um passo antes, com o que foi digitado: desfazer devolve os sinais.
        lembrar(passo);
        fazer(novo);
        return;
      }
      if (!el.childNodes.length || el.querySelector(":scope > :not(p, h1, h2, h3, ul, ol, blockquote, pre, hr), span, font, div, b, i, strike, [style]") || [...el.childNodes].some(n => n.nodeType === 3)) { pintar(passo); passo = { ...passo, linhas: agora().linhas }; }
    }
    lembrar(passo, true);
    contar(passo.linhas);
    olhar();
  });

  const antes = useEvento((event: InputEvent) => {
    if (readOnly || event.isComposing) return;
    const tipo = event.inputType, { linhas, sel } = agora();
    if (tipo === "historyUndo" || tipo === "historyRedo") { event.preventDefault(); voltar(tipo === "historyUndo" ? -1 : 1); return; }
    if (tipo.startsWith("format")) { event.preventDefault(); const m = { formatBold: "b", formatItalic: "i", formatStrikeThrough: "s" }[tipo] as Marca | undefined; if (m) formatar(m); return; }
    if (!sel) return;
    const usar = (feito: Feito | null) => { event.preventDefault(); if (feito) { fazer(feito); olhar(); } }, atual = linhas[sel.de.l]!;
    if (tipo === "insertParagraph") usar(enter(linhas, sel));
    else if (tipo === "insertLineBreak") usar(escrever(linhas, sel, "\n"));
    else if (tipo === "insertText" && event.data && (pendente.current || sel.de.l !== sel.ate.l || atual.tipo === "hr")) { event.preventDefault(); const sem = substituir(linhas, sel, []); if (!vazia(sel)) passos.current.digitou = 0; fazer(escrever(sem.linhas, sem.sel, event.data, pendente.current ?? {}), true); depois(); }
    else if (tipo.startsWith("delete") && tipo !== "deleteByDrag") {
      if (!vazia(sel)) usar(substituir(linhas, sel, []));
      else if (atual.tipo === "hr") usar(linhas.length > 1 ? { linhas: linhas.filter((_, i) => i !== sel.de.l), sel: { de: { l: Math.max(0, sel.de.l - 1), em: Infinity }, ate: { l: Math.max(0, sel.de.l - 1), em: Infinity } } } : { linhas: [linha()], sel });
      else if (tipo.endsWith("Forward")) { if (sel.de.em === tamanho(atual)) usar(apagarDepois(linhas, sel.de.l)); } else if (!sel.de.em) usar(apagarAntes(linhas, sel.de.l));
    } else if (tipo === "insertFromDrop") event.preventDefault();
  });

  /** Barra, menu de blocos e dica da linha vazia seguem o cursor. */
  const olhar = useEvento(() => {
    const el = raiz.current;
    if (!el || compondo.current || link) return;
    const s = getSelection(), focado = document.activeElement === el;
    for (const n of el.querySelectorAll("[data-dica]")) n.removeAttribute("data-dica");
    if (!focado || !s?.rangeCount || readOnly) { if (!barra.current?.contains(document.activeElement)) { setMarca(null); setMenu(null); } return; }
    const { linhas, sel } = agora();
    if (!sel) return;
    if (vazia(sel)) {
      dispensada.current = false;
      setMarca(null);
      const l = linhas[sel.de.l]!, achado = l.tipo === "pre" ? null : /(?:^|\s)\/([\p{L}\d ]{0,24})$/u.exec(texto(l).slice(0, sel.de.em));
      if (l.tipo === "p" && !tamanho(l) && linhas.length > 1) elementos(el)[sel.de.l]?.setAttribute("data-dica", blockHint);
      const novo = achado ? { lugar: { l: sel.de.l, em: sel.de.em - achado[1]!.length - 1 }, quer: achado[1]! } : null;
      if (!novo) recusado.current = -1;
      const recusou = novo && recusado.current === novo.lugar.l * 1e6 + novo.lugar.em;
      if (novo?.quer !== menu?.quer) setAtiva(0);
      setMenu(recusou ? null : novo);
      return;
    }
    setMenu(null);
    if (apertado.current || dispensada.current) return;
    const tiposDela = linhas.slice(sel.de.l, sel.ate.l + 1);
    setMarca(tiposDela.every(l => l.tipo === "pre" || l.tipo === "hr") ? null : { sel, com: formatacao(linhas, sel), tipo: tiposDela.every(l => l.tipo === tiposDela[0]!.tipo) ? tiposDela[0]!.tipo : undefined });
  });
  useEffect(() => {
    const el = raiz.current!;
    const mexeu = () => { if (document.activeElement === el) { const { sel } = agora(); if (!sel || !vazia(sel) || !pendente.current) pendente.current = null; } olhar(); };
    // Enquanto a pessoa ainda arrasta, a barra taparia o texto.
    const soltou = () => { if (apertado.current) { apertado.current = false; setTimeout(olhar); } };
    el.addEventListener("beforeinput", antes);
    document.addEventListener("selectionchange", mexeu);
    document.addEventListener("pointerup", soltou);
    document.addEventListener("pointercancel", soltou);
    return () => { el.removeEventListener("beforeinput", antes); document.removeEventListener("selectionchange", mexeu); document.removeEventListener("pointerup", soltou); document.removeEventListener("pointercancel", soltou); };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `agora` só lê refs
  }, [antes, olhar]);

  function formatar(m: Marca) {
    const { linhas, sel } = agora();
    if (!sel) return;
    if (vazia(sel)) { const com = pendente.current ?? formatacao(linhas, sel); const { [m]: tinha, href: _, ...resto } = com; pendente.current = tinha ? { ...com, [m]: undefined } : { ...resto, [m]: true }; setAviso(`${marcas.find(x => x.marca === m)!.nome} ${tinha ? "desligado" : "ligado"}`); return; }
    fazer({ linhas: marcar(linhas, sel, m), sel });
    olhar();
  }
  const abrirLink = () => {
    const { linhas, sel } = agora();
    if (!sel) return;
    const todo = vazia(sel) ? linkEm(linhas, sel.de) : sel;
    if (!todo) { setAviso("Selecione o texto do link"); return; }
    const { href } = formatacao(linhas, todo);
    guardada.current = todo;
    setMarca({ sel: todo, com: formatacao(linhas, todo) });
    setLink({ url: href ?? "", tem: Boolean(href) });
  };
  useEffect(() => { if (link) campo.current?.focus({ preventScroll: true }); }, [Boolean(link)]);
  const fecharLink = (href?: string | null) => {
    const sel = guardada.current;
    setLink(null);
    raiz.current!.focus({ preventScroll: true });
    if (!sel) return;
    escolher(sel);
    if (href !== undefined) mudar(linhas => ligar(linhas, sel, href), sel);
    setTimeout(olhar);
  };
  const confirmarLink = () => {
    const url = normalizeUrl(link!.url);
    if (link!.url.trim() && !url) { setAviso("Esse endereço não pode virar link"); campo.current?.select(); return; }
    fecharLink(url || null);
  };

  const quer = palavras(menu?.quer ?? ""), opcoes = menu ? tipos.filter(t => combina(paraBusca(`${t.nome} ${t.busca}`), quer)) : [], aberto = opcoes.length > 0;
  const porBloco = (tipo: BlockType) => {
    const { lugar, quer: q } = menu!;
    setMenu(null);
    mudar(linhas => {
      const sem = substituir(linhas, { de: lugar, ate: { l: lugar.l, em: lugar.em + 1 + q.length } }, []);
      return tipo === "hr" ? substituir(sem.linhas, sem.sel, [linha("hr")]) : { ...sem, linhas: tornar(sem.linhas, sem.sel, tipo, false) };
    });
    olhar();
  };

  const teclou = (event: KeyboardEvent) => {
    if (event.nativeEvent.isComposing || readOnly) return;
    const { key, shiftKey, altKey } = event, mod = (event.metaKey || event.ctrlKey) && !altKey, letra = key.toLowerCase();
    if (aberto && !mod && !altKey) {
      const nova = shiftKey ? undefined : mover(key, ativa, opcoes.map(o => ({ label: o.nome })), true);
      if (nova !== undefined) { event.preventDefault(); setAtiva(nova); return; }
      if (key === "Enter" || key === "Tab") { event.preventDefault(); porBloco(opcoes[ativa]!.tipo); return; }
    }
    if (altKey && key === "F10" && marca) { event.preventDefault(); barra.current?.querySelector("button")?.focus(); return; }
    if (mod && letra === "z") { event.preventDefault(); voltar(shiftKey ? 1 : -1); return; }
    if (mod && letra === "y" && !event.metaKey) { event.preventDefault(); voltar(1); return; }
    if (mod && letra === "k") { event.preventDefault(); abrirLink(); return; }
    const m = mod ? shiftKey ? letra === "x" ? "s" : undefined : marcas.find(x => x.tecla === letra)?.marca : undefined;
    if (m) { event.preventDefault(); formatar(m); return; }
    if (key === "Tab" && !mod && !altKey) {
      const { linhas, sel } = agora();
      // Fora de uma lista, o Tab continua saindo do editor.
      if (sel && ehLista(linhas[sel.de.l]!.tipo)) { event.preventDefault(); fazer({ linhas: recuar(linhas, sel, shiftKey ? -1 : 1), sel }); }
    }
  };
  const colar = (event: ClipboardEvent) => {
    if (readOnly) return;
    event.preventDefault();
    const html = event.clipboardData.getData("text/html"), cru = event.clipboardData.getData("text/plain").replace(/\r\n?/g, "\n");
    mudar((linhas, sel) => {
      if (linhas[sel.de.l]!.tipo === "pre") return escrever(linhas, sel, cru);
      // Um endereço colado sobre um texto vira o link dele.
      if (!vazia(sel) && sel.de.l === sel.ate.l && /^(https?:\/\/|mailto:)\S+$/.test(cru.trim())) return ligar(linhas, sel, cru.trim());
      const novas = html ? lerHtml(html) : deMarkdown(cru);
      return novas.length ? substituir(linhas, sel, novas) : cru ? escrever(linhas, sel, cru) : null;
    });
    olhar();
  };
  const largar = (event: DragEvent) => {
    event.preventDefault();
    const doc = document as Document & { caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null; caretRangeFromPoint?: (x: number, y: number) => Range | null };
    const p = doc.caretPositionFromPoint?.(event.clientX, event.clientY), r = p ? null : doc.caretRangeFromPoint?.(event.clientX, event.clientY), no = p?.offsetNode ?? r?.startContainer, onde = p?.offset ?? r?.startOffset ?? 0;
    const html = event.dataTransfer.getData("text/html"), cru = event.dataTransfer.getData("text/plain");
    if (readOnly || !no || !raiz.current!.contains(no) || (!html && !cru)) return;
    raiz.current!.focus();
    const { linhas, lugares } = ler(raiz.current!, { fiel: true, pontos: [{ node: no, offset: onde }] });
    if (lugares[0]) fazer(substituir(linhas, { de: lugares[0], ate: lugares[0] }, html ? lerHtml(html) : deMarkdown(cru)));
  };
  const clicou = (event: MouseEvent) => {
    const a = (event.target as Element).closest?.("a");
    if (!a) return;
    // Escrevendo, um clique põe o cursor no link; com ⌘ ou Ctrl, abre.
    event.preventDefault();
    const href = normalizeUrl(a.getAttribute("href") ?? "");
    if (href && (readOnly || event.metaKey || event.ctrlKey)) window.open(href, "_blank", "noopener,noreferrer");
  };

  const retangulo = (sel: Selecao | null) => () => {
    const el = raiz.current;
    if (!el || !sel) return new DOMRect();
    const r = document.createRange(), [no, em] = naPagina(el, sel.de);
    r.setStart(no, em);
    r.setEnd(...naPagina(el, sel.ate));
    const c = r.getBoundingClientRect?.();
    return c && (c.width || c.height) ? c : (no.nodeType === 1 ? no as Element : no.parentElement!).getBoundingClientRect();
  };
  // O painel só pergunta onde a âncora está; um trecho de texto responde como um elemento.
  const fingir = (sel: Selecao | null) => ({ current: sel ? { getBoundingClientRect: retangulo(sel) } as unknown as HTMLElement : null });
  const daMarca = fingir(marca?.sel ?? null), doMenu = fingir(menu ? { de: menu.lugar, ate: { l: menu.lugar.l, em: menu.lugar.em + 1 } } : null);
  const botao = (nome: string, Icone: LucideIcon, ligado: boolean | undefined, usar: () => void) => <button key={nome} type="button" tabIndex={-1} className={styles.botao} aria-label={nome} title={nome} aria-pressed={ligado ?? false} onClick={usar}><Icone {...traco} size={16} /></button>;
  return (
    <div className={juntar(styles.raiz, className)} style={style}>
      <div
        ref={raiz} className={styles.folha} contentEditable={!readOnly} suppressContentEditableWarning role="textbox" aria-multiline="true" aria-label={rotulo} aria-readonly={readOnly || undefined} aria-placeholder={placeholder} aria-controls={aberto ? `${id}-blocos` : undefined} aria-activedescendant={aberto ? `${id}-${ativa}` : undefined}
        tabIndex={0} data-vazio={vazio && !readOnly ? placeholder : undefined} onInput={depois} onKeyDown={teclou} onPaste={colar} onDrop={largar} onDragStart={event => event.preventDefault()} onClick={clicou} onFocus={olhar} onBlur={() => setTimeout(olhar)}
        onPointerDown={() => { apertado.current = true; setMarca(null); }} onCompositionStart={() => { compondo.current = true; }} onCompositionEnd={() => { compondo.current = false; depois(); }}
      />
      <Ancorado
        aberto={marca !== null} aoFechar={() => { if (link) fecharLink(); else { dispensada.current = true; setMarca(null); raiz.current?.focus({ preventScroll: true }); } }} ancora={daMarca} raiz={raiz} volta={raiz} side="top" align="center" role="toolbar" aria-label="Formatação" className={styles.barra}
        onKeyDown={event => { if (!link) andar(event, event.currentTarget.querySelectorAll("button")); }}
      >
        <div ref={barra} className={styles.dentro}>
          {link ? (
            <form className={styles.link} onSubmit={event => { event.preventDefault(); event.stopPropagation(); confirmarLink(); }}>
              <button type="button" className={styles.botao} aria-label="Voltar" onClick={() => fecharLink()}><ArrowLeft {...traco} size={16} /></button>
              <input ref={campo} type="text" inputMode="url" value={link.url} aria-label="Endereço do link" placeholder="Cole ou digite um link" autoComplete="off" spellCheck={false} onMouseDown={event => event.stopPropagation()} onChange={event => setLink({ ...link, url: event.target.value })} />
              {link.tem ? <button type="button" className={styles.botao} aria-label="Tirar o link" title="Tirar o link" onClick={() => fecharLink(null)}><Unlink {...traco} size={16} /></button> : null}
              <button type="submit" className={styles.botao} aria-label="Aplicar link"><Check {...traco} size={16} /></button>
            </form>
          ) : (
            <>
              {marcas.map(m => botao(m.nome, m.Icone, marca?.com[m.marca], () => formatar(m.marca)))}
              {botao("Link", Link, Boolean(marca?.com.href), abrirLink)}
              <span className={styles.divisa} aria-hidden="true" />
              {tipos.filter(t => daBarra.includes(t.tipo)).map(t => botao(t.nome, t.Icone, marca?.tipo === t.tipo, () => { mudar((linhas, sel) => tornar(linhas, sel, t.tipo)); olhar(); }))}
            </>
          )}
        </div>
      </Ancorado>
      <Ancorado aberto={aberto} aoFechar={() => { if (menu) recusado.current = menu.lugar.l * 1e6 + menu.lugar.em; setMenu(null); }} ancora={doMenu} raiz={raiz} volta={raiz} role="listbox" id={`${id}-blocos`} aria-label="Blocos" ativa={aberto ? `${id}-${ativa}` : undefined} className={styles.menu}>
        {opcoes.map((o, i) => (
          <div key={o.tipo} id={`${id}-${i}`} role="option" aria-selected={i === ativa} data-active={i === ativa || undefined} className={juntar(opcaoDeLista, styles.opcao)} onPointerMove={event => { if (event.pointerType === "mouse" && i !== ativa) setAtiva(i); }} onClick={() => porBloco(o.tipo)}>
            <o.Icone {...traco} size={16} /><span className={styles.nome}>{o.nome}</span><span className={styles.sinal} aria-hidden="true">{o.sinal}</span>
          </div>
        ))}
      </Ancorado>
      <span className={leitor.srOnly} aria-live="polite">{aviso}</span>
    </div>
  );
});
