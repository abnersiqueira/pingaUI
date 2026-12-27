import { useEffect, useRef, useState } from "react";
import { useEvento } from "../../ganchos/useEvento";

export interface MessageAttachment<R = unknown> {
  id: string;
  name: string;
  /** Em bytes. Não existe nos anexos que vieram do rascunho. */
  size?: number;
  status: "uploading" | "ready" | "error";
  /** De 0 a 1. */
  progress: number;
  /** Endereço local da imagem, para a miniatura. */
  preview?: string;
  /** O que `onUpload` devolveu. */
  ref?: R;
}
export interface MessageRejection { file: File; reason: "type" | "size" | "count" }

interface Opcoes<R> {
  iniciais?: { id: string; name: string; ref: R }[];
  onUpload?: (file: File, options: { onProgress: (fraction: number) => void; signal: AbortSignal }) => Promise<R>;
  accept?: string;
  maxSize?: number;
  maxFiles?: number;
  onReject?: (files: MessageRejection[]) => void;
  /** Entrou ou saiu um anexo pronto. */
  aoMudar: () => void;
  aoFalhar: (name: string) => void;
}

let serie = 0;

function aceito({ name, type }: File, accept?: string) {
  const tipos = accept?.toLowerCase().split(",").map(t => t.trim()).filter(Boolean);
  if (!tipos?.length) return true;
  const nome = name.toLowerCase(), tipo = type.toLowerCase();
  return tipos.some(t => t.startsWith(".") ? nome.endsWith(t) : t.endsWith("/*") ? tipo.startsWith(t.slice(0, -1)) : tipo === t);
}

export function useAnexos<R>({ iniciais = [], onUpload, accept, maxSize, maxFiles = Infinity, onReject, aoMudar, aoFalhar }: Opcoes<R>) {
  const [itens, setItens] = useState(() => iniciais.map((a): MessageAttachment<R> => ({ ...a, status: "ready", progress: 1 })));
  const [recusados, setRecusados] = useState<MessageRejection[]>([]);
  // O valor de agora, para os retornos do envio, que chegam fora de um render.
  const atual = useRef(itens), envios = useRef(new Map<string, { file: File; parar?: AbortController }>());
  const gravar = (novos: MessageAttachment<R>[]) => { atual.current = novos; setItens(novos); };
  const mudar = (id: string, parte: Partial<MessageAttachment<R>>) => gravar(atual.current.map(a => a.id === id ? { ...a, ...parte } : a));

  const subir = useEvento(async (id: string) => {
    const envio = envios.current.get(id)!, parar = envio.parar = new AbortController(), { signal } = parar;
    mudar(id, { status: "uploading", progress: 0 });
    try {
      const ref = await onUpload!(envio.file, {
        signal,
        onProgress: fracao => {
          // De ponto em ponto percentual: há navegador que avisa centenas de vezes por segundo.
          const progress = Math.round(Math.min(1, Math.max(0, fracao)) * 100) / 100;
          if (!signal.aborted && progress !== atual.current.find(a => a.id === id)?.progress) mudar(id, { progress });
        },
      });
      if (signal.aborted) return;
      mudar(id, { status: "ready", progress: 1, ref });
      aoMudar();
    } catch {
      if (signal.aborted) return;
      mudar(id, { status: "error" });
      aoFalhar(envio.file.name);
    }
  });

  const anexar = useEvento((files: Iterable<File>) => {
    if (!onUpload) return;
    const ruins: MessageRejection[] = [], bons: MessageAttachment<R>[] = [];
    for (const file of files) {
      const reason = !aceito(file, accept) ? "type" : maxSize !== undefined && file.size > maxSize ? "size" : atual.current.length + bons.length >= maxFiles ? "count" : null;
      if (reason) { ruins.push({ file, reason }); continue; }
      const id = `${Date.now().toString(36)}-${++serie}`;
      envios.current.set(id, { file });
      bons.push({ id, name: file.name, size: file.size, status: "uploading", progress: 0, preview: file.type.startsWith("image/") ? URL.createObjectURL?.(file) : undefined });
    }
    setRecusados(ruins);
    if (ruins.length) onReject?.(ruins);
    gravar([...atual.current, ...bons]);
    for (const { id } of bons) void subir(id);
  });

  const largar = (a: MessageAttachment<R>) => {
    envios.current.get(a.id)?.parar?.abort();
    envios.current.delete(a.id);
    if (a.preview) URL.revokeObjectURL(a.preview);
  };
  const tirar = useEvento((ids: string[]) => {
    const saem = atual.current.filter(a => ids.includes(a.id));
    saem.forEach(largar);
    gravar(atual.current.filter(a => !ids.includes(a.id)));
    if (saem.some(a => a.status === "ready")) aoMudar();
  });

  // Ao trocar de conversa, nada continua subindo. Num <Activity> que volta, o que parou aparece como falha, com "Tentar de novo".
  useEffect(() => () => {
    for (const { parar } of envios.current.values()) parar?.abort();
    for (const { preview } of atual.current) if (preview) URL.revokeObjectURL(preview);
    if (atual.current.length) gravar(atual.current.map(a => ({ ...a, preview: undefined, status: a.status === "uploading" ? "error" : a.status })));
  }, []);

  const prontos = () => atual.current.flatMap(a => a.status === "ready" ? [{ id: a.id, name: a.name, ref: a.ref as R }] : []);
  return { itens, atual, prontos, anexar, tirar, subir, recusados, setRecusados };
}
