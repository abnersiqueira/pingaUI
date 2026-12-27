"use client";

import { ArrowUp, Check, CircleAlert, File as Folha, FileImage, FileText, RotateCw, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type DragEvent } from "react";
import { useEvento } from "../../ganchos/useEvento";
import { useGuardarFoco } from "../../ganchos/useGuardarFoco";
import { juntar } from "../../pecas/aparencia";
import { mensagemDaFalha } from "../../pecas/falha";
import fechar from "../../pecas/fechar.module.css";
import { traco } from "../../pecas/icone";
import leitor from "../../pecas/so-leitor.module.css";
import toque from "../../pecas/toque.module.css";
import { Vao } from "../../pecas/Vao";
import styles from "./file-dropzone.module.css";

export type FileDropzoneStatus = "uploading" | "uploaded" | "failed";
export type FileDropzoneItem = {
  id: string;
  name: string;
  /** Em bytes. */
  size: number;
  status?: FileDropzoneStatus;
  /** De 0 a 100, no envio. */
  progress?: number;
  error?: string;
  /** Com `false`, um envio que falhou não oferece tentar de novo. */
  retryable?: boolean;
  file?: File;
  /** Endereço de uma miniatura. */
  preview?: string;
};
export type FileDropzoneUpload = (item: FileDropzoneItem, options: { onProgress: (percent: number) => void; signal: AbortSignal }) => Promise<void>;
export type FileDropzoneProps = {
  accept?: string;
  multiple?: boolean;
  maxFiles?: number;
  /** Os arquivos na lista, a cada mudança. */
  onFilesChange?: (files: File[]) => void;
  label?: string;
  description?: string;
  defaultItems?: FileDropzoneItem[];
  /** Envia um arquivo. Uma promessa rejeitada marca a falha, com a mensagem do erro. */
  onUpload?: FileDropzoneUpload;
  /** Em bytes, por arquivo. */
  maxSize?: number;
  listPlacement?: "below" | "inside";
  /** Linha de baixo. O padrão diz os limites. */
  note?: string;
  /** O título enquanto um arquivo está em cima da área. */
  dropLabel?: string;
  /** Com esta quantidade de arquivos, a área encolhe para dar lugar à lista. */
  compactAt?: number;
};

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const medidas = ["KB", "MB", "GB", "TB"];
  let n = bytes / 1024, i = 0;
  // 1.023,7 KB já se lê como 1 MB.
  while (Math.round(n) >= 1024 && i < medidas.length - 1) { n /= 1024; i++; }
  return `${n.toLocaleString("pt-BR", { maximumFractionDigits: i && n < 100 ? 1 : 0 })} ${medidas[i]}`;
}

/** A mesma regra do `accept` do navegador, que não vale para o que é arrastado. */
const aceito = (file: File, accept?: string) => !accept?.trim() || accept.split(",").map(a => a.trim().toLowerCase()).filter(Boolean).some(a =>
  a.startsWith(".") ? file.name.toLowerCase().endsWith(a) : a.endsWith("/*") ? file.type.toLowerCase().startsWith(a.slice(0, -1)) : file.type.toLowerCase() === a);
const comArquivos = (event: DragEvent) => Array.from(event.dataTransfer?.types ?? []).includes("Files");
let conta = 0;

