"use client";

import { memo, useContext, useEffect, useMemo, useRef } from "react";
import { juntar } from "../../pecas/aparencia";
import { CopyButton } from "../copy-button/CopyButton";
import { OpcoesContexto } from "./opcoes";
import { partir, pintar } from "./realce";
import styles from "./streaming-response.module.css";

const Pedaco = memo(function Pedaco({ texto, ponta }: { texto: string; ponta: boolean }) { return <span className={styles.pedaco} data-ponta={ponta || undefined}>{texto}</span>; });

export const Codigo = memo(function Codigo({ codigo, lingua, aberto }: { codigo: string; lingua: string; aberto: boolean }) {
  const { textos, classes, renderCode } = useContext(OpcoesContexto), alvo = useRef<HTMLElement>(null);
  const pedacos = useMemo(() => partir(aberto ? codigo.replace(/\n$/, "") : codigo), [codigo, aberto]), deFora = renderCode?.({ code: codigo, language: lingua, open: aberto }), nosso = deFora === undefined;
  useEffect(() => { if (!aberto && nosso && alvo.current) return pintar(alvo.current, codigo, lingua); }, [codigo, lingua, aberto, nosso]);
  if (!nosso) return <>{deFora}</>;
  return (
    <figure className={juntar(styles.codigo, classes.code)}>
      <figcaption className={styles.cabeca}>
        <span>{lingua || textos.code}</span>
        {aberto ? null : <CopyButton text={codigo} size="sm" aria-label={textos.copy} copiedLabel={textos.copied} className={styles.copiar} />}
      </figcaption>
      <pre className={styles.pre} tabIndex={0} role="region" aria-label={lingua ? `${textos.code}: ${lingua}` : textos.code}>
        <code ref={alvo}>{pedacos.map((p, i) => <Pedaco key={i} texto={p} ponta={aberto && i === pedacos.length - 1} />)}</code>
      </pre>
    </figure>
  );
});
