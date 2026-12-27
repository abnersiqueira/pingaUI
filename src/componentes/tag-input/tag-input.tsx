"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { useValor } from "../../ganchos/useValor";
import { juntar } from "../../pecas/aparencia";
import { semAcento } from "../../pecas/busca";
import { Casca, descrito } from "../../pecas/Campo";
import campo from "../../pecas/campo.module.css";
import { traco } from "../../pecas/icone";
import leitor from "../../pecas/so-leitor.module.css";
import styles from "./tag-input.module.css";

export interface TagInputProps {
  label: string;
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  placeholder?: string;
  description?: string;
  id?: string;
}

const nenhuma: string[] = [];

export function TagInput({ label, value, defaultValue = nenhuma, onValueChange, placeholder = "Adicionar etiqueta", description, id }: TagInputProps) {
  const auto = useId(), meu = id ?? auto, digita = useRef<HTMLInputElement>(null), [etiquetas, mudar] = useValor(value, defaultValue, onValueChange);
  // `armada`: o primeiro Backspace marca a última, e o segundo a tira.
  const [texto, setTexto] = useState(""), [armada, setArmada] = useState(false), [repetida, setRepetida] = useState<string | null>(null), [aviso, setAviso] = useState("");
  useEffect(() => {
    if (repetida === null) return;
    const t = setTimeout(() => setRepetida(null), 1200);
    return () => clearTimeout(t);
  }, [repetida]);

  /** Junta o que é novo. Sobra no campo o que já existia, quando era só isso. */
  const juntarNovas = (bruto: string) => {
    const novas: string[] = [];
    let ja: string | undefined;
    for (const parte of bruto.split(/[,;\n\t]/)) {
      const nome = parte.trim().replace(/\s+/g, " ");
      if (!nome) continue;
      const igual = [...etiquetas, ...novas].find(e => semAcento(e) === semAcento(nome));
      if (igual === undefined) novas.push(nome); else ja = igual;
    }
    if (ja !== undefined) { setRepetida(ja); setAviso(`${ja} já foi adicionada`); }
    if (!novas.length) return ja === undefined;
    mudar([...etiquetas, ...novas]);
    if (ja === undefined) setAviso(novas.length === 1 ? `${novas[0]} adicionada` : `${novas.length} etiquetas adicionadas`);
    return true;
  };
  const tirar = (nome: string) => { mudar(etiquetas.filter(e => e !== nome)); setAviso(`${nome} removida`); setArmada(false); digita.current?.focus(); };
  const teclar = (event: KeyboardEvent) => {
    if (event.nativeEvent.isComposing) return;
    const { key } = event;
    if (key === "Enter" || key === ",") {
      // Vazio, o Enter ainda envia o formulário.
      if (key === "Enter" && !texto.trim()) return;
      event.preventDefault();
      if (juntarNovas(texto)) setTexto("");
    } else if (key === "Backspace" && !texto && etiquetas.length) {
      if (armada) tirar(etiquetas.at(-1)!); else { setArmada(true); setAviso(`${etiquetas.at(-1)} marcada. Apague de novo para remover.`); }
      return;
    }
    setArmada(false);
  };
  return (
    <Casca id={meu} label={label} help={description}>
      <div className={juntar(campo.input, styles.caixa)} onMouseDown={event => { if (event.target === event.currentTarget) { event.preventDefault(); digita.current?.focus(); } }}>
        {etiquetas.map((nome, i) => (
          <span key={nome} className={styles.etiqueta} data-tag={nome} data-duplicate={nome === repetida || undefined} data-armada={(armada && i === etiquetas.length - 1) || undefined}>
            <span>{nome}</span><button type="button" aria-label={`Remover ${nome}`} onClick={() => tirar(nome)}><X {...traco} size={14} /></button>
          </span>
        ))}
        <input
          ref={digita} id={meu} type="text" className={styles.digita} autoComplete="off" value={texto} placeholder={etiquetas.length ? undefined : placeholder} aria-describedby={descrito(meu, { help: description })} onKeyDown={teclar}
          // No teclado do celular, a vírgula chega como texto, sem tecla.
          onChange={event => { const novo = event.target.value; if (/[,;]/.test(novo)) { if (juntarNovas(novo)) setTexto(""); else setTexto(novo.replace(/[,;]/g, "")); } else setTexto(novo); setArmada(false); }}
          onPaste={event => { const colado = event.clipboardData.getData("text"); if (/[,;\n\t]/.test(colado)) { event.preventDefault(); if (juntarNovas(texto + colado)) setTexto(""); } }}
          onBlur={() => { setArmada(false); if (texto.trim() && juntarNovas(texto)) setTexto(""); }}
        />
      </div>
      <span className={leitor.srOnly} aria-live="polite">{aviso}</span>
    </Casca>
  );
}
