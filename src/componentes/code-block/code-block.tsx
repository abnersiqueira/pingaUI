"use client";

import { ChevronDown, FileCode } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { traco } from "../../pecas/icone";
import { CopyButton } from "../copy-button/CopyButton";
import { partir, pintar } from "../streaming-response/realce";
import styles from "./code-block.module.css";

export interface CodeBlockProps {
  code: string;
  filename?: string;
  language?: string;
  /** Acima disto, o código começa recolhido, com um botão para ver o resto. */
  maxLines?: number;
}

export function CodeBlock({ code, filename, language = "tsx", maxLines }: CodeBlockProps) {
  const id = useId(), alvo = useRef<HTMLElement>(null), [aberto, setAberto] = useState(false);
  const pedacos = useMemo(() => partir(code), [code]), linhas = code.split("\n").length, recolhe = maxLines !== undefined && linhas > maxLines;
  useEffect(() => { if (alvo.current) return pintar(alvo.current, code, language); }, [code, language]);
  return (
    <section className={styles.raiz} aria-label={filename ? `Código-fonte de ${filename}` : `Código-fonte em ${language}`}>
      <header className={styles.topo}>
        <FileCode {...traco} size={16} />
        <span className={styles.nome}>{filename ?? "Código-fonte"}</span>
        <span className={styles.lingua}>{language}</span>
        <CopyButton text={code} size="sm" variant="secondary" aria-label="Copiar código" className={styles.copiar} />
      </header>
      <pre id={id} className={styles.pre} tabIndex={0} role="region" aria-label="Código-fonte selecionável" data-recolhe={recolhe && !aberto ? "" : undefined} style={recolhe && !aberto ? { maxHeight: `calc(${maxLines} * 1.7em + 14px)` } : undefined}>
        <code ref={alvo}>{pedacos.map((p, i) => <span key={i} className={styles.pedaco}>{p}</span>)}</code>
      </pre>
      {recolhe ? <button type="button" className={styles.mais} aria-expanded={aberto} aria-controls={id} onClick={() => setAberto(!aberto)}>{aberto ? "Mostrar menos linhas" : `Mostrar todas as ${linhas.toLocaleString("pt-BR")} linhas`}<ChevronDown {...traco} size={16} /></button> : null}
    </section>
  );
}