export function FileDropzone({ accept, multiple = true, maxFiles = 5, onFilesChange, label = "Adicionar arquivos", description = "Solte os arquivos aqui ou escolha no dispositivo", defaultItems = [], onUpload, maxSize, listPlacement = "below", note, dropLabel = "Solte para adicionar", compactAt }: FileDropzoneProps) {
  const id = useId(), raiz = useRef<HTMLDivElement>(null), seletor = useRef<HTMLInputElement>(null), botao = useRef<HTMLButtonElement>(null), envios = useRef(new Map<string, AbortController>()), dentro = useRef(0);
  const [itens, setItens] = useState(defaultItems), vivos = useRef(itens), [sobre, setSobre] = useState(false), [erro, setErro] = useState(""), [aviso, setAviso] = useState("");
  const limite = multiple ? maxFiles : 1;

  const gravar = (novos: FileDropzoneItem[], mudouLista = false) => { vivos.current = novos; setItens(novos); if (mudouLista) onFilesChange?.(novos.flatMap(i => i.file ?? [])); };
  const mexer = (qual: string, com: Partial<FileDropzoneItem>) => gravar(vivos.current.map(i => i.id === qual ? { ...i, ...com } : i));
  const enviar = useEvento(async (item: FileDropzoneItem) => {
    if (!onUpload) return;
    const pedido = new AbortController();
    envios.current.set(item.id, pedido);
    mexer(item.id, { status: "uploading", progress: 0, error: undefined });
    try {
      await onUpload(item, { signal: pedido.signal, onProgress: p => { if (!pedido.signal.aborted) mexer(item.id, { progress: Math.min(100, Math.max(0, Math.round(p) || 0)) }); } });
      if (pedido.signal.aborted) return;
      mexer(item.id, { status: "uploaded", progress: 100 });
      setAviso(`${item.name} enviado`);
    } catch (e) {
      if (pedido.signal.aborted) return;
      const error = mensagemDaFalha(e, "");
      mexer(item.id, { status: "failed", error });
      setAviso(`O envio de ${item.name} falhou${error ? `: ${error}` : ""}`);
    } finally {
      if (envios.current.get(item.id) === pedido) envios.current.delete(item.id);
    }
  });
  useEffect(() => { const todos = envios.current; return () => { for (const pedido of todos.values()) pedido.abort(); }; }, []);

  const receber = (lista: FileList | File[]) => {
    const files = Array.from(lista), bons = files.filter(f => aceito(f, accept)), cabem = bons.filter(f => maxSize === undefined || f.size <= maxSize), vagas = Math.max(0, limite - vivos.current.length), entram = cabem.slice(0, vagas);
    const motivos = [
      bons.length < files.length && `Alguns arquivos não entraram porque o tipo não é aceito.`,
      cabem.length < bons.length && `Cada arquivo pode ter até ${formatFileSize(maxSize!)}.`,
      entram.length < cabem.length && (limite === 1 ? "Você pode adicionar 1 arquivo." : `Você pode adicionar até ${limite} arquivos.`),
    ].filter(Boolean);
    setErro(motivos.join(" "));
    if (!entram.length) return;
    const novos = entram.map((file): FileDropzoneItem => ({ id: `arquivo-${++conta}`, name: file.name, size: file.size, file, status: onUpload ? "uploading" : undefined, progress: 0 }));
    gravar([...vivos.current, ...novos], true);
    setAviso(novos.length === 1 ? "1 arquivo adicionado" : `${novos.length} arquivos adicionados`);
    for (const item of novos) void enviar(item);
  };
  const tirar = (item: FileDropzoneItem) => {
    envios.current.get(item.id)?.abort();
    envios.current.delete(item.id);
    setErro("");
    setAviso(`${item.name} removido`);
    gravar(vivos.current.filter(i => i.id !== item.id), true);
  };
  useGuardarFoco(raiz, botao);

  // A área tem filhos, e entrar em um deles é sair do outro: conta quantos ainda valem.
  const arrastar = {
    onDragEnter: (event: DragEvent) => { if (comArquivos(event)) { event.preventDefault(); dentro.current++; setSobre(true); } },
    onDragOver: (event: DragEvent) => { if (comArquivos(event)) { event.preventDefault(); event.dataTransfer.dropEffect = "copy"; } },
    onDragLeave: () => { if (--dentro.current <= 0) { dentro.current = 0; setSobre(false); } },
    onDrop: (event: DragEvent) => { dentro.current = 0; setSobre(false); if (comArquivos(event)) { event.preventDefault(); receber(event.dataTransfer.files); } },
  };
  const compacta = compactAt !== undefined && itens.length >= compactAt;
  const regras = note ?? [accept && `Aceitos: ${accept.split(",").map(a => a.trim()).join(", ")}`, maxSize !== undefined && `Até ${formatFileSize(maxSize)} cada`, limite > 1 && !accept && maxSize === undefined && `Até ${limite} arquivos`].filter(Boolean).join(" · ");
  const lista = itens.length ? (
    <ul className={styles.lista} aria-label="Arquivos">
      {itens.map(item => {
        const imagem = /\.(png|jpe?g|gif|webp|avif|svg|heic)$/i.test(item.name) || item.file?.type.startsWith("image/"), Icone = imagem ? FileImage : /\.\w+$/.test(item.name) ? FileText : Folha, progresso = Math.round(item.progress ?? 0);
        return (
          <li key={item.id} className={styles.item} data-status={item.status}>
            <span className={styles.figura} aria-hidden="true">{item.preview ? <img src={item.preview} alt="" /> : <Icone {...traco} size={20} />}</span>
            <span className={styles.texto}>
              <span className={styles.nome} title={item.name}>{item.name}</span>
              <span className={styles.estado}>
                {formatFileSize(item.size)}
                {item.status ? <span aria-hidden="true">·</span> : null}
                {item.status === "uploading" ? `Enviando ${progresso}%` : item.status === "uploaded" ? <><Check {...traco} size={14} className={styles.bom} />Enviado</> : item.status === "failed" ? <span className={styles.ruim} title={item.error}><CircleAlert {...traco} size={14} />{item.error ? `Falhou: ${item.error}` : "O envio falhou"}</span> : null}
              </span>
              {item.status === "uploading" ? <span className={styles.barra} role="progressbar" aria-label={`Enviando ${item.name}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={progresso}><span style={{ transform: `scaleX(${progresso / 100})` }} /></span> : null}
            </span>
            {item.status === "failed" && item.retryable !== false && onUpload ? <button type="button" className={juntar(styles.denovo, toque.toque)} aria-label={`Tentar de novo: ${item.name}`} onClick={() => void enviar(item)}><RotateCw {...traco} size={14} />Tentar de novo</button> : null}
            <button type="button" className={juntar(fechar.fechar, toque.toque, styles.tirar)} aria-label={`Remover ${item.name}`} title="Remover" onClick={() => tirar(item)}><X {...traco} size={16} /></button>
          </li>
        );
      })}
    </ul>
  ) : null;
  return (
    <div ref={raiz} className={styles.raiz} data-compacta={compacta || undefined} data-sobre={sobre || undefined} {...arrastar}>
      <div className={styles.area}>
        <button ref={botao} type="button" className={styles.botao} aria-describedby={[description && `${id}-ajuda`, regras && !compacta && `${id}-regras`].filter(Boolean).join(" ") || undefined} onClick={() => seletor.current?.click()}>
          <span className={styles.folhas} aria-hidden="true"><i /><i /><i><ArrowUp {...traco} size={14} /></i></span>
          <strong>{sobre ? dropLabel : label}</strong>
          {description ? <span id={`${id}-ajuda`} className={styles.ajuda}>{description}</span> : null}
          {regras && !compacta ? <small id={`${id}-regras`}>{regras}</small> : null}
        </button>
        {listPlacement === "inside" ? lista : null}
      </div>
      {/* Zerado depois de cada uso: escolher de novo o mesmo arquivo também conta. */}
      <input ref={seletor} className={leitor.srOnly} type="file" accept={accept} multiple={multiple && limite > 1} tabIndex={-1} aria-hidden="true" onChange={event => { const { files } = event.target; if (files?.length) receber([...files]); event.target.value = ""; }} />
      <Vao open={Boolean(erro)}><div className={styles.erro} role="alert"><CircleAlert {...traco} size={16} />{erro}</div></Vao>
      {listPlacement === "below" ? lista : null}
      <span className={leitor.srOnly} role="status" aria-live="polite">{aviso}</span>
    </div>
  );
}
