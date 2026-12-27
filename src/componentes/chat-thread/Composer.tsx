"use client";

import { ArrowUp, File as Folha, Paperclip, X } from "lucide-react";
import { forwardRef, useId, useImperativeHandle, useRef, useState, type ClipboardEvent, type DragEvent, type KeyboardEvent } from "react";
import { juntar } from "../../pecas/aparencia";
import { traco } from "../../pecas/icone";
import toque from "../../pecas/toque.module.css";
import styles from "./chat-thread.module.css";
import { formatBytes, padrao, type ChatComposerLabels, type ChatDraft } from "./tipos";

export interface ChatComposerProps {
  onSend: (draft: ChatDraft) => void;
  placeholder?: string;
  allowAttachments?: boolean;
  /** Como no `<input type="file">`: ".pdf,image/*". */
  accept?: string;
  disabled?: boolean;
  labels?: ChatComposerLabels;
  className?: string;
}
export interface ChatComposerHandle { focus: () => void }

export const ChatComposer = forwardRef<ChatComposerHandle, ChatComposerProps>(function ChatComposer({ onSend, placeholder = "Mensagem", allowAttachments = true, accept, disabled = false, labels, className }, ref) {
  const id = useId(), t = { ...padrao, ...labels }, campo = useRef<HTMLTextAreaElement>(null), seletor = useRef<HTMLInputElement>(null), anexar = useRef<HTMLButtonElement>(null), [texto, setTexto] = useState(""), [arquivos, setArquivos] = useState<{ id: string; file: File }[]>([]), [soltando, setSoltando] = useState(false), serie = useRef(0);
  useImperativeHandle(ref, () => ({ focus: () => campo.current?.focus() }), []);
  const pode = !disabled && (texto.trim() !== "" || arquivos.length > 0);
  const juntarArquivos = (files: Iterable<File>) => { const novos = [...files].map(file => ({ id: `${id}${serie.current++}`, file })); if (novos.length) setArquivos(a => [...a, ...novos]); };
  const enviar = () => {
    if (!pode) return;
    onSend({ text: texto.trim(), files: arquivos.map(a => a.file) });
    setTexto("");
    setArquivos([]);
    campo.current?.focus();
  };
  const teclar = (event: KeyboardEvent) => {
    // No toque, Enter quebra a linha: quem envia é o botão. 229: no Safari, o Enter que só confirma um caractere.
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing || event.keyCode === 229) return;
    if (window.matchMedia?.("(pointer: coarse)").matches && !event.ctrlKey && !event.metaKey) return;
    event.preventDefault();
    enviar();
  };
  const comArquivos = (event: DragEvent) => allowAttachments && !disabled && event.dataTransfer.types.includes("Files");
  return (
    <div
      className={juntar(styles.composer, className)} data-solta={soltando || undefined} data-off={disabled || undefined}
      onDragOver={event => { if (comArquivos(event)) { event.preventDefault(); setSoltando(true); } }} onDragLeave={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setSoltando(false); }}
      onDrop={event => { if (!comArquivos(event)) return; event.preventDefault(); setSoltando(false); juntarArquivos(event.dataTransfer.files); }}
    >
      {arquivos.length ? (
        <ul className={styles.arquivos} aria-label={t.attachments}>
          {arquivos.map(({ id: chave, file }, i) => (
            <li key={chave}><Folha {...traco} size={14} /><span>{file.name}</span><small>{formatBytes(file.size)}</small>
              <button type="button" aria-label={t.removeFile(file.name)} onClick={event => { const proximo = event.currentTarget.closest("ul")!.querySelectorAll<HTMLElement>("button")[i + 1]; setArquivos(a => a.filter(o => o.id !== chave)); (proximo ?? campo.current)?.focus(); }}><X {...traco} size={14} /></button>
            </li>
          ))}
        </ul>
      ) : null}
      <div className={styles.entrada}>
        {allowAttachments ? <>
          <button ref={anexar} type="button" className={`${toque.toque} ${styles.redondo}`} aria-label={t.attach} disabled={disabled} onClick={() => seletor.current!.click()}><Paperclip {...traco} size={18} /></button>
          <input ref={seletor} type="file" multiple hidden accept={accept} onChange={event => { juntarArquivos(event.target.files ?? []); event.target.value = ""; campo.current?.focus(); }} />
        </> : null}
        {/* A cópia do texto dá a altura; o campo fica por cima dela. */}
        <div className={styles.campo} data-texto={`${texto}\u200b`}>
          <textarea ref={campo} rows={1} value={texto} disabled={disabled} placeholder={placeholder} aria-label={placeholder} enterKeyHint="send" onChange={event => setTexto(event.target.value)} onKeyDown={teclar}
            onPaste={(event: ClipboardEvent) => { if (allowAttachments && event.clipboardData.files.length && !event.clipboardData.getData("text/plain")) { event.preventDefault(); juntarArquivos(event.clipboardData.files); } }} />
        </div>
        <button type="button" className={`${toque.toque} ${styles.redondo} ${styles.enviar}`} aria-label={t.send} aria-disabled={!pode || undefined} onClick={enviar}><ArrowUp {...traco} size={18} /></button>
      </div>
    </div>
  );
});
