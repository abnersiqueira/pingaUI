"use client";

import { Check, CircleAlert, SquarePen, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type KeyboardEvent, type Ref } from "react";
import { useEsc } from "../../ganchos/useEsc";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";
import { juntar } from "../../pecas/aparencia";
import { mensagemDaFalha } from "../../pecas/falha";
import fechar from "../../pecas/fechar.module.css";
import { traco } from "../../pecas/icone";
import indicador from "../../pecas/indicador.module.css";
import leitor from "../../pecas/so-leitor.module.css";
import toque from "../../pecas/toque.module.css";
import { Vao } from "../../pecas/Vao";
import styles from "./inline-edit.module.css";

export interface InlineEditProps {
  value: string;
  /** Pode devolver uma promessa: enquanto ela corre, a peça mostra que está salvando; se falha, a edição continua aberta com o motivo. */
  onSave: (next: string) => void | Promise<unknown>;
  label: string;
  /** O motivo de não aceitar, ou nada. */
  validate?: (next: string) => string | null | undefined;
  placeholder?: string;
  multiline?: boolean;
  variant?: "title" | "body";
  as?: "span" | "p" | "h1" | "h2" | "h3";
  className?: string;
}

export function InlineEdit({ value, onSave, label, validate, placeholder = "", multiline = false, variant = "title", as: Tag = "span", className }: InlineEditProps) {
  const id = useId(), botao = useRef<HTMLButtonElement>(null), campo = useRef<HTMLInputElement | HTMLTextAreaElement>(null), raiz = useRef<HTMLDivElement>(null), voltar = useRef(false);
  const [rascunho, setRascunho] = useState<string | null>(null), [fase, setFase] = useState<"parado" | "salvando" | "salvo">("parado"), [erro, setErro] = useState("");
  // O que foi salvo, até o valor novo chegar de quem usa: sem ele, o texto velho piscaria.
  const [salvo, setSalvo] = useState<{ de: string; para: string } | null>(null);
  if (salvo && salvo.de !== value) setSalvo(null);
  const editando = rascunho !== null, mostrado = rascunho ?? salvo?.para ?? value, vivo = useRef(true);
  useEffect(() => { vivo.current = true; return () => { vivo.current = false; }; }, []);
  useIsoLayoutEffect(() => {
    if (editando) { campo.current?.focus({ preventScroll: true }); campo.current?.select(); } else if (voltar.current) { voltar.current = false; botao.current?.focus({ preventScroll: true }); }
  }, [editando]);
  useEffect(() => {
    if (fase !== "salvo") return;
    const t = setTimeout(() => setFase("parado"), 1600);
    return () => clearTimeout(t);
  }, [fase]);

  const abrir = () => { setErro(""); setFase("parado"); setRascunho(salvo?.para ?? value); };
  /** `focar`: a pessoa terminou pelo teclado ou pelos botões, e o foco volta ao texto. */
  const sair = (focar: boolean) => { voltar.current = focar; setErro(""); setRascunho(null); };
  const salvar = async (focar: boolean) => {
    if (rascunho === null || fase === "salvando") return;
    const novo = multiline ? rascunho.trim() : rascunho.trim().replace(/\s+/g, " "), motivo = validate?.(novo);
    if (motivo) { setErro(motivo); if (focar) campo.current?.focus(); return; }
    if (novo === (salvo?.para ?? value)) { sair(focar); return; }
    try {
      const pedido = onSave(novo);
      if (pedido instanceof Promise) { setFase("salvando"); await pedido; }
      if (!vivo.current) return;
      setSalvo({ de: value, para: novo });
      setFase("salvo");
      sair(focar);
    } catch (falha) {
      if (!vivo.current) return;
      setFase("parado");
      setErro(mensagemDaFalha(falha, "Não foi possível salvar. Tente de novo."));
      campo.current?.focus();
    }
  };
  const teclar = (event: KeyboardEvent) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Enter" && !(multiline && event.shiftKey)) { event.preventDefault(); void salvar(true); }
  };
  // O Esc é da edição: a janela em volta continua aberta.
  useEsc(editando && fase !== "salvando", () => { if (!raiz.current!.contains(document.activeElement)) return false; sair(true); });
  const acao = juntar(fechar.fechar, toque.toque, styles.botao), Campo = multiline ? "textarea" : "input";
  return (
    <div
      ref={raiz} className={juntar(styles.raiz, className)} data-variant={variant} data-editing={editando || undefined}
      onBlur={event => { if (editando && fase !== "salvando" && !raiz.current!.contains(event.relatedTarget)) void salvar(false); }}
    >
      <Tag className={styles.linha}>
        <span className={styles.caixa}>
          <button ref={botao} type="button" className={styles.texto} data-vazio={mostrado ? undefined : ""} aria-label={`${label}: ${mostrado || placeholder}`} aria-describedby={`${id}-dica`} tabIndex={editando ? -1 : 0} aria-hidden={editando || undefined} onClick={abrir}>
            {/* O fim de linha invisível segura a altura de uma linha nova ainda vazia. */}
            {mostrado || placeholder || "\u200b"}{multiline && editando ? "\u200b" : ""}
          </button>
          {editando ? (
            <Campo
              ref={campo as Ref<never>} className={styles.campo} value={rascunho} placeholder={placeholder} aria-label={label} aria-describedby={juntar(`${id}-ajuda`, erro && `${id}-erro`)} aria-invalid={erro ? true : undefined} readOnly={fase === "salvando"}
              autoComplete="off" spellCheck={multiline} enterKeyHint="done" {...(multiline && { rows: 1 })} onChange={event => { setErro(""); setRascunho(event.target.value); }} onKeyDown={teclar}
            />
          ) : null}
        </span>
        <span className={styles.lado}>
          {fase === "salvando" ? <span className={indicador.spinner} data-spinning="" aria-hidden="true" /> : editando ? (
            <span className={styles.acoes} onMouseDown={event => event.preventDefault()}>
              <button type="button" className={juntar(acao, styles.salvar)} aria-label={`Salvar ${label.toLocaleLowerCase()}`} onClick={() => void salvar(true)}><Check {...traco} size={16} /></button>
              <button type="button" className={acao} aria-label="Cancelar edição" onClick={() => sair(true)}><X {...traco} size={16} /></button>
            </span>
          ) : fase === "salvo" ? <span className={styles.salvo} aria-hidden="true"><Check size={16} strokeWidth={2.25} /></span>
            // Atalho para o mouse: no teclado, o próprio texto já abre a edição.
            : <button type="button" tabIndex={-1} className={juntar(acao, styles.lapis)} aria-label={`Editar ${label.toLocaleLowerCase()}`} onClick={abrir}><SquarePen {...traco} size={16} /></button>}
        </span>
      </Tag>
      <Vao open={Boolean(erro)}><span id={`${id}-erro`} role="alert" className={styles.erro}><CircleAlert {...traco} size={14} />{erro}</span></Vao>
      <span id={`${id}-dica`} hidden>Ative para editar.</span>
      <span id={`${id}-ajuda`} hidden>{multiline ? "Enter salva, Shift+Enter quebra a linha, Esc cancela." : "Enter salva, Esc cancela."}</span>
      <span className={leitor.srOnly} role="status">{fase === "salvando" ? `Salvando ${label.toLocaleLowerCase()}` : fase === "salvo" ? `${label}: salvo` : ""}</span>
    </div>
  );
}
