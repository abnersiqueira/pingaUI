"use client";

import { ArrowUp, Mic, NotebookPen, Plus, X } from "lucide-react";
import {
  forwardRef, memo, useCallback, useContext, useEffect, useId, useImperativeHandle, useMemo, useRef, useState,
  type ChangeEvent, type ClipboardEvent, type DragEvent, type HTMLAttributes, type KeyboardEvent, type MouseEvent, type ReactElement, type ReactNode, type Ref, type RefAttributes, type TextareaHTMLAttributes,
} from "react";
import { useEsc } from "../../ganchos/useEsc";
import { useEvento } from "../../ganchos/useEvento";
import { useGuardarFoco } from "../../ganchos/useGuardarFoco";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";
import { useTeclado } from "../../ganchos/useTeclado";
import { MarcaSituacao } from "../../ia/MarcaSituacao";
import { NaConversa } from "../../ia/naConversa";
import { useVoz } from "../../ia/voz";
import { juntar, type Appearance } from "../../pecas/aparencia";
import { traco } from "../../pecas/icone";
import leitor from "../../pecas/so-leitor.module.css";
import toque from "../../pecas/toque.module.css";
import { useVidro } from "../../pecas/vidro";
import { Anexos, type RenderAttachment } from "./Anexos";
import { acharGatilho, acompanhar, aparar, inteira, restante, type Gatilho, type MessageMention, type Texto } from "./rascunho";
import { Sugestoes, useSugestoes, type MessageTrigger, type MessageTriggerItem, type RenderOption } from "./Sugestoes";
import { padrao, tamanho, type MessageInputLabels } from "./textos";
import { useAnexos, type MessageAttachment, type MessageRejection } from "./useAnexos";
import styles from "./message-input.module.css";

export type { MessageAttachment, MessageInputLabels, MessageMention, MessageRejection, MessageTrigger, MessageTriggerItem };

export interface MessageDraft<R = unknown> {
  text: string;
  mentions: MessageMention[];
  /** Só os que já subiram. */
  attachments: { id: string; name: string; ref: R }[];
}

export interface MessageInputHandle {
  focus(): void;
  /** Escreve como se fosse a pessoa: Ctrl+Z desfaz. Leva o foco ao campo. */
  insertText(text: string, mode: "replace" | "append"): void;
  /** Anexa arquivos soltos em outro lugar da tela. */
  attach(files: Iterable<File>): void;
  /** Quantos anexos estão subindo: trocar de conversa agora cancela todos. */
  readonly uploading: number;
}

export type MessageInputPart = "modes" | "notice" | "attachments" | "attachment" | "field" | "input" | "closed" | "bar" | "actions" | "actionsEnd" | "attach" | "voice" | "counter" | "stop" | "send" | "list" | "option";

export interface MessageInputProps<R = unknown> extends Omit<HTMLAttributes<HTMLDivElement>, "children" | "defaultValue" | "placeholder"> {
  /** Rascunho inicial. Para trocar de conversa, troque a `key`. */
  defaultValue?: MessageDraft<R>;
  /** Avisa a cada mudança. O componente não grava nada. */
  onDraftChange?: (draft: MessageDraft<R>) => void;
  /** O campo só esvazia se der certo. Resolva quando o servidor aceitar a mensagem, e não quando a resposta terminar. */
  onSend: (draft: MessageDraft<R>) => void | Promise<void>;
  /** A IA está respondendo: aparece o botão de parar. */
  responding?: boolean;
  onStop?: () => void;
  sendWhileResponding?: boolean;
  /** No toque, Enter sempre quebra a linha. Ctrl ou Cmd com Enter sempre envia. */
  submitOn?: "enter" | "mod-enter";
  triggers?: MessageTrigger[];
  onUpload?: (file: File, options: { onProgress: (fraction: number) => void; signal: AbortSignal }) => Promise<R>;
  /** Como no `<input type="file">`: ".pdf,image/*". */
  accept?: string;
  /** Em bytes. */
  maxSize?: number;
  maxFiles?: number;
  onReject?: (files: MessageRejection[]) => void;
  /** Avisa e bloqueia o envio; não corta o texto. */
  maxLength?: number;
  mode?: "reply" | "note";
  onModeChange?: (mode: "reply" | "note") => void;
  /** Uma linha no lugar da entrada. Com `onModeChange`, a nota interna continua a um clique. */
  closed?: { reason: ReactNode; actionLabel?: string; onAction?: () => void };
  onVoice?: () => void;
  placeholder?: string;
  /** Depois do botão de anexar. */
  actions?: ReactNode;
  /** Antes do botão de enviar. */
  actionsEnd?: ReactNode;
  sendIcon?: ReactNode;
  renderOption?: RenderOption;
  renderAttachment?: RenderAttachment<R>;
  /** Atributos do `<textarea>`. */
  inputProps?: Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "value" | "defaultValue" | "onChange" | "placeholder" | "maxLength" | "disabled" | "readOnly">;
  actionRef?: Ref<MessageInputHandle>;
  /** `glass`: flutua sobre o conteúdo, em uma linha só até o texto crescer. É o padrão dentro da `Conversation`; fora dela, `panel`. */
  appearance?: Appearance | "glass";
  classNames?: Partial<Record<MessageInputPart, string>>;
  labels?: Partial<MessageInputLabels>;
}

