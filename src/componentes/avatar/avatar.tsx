"use client";

import { User } from "lucide-react";
import { useRef, useState, type HTMLAttributes } from "react";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";
import { PingaImage } from "../../lib/pinga-provider";
import { juntar } from "../../pecas/aparencia";
import { traco } from "../../pecas/icone";
import { letrasDe } from "../../pecas/letras";
import sinal from "../../pecas/sinal.module.css";
import styles from "./avatar.module.css";

export type AvatarStatus = "online" | "away" | "offline";
export interface AvatarProps extends HTMLAttributes<HTMLSpanElement> {
  name: string;
  src?: string | null;
  /** Outros tamanhos da mesma foto. Com ele, a foto é um `<img>` comum. */
  srcSet?: string;
  size?: "sm" | "md" | "lg" | "xl";
  /** Presença: online é um ponto cheio, away pela metade, offline vazado. */
  status?: AvatarStatus;
  /** Como dizer cada presença. */
  labels?: Partial<Record<AvatarStatus, string>>;
}

const medidas = { sm: 28, md: 36, lg: 48, xl: 64 };
const presencas = { online: ["online", "cheia"], away: ["ausente", "meia"], offline: ["offline", "vazada"] } as const;
const ligacoes = /^(da|de|do|das|dos|e)$/;

/** A primeira letra do primeiro e do último nome. Sem letra nenhuma, vazio. */
function sigla(nome: string) {
  const nomes = nome.normalize("NFC").split(/\s+/).filter(parte => /^\p{L}/u.test(parte) && !ligacoes.test(parte));
  return [nomes[0], nomes.length > 1 ? nomes.at(-1) : undefined].map(parte => (parte ? letrasDe(parte)[0]!.toLocaleUpperCase("pt-BR") : "")).join("");
}

export function Avatar({ name, src, srcSet, size = "md", status, labels, className, "aria-label": rotulo, ...props }: AvatarProps) {
  const foto = useRef<HTMLImageElement>(null);
  const [lida, setLida] = useState<{ src: string; ok: boolean }>();
  const estado = lida?.src === src ? lida : undefined, letras = sigla(name), px = medidas[size];
  // A foto pode ter chegado antes do JavaScript, e aí o load já passou.
  useIsoLayoutEffect(() => { if (src && foto.current?.complete) setLida({ src, ok: foto.current.naturalWidth > 0 }); }, [src]);
  const imagem = { ref: foto, className: styles.foto, src: src!, alt: "", width: px, height: px, "data-pronta": estado?.ok ? "" : undefined, onLoad: () => setLida({ src: src!, ok: true }), onError: () => setLida({ src: src!, ok: false }) };
  return (
    <span role="img" aria-label={rotulo ?? (status ? `${name}, ${labels?.[status] ?? presencas[status][0]}` : name)} {...props} className={juntar(styles.avatar, className)} data-size={size}>
      <span className={styles.fallback} data-off={estado?.ok ? "" : undefined} aria-hidden="true">{letras || <User {...traco} />}</span>
      {src && estado?.ok !== false ? srcSet ? <img {...imagem} srcSet={srcSet} sizes={`${px}px`} decoding="async" /> : <PingaImage {...imagem} /> : null}
      {status ? <i className={`${sinal.sinal} ${styles.status}`} data-forma={presencas[status][1]} data-status={status} aria-hidden="true" /> : null}
    </span>
  );
}
