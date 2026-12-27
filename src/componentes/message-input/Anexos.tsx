"use client";

import { RotateCw, X } from "lucide-react";
import { memo, type ReactNode } from "react";
import { MarcaSituacao } from "../../ia/MarcaSituacao";
import { juntar } from "../../pecas/aparencia";
import { traco } from "../../pecas/icone";
import toque from "../../pecas/toque.module.css";
import { fileExtension } from "../file-type/familias";
import { tamanho, type MessageInputLabels } from "./textos";
import type { MessageAttachment } from "./useAnexos";
import styles from "./message-input.module.css";

export type RenderAttachment<R> = (attachment: MessageAttachment<R>, actions: { remove: () => void; retry: () => void }) => ReactNode;

interface AnexosProps {
  id: string;
  itens: MessageAttachment[];
  resumo: string;
  textos: MessageInputLabels;
  classe?: string;
  classeItem?: string;
  renderAttachment?: RenderAttachment<unknown>;
  tirar: (ids: string[]) => void;
  subir: (id: string) => void;
}

/** Fora do caminho da digitação: só redesenha quando um anexo muda. */
export const Anexos = memo(function Anexos({ id, itens, resumo, textos: t, classe, classeItem, renderAttachment, tirar, subir }: AnexosProps) {
  return (
    <div className={juntar(styles.anexos, classe)}>
      <p id={id} data-error={itens.some(a => a.status === "error") || undefined}>{resumo}</p>
      <ul role="list" aria-label={t.attachments}>
        {itens.map(a => {
          const remove = () => tirar([a.id]), retry = () => subir(a.id), falhou = a.status === "error", sobe = a.status === "uploading";
          const porcento = Math.round(a.progress * 100);
          return (
            <li key={a.id} className={juntar(styles.anexo, classeItem)} data-status={a.status} data-custom={renderAttachment ? "" : undefined}>
              {renderAttachment ? renderAttachment(a, { remove, retry }) : (
                <>
                  <span className={styles.tipo} aria-hidden="true">{falhou ? <MarcaSituacao status="error" /> : a.preview ? <img src={a.preview} alt="" /> : fileExtension(a.name).slice(0, 4).toUpperCase()}</span>
                  <span className={styles.nome}>
                    <b>{a.name}</b>
                    <small>{falhou ? t.uploadFailed : sobe ? `${porcento}%` : a.size === undefined ? null : tamanho(a.size)}</small>
                  </span>
                  {falhou ? <button type="button" className={juntar(toque.toque, styles.redondo)} aria-label={`${t.retry}: ${a.name}`} onClick={retry}><RotateCw {...traco} size={16} /></button> : null}
                  <button type="button" className={juntar(toque.toque, styles.redondo)} aria-label={`${t.remove} ${a.name}`} onClick={remove}><X {...traco} size={16} /></button>
                  {sobe ? <span className={styles.progresso} role="progressbar" aria-label={a.name} aria-valuenow={porcento} aria-valuemin={0} aria-valuemax={100}><i style={{ transform: `scaleX(${a.progress})` }} /></span> : null}
                </>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
});