const vazio: Texto = { text: "", mentions: [] };
const noToque = () => Boolean(window.matchMedia?.("(pointer: coarse)")?.matches);
const comArquivos = (e: DragEvent) => Array.from(e.dataTransfer.types).includes("Files");
const Quadrado = () => <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><rect x="1" y="1" width="12" height="12" rx="3" fill="currentColor" /></svg>;

const Entrada = forwardRef<HTMLDivElement, MessageInputProps>(function MessageInput({
  defaultValue, onDraftChange, onSend, responding = false, onStop, sendWhileResponding = false, submitOn = "enter", triggers,
  onUpload, accept, maxSize, maxFiles, onReject, maxLength, mode = "reply", onModeChange, closed, onVoice, placeholder, actions, actionsEnd, sendIcon,
  renderOption, renderAttachment, inputProps, actionRef, appearance, classNames: c = {}, labels, className, ...props
}, ref) {
  const t = useMemo(() => ({ ...padrao, ...labels }), [labels]), id = useId(), { fala, dizer, calado } = useVoz();
  const naConversa = useContext(NaConversa), vidro = useVidro("thick"), forma = appearance ?? (naConversa ? "glass" : "panel");
  const raiz = useRef<HTMLDivElement>(null), area = useRef<HTMLTextAreaElement>(null), espelho = useRef<HTMLDivElement>(null), seletor = useRef<HTMLInputElement>(null);
  useImperativeHandle(ref, () => raiz.current!, []);

  const [valor, setValor] = useState<Texto>(defaultValue ?? vazio);
  // O valor de agora, para o que chega fora de um render: o fim do envio e o de um anexo.
  const vivo = useRef(valor), nova = useRef<MessageMention | null>(null), largadas = useRef<MessageMention[]>([]);
  // O texto digitado fica com o navegador: controlado, o React regrava o <textarea> a cada tecla e a página inteira refaz os estilos.
  const inicial = useRef(valor.text), prender = useCallback((el: HTMLTextAreaElement | null) => {
    area.current = el;
    if (!el) inicial.current = vivo.current.text;
    // O Firefox devolve ao campo, depois de recarregar a página, o que havia nele.
    else if (el.value !== vivo.current.text) el.value = vivo.current.text;
  }, []);
  const compondo = useRef(false), depois = useRef<(() => void) | null>(null);
  const [erro, setErro] = useState<string | null>(null), [tentou, setTentou] = useState(false), [soltando, setSoltando] = useState(false);
  const [enviando, setEnviando] = useState(false), ocupado = useRef(false);

  const avisar: () => void = useEvento(() => onDraftChange?.({ text: vivo.current.text, mentions: vivo.current.mentions, attachments: anexos.prontos() }));
  const anexos = useAnexos({ iniciais: defaultValue?.attachments, onUpload, accept, maxSize, maxFiles, onReject, aoMudar: avisar, aoFalhar: nome => dizer(`${nome}: ${t.uploadFailed}`) });
  const { itens, anexar, tirar, subir, recusados, setRecusados } = anexos;

  const [alvo, setAlvo] = useState<Gatilho | null>(null), [ativa, setAtiva] = useState(0), fechada = useRef(-1);
  const sugestoes = useSugestoes(triggers, alvo), { aberta } = sugestoes, indice = Math.min(ativa, sugestoes.itens.length - 1);

  const nota = mode === "note", encerrada = closed && !nota ? closed : null;
  const subindo = itens.filter(a => a.status === "uploading").length, falharam = itens.filter(a => a.status === "error").length;
  const resumo = t.uploadStatus({ total: itens.length, uploading: subindo, failed: falharam });
  const restam = maxLength === undefined ? Infinity : maxLength - valor.text.length;
  /** Por que não dá para enviar agora. `null` quando dá; vazio quando não há o que dizer. */
  const motivo = enviando ? t.sending : subindo || falharam ? resumo : restam < 0 ? t.overLimit(-restam) : !valor.text.trim() && !itens.length ? ""
    : responding && !sendWhileResponding && !nota ? t.waitResponse : null;

  const gravar = (texto: Texto) => { vivo.current = texto; setValor(texto); };

  /** Vê se o cursor está em um gatilho. */
  const olhar = () => {
    const el = area.current;
    let achado = el && triggers?.length && el === document.activeElement && el.selectionStart === el.selectionEnd
      ? acharGatilho(vivo.current.text, el.selectionStart, triggers.map(g => g.char).join(""), vivo.current.mentions) : null;
    // Fechada com Esc, não volta para a mesma palavra.
    if (achado?.start === fechada.current) achado = null; else fechada.current = -1;
    if (achado?.start === alvo?.start && achado?.query === alvo?.query && achado?.char === alvo?.char) return;
    setAlvo(achado);
    setAtiva(0);
  };
  useEsc(aberta, () => { fechada.current = alvo!.start; setAlvo(null); });

  const aoDigitar = (e: ChangeEvent<HTMLTextAreaElement>) => {
    const { value: text, selectionEnd: cursor } = e.target, antes = vivo.current, mentions = acompanhar(antes.mentions, antes.text, text, cursor);
    // Desfazer e refazer devolvem o texto da menção, mas não a ligação com a pessoa: ela volta pelo lugar e pelo texto.
    for (const m of [nova.current, ...largadas.current]) if (m && inteira(text, m) && !mentions.some(o => m.start < o.end && o.start < m.end)) mentions.push(m);
    nova.current = null;
    mentions.sort((a, b) => a.start - b.start);
    largadas.current = [...antes.mentions.filter(m => !acompanhar([m], antes.text, text, cursor).length), ...largadas.current].slice(0, 50);
    if (restam >= 0 && maxLength !== undefined && text.length > maxLength) dizer(t.overLimit(text.length - maxLength));
    gravar({ text, mentions });
    setTentou(false);
    avisar();
    olhar();
  };

  /** Escreve pelo navegador, para entrar no desfazer dele. */
  const escrever = useEvento((texto: string, de: number, ate: number) => {
    const el = area.current;
    if (!el) return;
    el.focus({ preventScroll: true });
    el.setSelectionRange(de, ate);
    if (!texto && de === ate) return;
    if (document.activeElement === el && document.execCommand?.(texto ? "insertText" : "delete", false, texto)) return;
    el.setRangeText(texto, de, ate, "end");
    el.dispatchEvent(new Event("input", { bubbles: true }));
  });
  useImperativeHandle(actionRef, () => ({
    focus: () => area.current?.focus(),
    insertText: (texto, como) => {
      const { text } = vivo.current;
      if (como === "replace") escrever(texto, 0, text.length); else escrever(text && !/\s$/.test(text) ? `\n${texto}` : texto, text.length, text.length);
    },
    attach: anexar,
    get uploading() { return anexos.atual.current.filter(a => a.status === "uploading").length; },
  }), [escrever, anexar, anexos.atual]);

  const escolher = (item: MessageTriggerItem) => {
    const { char, start, query } = alvo!, fim = start + 1 + query.length, { onSelect } = sugestoes.gatilho!;
    if (onSelect) { escrever("", start, fim); onSelect(item); return; }
    const ficha = char + item.label;
    nova.current = { id: item.id, label: item.label, start, end: start + ficha.length };
    escrever(/^\s/.test(valor.text.slice(fim)) ? ficha : `${ficha} `, start, fim);
  };

  const enviar = useEvento(async () => {
    if (ocupado.current) return;
    if (motivo !== null) { if (motivo) { setTentou(true); dizer(motivo); } return; }
    const { text } = vivo.current, prontos = anexos.prontos();
    ocupado.current = true;
    setEnviando(true);
    setErro(null);
    setRecusados([]);
    try {
      await onSend({ ...aparar(vivo.current), attachments: prontos });
      const limpar = () => {
        gravar(restante(vivo.current, text));
        if (area.current) area.current.value = vivo.current.text;
        largadas.current = [];
        if (prontos.length) tirar(prontos.map(a => a.id)); else avisar();
      };
      // Trocar o texto no meio de uma composição a quebraria.
      if (compondo.current) depois.current = limpar; else limpar();
      if (!calado) dizer(t.sent);
    } catch (e) {
      setErro(t.sendError(e));
    } finally {
      ocupado.current = false;
      setEnviando(false);
    }
  });

  const aoTeclar = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    inputProps?.onKeyDown?.(e);
    const { key, shiftKey, altKey } = e, mod = e.ctrlKey || e.metaKey, el = e.currentTarget;
    // 229: o Safari antigo já saiu da composição quando manda o Enter que a confirma.
    if (e.defaultPrevented || e.nativeEvent.isComposing || e.keyCode === 229) return;
    if (aberta) {
      const n = sugestoes.itens.length, passo = key === "ArrowDown" ? 1 : key === "ArrowUp" ? -1 : 0;
      if (passo) { e.preventDefault(); if (n) setAtiva((indice + passo + n) % n); return; }
      if ((key === "Enter" || key === "Tab") && !shiftKey && !altKey && !mod) {
        // A lista à vista ainda é a da busca anterior.
        if (n && sugestoes.estado === "loading") { e.preventDefault(); return; }
        if (n) { e.preventDefault(); escolher(sugestoes.itens[indice]!); return; }
        if (key === "Enter" && sugestoes.estado === "loading") { e.preventDefault(); return; }
      }
    }
    if ((key === "Backspace" || key === "Delete") && !mod && !altKey && el.selectionStart === el.selectionEnd) {
      // Seleciona a menção e deixa o navegador apagar: some inteira, e desfazer a traz de volta.
      const em = el.selectionStart, m = valor.mentions.find(m => key === "Delete" ? em >= m.start && em < m.end : em > m.start && em <= m.end);
      if (m) el.setSelectionRange(m.start, m.end);
      return;
    }
    if (key !== "Enter" || shiftKey || altKey || (!mod && (submitOn === "mod-enter" || noToque()))) return;
    e.preventDefault();
    void enviar();
  };

  const aoColar = (e: ClipboardEvent<HTMLTextAreaElement>) => {
    inputProps?.onPaste?.(e);
    const files = Array.from(e.clipboardData.files), texto = e.clipboardData.getData("text/plain").trim();
    if (e.defaultPrevented || !files.length || !onUpload) return;
    // O Excel manda o texto e uma foto dele: vale o texto. O Finder manda o arquivo e o nome dele: vale o arquivo.
    if (texto && texto.split(/[\r\n]+/).some(linha => !files.some(f => f.name === linha.trim()))) return;
    e.preventDefault();
    anexar(files);
  };
  const arrastar = {
    onDragOver: (e: DragEvent) => { if (comArquivos(e)) { e.preventDefault(); e.dataTransfer.dropEffect = onUpload ? "copy" : "none"; setSoltando(Boolean(onUpload)); } },
    onDragLeave: (e: DragEvent) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setSoltando(false); },
    // Sem isto, um arquivo solto aqui abriria no lugar da página, e o texto se perderia.
    onDrop: (e: DragEvent) => { if (comArquivos(e)) { e.preventDefault(); setSoltando(false); anexar(e.dataTransfer.files); } },
  };

  const destino = useMemo(() => ({ get current() { return (noToque() ? null : area.current) ?? raiz.current; } }), []);
  useGuardarFoco(raiz, destino);
  useTeclado(raiz, naConversa ? null : 8);
  const contagem = !aberta || sugestoes.estado === "loading" ? "" : sugestoes.itens.length ? t.options(sugestoes.itens.length, sugestoes.gatilho!.label) : sugestoes.estado === "error" ? t.optionsError : t.noOptions;
  useEffect(() => { if (contagem) dizer(contagem); }, [contagem]);

  const desenho = useMemo(() => {
    const partes: ReactNode[] = [];
    let ate = 0;
    for (const m of valor.mentions) { partes.push(valor.text.slice(ate, m.start), <span key={m.start}>{valor.text.slice(m.start, m.end)}</span>); ate = m.end; }
    // O espaço do fim dá altura à última linha quando ela está vazia.
    return [...partes, `${valor.text.slice(ate)} `];
  }, [valor]);
  const rolar = () => { if (area.current) espelho.current!.scrollTop = area.current.scrollTop; };
  useIsoLayoutEffect(rolar, [valor]);
  const conta = maxLength !== undefined && restam <= Math.max(20, maxLength * 0.1) ? t.counter(restam) : null;
  const porAnexo = new Map<MessageRejection["reason"], string[]>();
  for (const { file, reason } of recusados) porAnexo.set(reason, [...(porAnexo.get(reason) ?? []), file.name]);
  const redondo = juntar(toque.toque, styles.redondo);
  const parar = responding && onStop ? <button type="button" className={juntar(toque.toque, styles.redondo, styles.parar, c.stop)} aria-label={t.stop} onClick={onStop}><Quadrado /></button> : null;

  return (
    <div role="group" aria-label={t.field} tabIndex={-1} {...props} {...(forma === "glass" ? vidro.atributos : null)} ref={raiz} className={juntar(styles.raiz, forma === "glass" && vidro.barra, className)} data-appearance={forma} data-mode={mode}>
      <div className={styles.dentro} data-line={(forma === "glass" && !actions && !actionsEnd) || undefined} data-closed={encerrada ? "" : undefined} {...arrastar} onMouseDown={(e: MouseEvent) => { if ((e.target as Element).hasAttribute("data-vao")) { e.preventDefault(); area.current?.focus(); } }}>
        {(onModeChange && !encerrada) || nota ? (
          <div className={juntar(styles.modos, c.modes)}>
            {onModeChange ? (
              <div role="group" aria-label={t.mode}>
                {(["reply", "note"] as const).map(m => <button key={m} type="button" className={toque.toque} aria-pressed={m === mode} onClick={() => { if (m !== mode) onModeChange(m); }}>{t[m]}</button>)}
              </div>
            ) : <b>{t.note}</b>}
            {nota ? <span>{t.noteHint}</span> : null}
          </div>
        ) : null}
        {erro !== null || recusados.length ? (
          <div role="alert" className={juntar(styles.aviso, c.notice)}>
            <div>
              {erro !== null ? <p>{erro}</p> : null}
              {[...porAnexo].map(([razao, nomes]) => <p key={razao}>{t.rejected(razao, { maxSize: maxSize === undefined ? undefined : tamanho(maxSize), maxFiles })}: {nomes.join(", ")}</p>)}
            </div>
            {erro !== null ? <button type="button" className={juntar(toque.toque, styles.texto)} onClick={() => { void enviar(); }}>{t.retry}</button> : null}
            <button type="button" className={redondo} aria-label={t.dismiss} onClick={() => { setErro(null); setRecusados([]); }}><X {...traco} size={16} /></button>
          </div>
        ) : null}
        {encerrada ? <div className={juntar(styles.encerrada, c.closed)}>{encerrada.reason}</div> : (
          <>
            {itens.length ? <Anexos id={`${id}anexos`} itens={itens} resumo={resumo} textos={t} classe={c.attachments} classeItem={c.attachment} renderAttachment={renderAttachment as RenderAttachment<unknown> | undefined} tirar={tirar} subir={subir} /> : null}
            <div className={juntar(styles.campo, c.field)}>
              <div ref={espelho} className={styles.espelho} aria-hidden="true">{desenho}</div>
              <textarea
                rows={1} aria-label={nota ? t.note : t.field} {...inputProps} ref={prender} className={juntar(styles.area, inputProps?.className, c.input)} defaultValue={inicial.current}
                placeholder={placeholder ?? (nota ? t.notePlaceholder : t.placeholder)}
                aria-invalid={restam < 0 || undefined} aria-describedby={juntar(inputProps?.["aria-describedby"], conta !== null && `${id}conta`, itens.length > 0 && `${id}anexos`)}
                aria-autocomplete={triggers?.length ? "list" : undefined} aria-controls={aberta ? `${id}lista` : undefined} aria-activedescendant={aberta && indice >= 0 ? `${id}lista-${indice}` : undefined}
                onChange={aoDigitar} onKeyDown={aoTeclar} onPaste={aoColar}
                onSelect={e => { inputProps?.onSelect?.(e); olhar(); }}
                onBlur={e => { inputProps?.onBlur?.(e); setAlvo(null); }}
                onScroll={e => { inputProps?.onScroll?.(e); rolar(); }}
                onCompositionStart={e => { inputProps?.onCompositionStart?.(e); compondo.current = true; }}
                onCompositionEnd={e => { inputProps?.onCompositionEnd?.(e); compondo.current = false; depois.current?.(); depois.current = null; }}
              />
            </div>
          </>
        )}
        <div className={juntar(styles.barra, c.bar)} data-vao="">
          {encerrada ? null : (
            <div className={juntar(styles.acoes, c.actions)} data-vao="">
              {onUpload ? (
                <>
                  <button type="button" className={juntar(redondo, c.attach)} aria-label={t.attach} onClick={() => seletor.current!.click()}><Plus {...traco} size={18} /></button>
                  <input ref={seletor} type="file" hidden multiple={maxFiles !== 1} accept={accept} onChange={e => { if (e.target.files) anexar(e.target.files); e.target.value = ""; }} />
                </>
              ) : null}
              {actions}
            </div>
          )}
          <div className={juntar(styles.acoes, c.actionsEnd)}>
            {conta !== null && !encerrada ? <span id={`${id}conta`} className={juntar(styles.conta, c.counter)} data-over={restam < 0 || undefined}>{conta}</span> : null}
            {encerrada && onModeChange ? <button type="button" className={juntar(toque.toque, styles.texto, styles.anotar)} aria-label={t.note} onClick={() => onModeChange("note")}><NotebookPen {...traco} size={18} /><span>{t.note}</span></button> : null}
            {parar}
            {encerrada ? (
              encerrada.actionLabel ? <button type="button" className={juntar(toque.toque, styles.texto, styles.forte)} onClick={encerrada.onAction}>{encerrada.actionLabel}</button> : null
            ) : (
              <>
                {actionsEnd}
                {onVoice ? <button type="button" className={juntar(redondo, c.voice)} aria-label={t.voice} onClick={onVoice}><Mic {...traco} size={18} /></button> : null}
                {/* O clique não tira o cursor do texto nem fecha o teclado do celular. */}
                <button type="button" className={juntar(redondo, styles.enviar, c.send)} aria-label={enviando ? t.sending : nota ? t.saveNote : t.send} aria-disabled={motivo !== null || undefined} aria-describedby={motivo && !enviando ? `${id}motivo` : undefined} data-state={enviando ? "sending" : motivo === null ? "on" : "off"} onMouseDown={e => e.preventDefault()} onClick={() => { void enviar(); }}>
                  <span>{sendIcon ?? <ArrowUp {...traco} size={18} />}</span>
                  {enviando ? <MarcaSituacao status="running" /> : null}
                </button>
                <span id={`${id}motivo`} hidden>{motivo}</span>
              </>
            )}
          </div>
        </div>
        {soltando ? <div className={styles.soltar} aria-hidden="true">{t.dropFiles}</div> : null}
      </div>
      {aberta && !encerrada ? <Sugestoes {...sugestoes} id={`${id}lista`} ativa={indice} raiz={raiz} textos={t} classes={{ list: c.list, option: c.option }} renderOption={renderOption} aoApontar={setAtiva} aoEscolher={escolher} /> : null}
      {tentou && motivo && !encerrada ? <p data-weight="thin" className={juntar(vidro.classe, styles.dica)} aria-hidden="true">{motivo}</p> : null}
      <div role="status" className={leitor.srOnly}>{fala}</div>
    </div>
  );
});

/**
 * A entrada de mensagem de uma conversa: texto que cresce, anexos, menções, comandos, enviar e parar.
 * Fica parada enquanto as propriedades não mudam: guarde `triggers`, `labels` e funções fora do render.
 */
export const MessageInput = memo(Entrada) as unknown as (<R = unknown>(props: MessageInputProps<R> & RefAttributes<HTMLDivElement>) => ReactElement | null) & { displayName?: string };
MessageInput.displayName = "MessageInput";
