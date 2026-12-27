"use client";

import { forwardRef, memo, useContext, useEffect, useImperativeHandle, useMemo, useRef, useState, type HTMLAttributes, type ReactNode } from "react";
import { useEvento } from "../../ganchos/useEvento";
import { useGuardarFoco } from "../../ganchos/useGuardarFoco";
import { MarcaSituacao } from "../../ia/MarcaSituacao";
import { analisar, type Bloco as DadosDoBloco, type Documento } from "../../ia/markdown/analisar";
import { limpar } from "../../ia/markdown/limpar";
import { lerLinha, plano, type Fim } from "../../ia/markdown/linha";
import type { ResponseStatus } from "../../ia/situacao";
import { VozContexto } from "../../ia/voz";
import { juntar, type Appearance } from "../../pecas/aparencia";
import painel from "../../pecas/painel.module.css";
import { Button } from "../button/Button";
import { Bloco } from "./Blocos";
import { OpcoesContexto, textosPadrao, type Opcoes, type StreamingResponseLabels, type StreamingResponsePart, type StreamingResponseRenderers } from "./opcoes";
import styles from "./streaming-response.module.css";

export type { StreamingResponseLabels, StreamingResponsePart, StreamingResponseRenderers } from "./opcoes";

export interface StreamingResponseProps extends Omit<HTMLAttributes<HTMLDivElement>, "children" | "content">, StreamingResponseRenderers {
  /** O texto acumulado até agora, em markdown. A cada novidade, passe-o inteiro. */
  content: string;
  status?: ResponseStatus;
  /** O motivo, em palavras da pessoa. Aparece junto do aviso. */
  error?: ReactNode;
  /** Refaz a resposta do começo. */
  onRetry?: () => void;
  /** Continua de onde parou. */
  onResume?: () => void;
  /** Mais ações no aviso de resposta incompleta. */
  actions?: ReactNode;
  /** Origens de onde a imagem carrega sozinha, como `https://cdn.exemplo.com`. */
  imageOrigins?: readonly string[];
  /** As outras imagens: `link` nunca busca; `ask` mostra um botão, e só busca se a pessoa pedir. */
  remoteImages?: "link" | "ask";
  /** Nível do título `#` na página. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  appearance?: Appearance;
  labels?: Partial<StreamingResponseLabels>;
  classNames?: Partial<Record<StreamingResponsePart, string>>;
}

const fins: Partial<Record<ResponseStatus, Fim>> = { pending: "chegando", running: "chegando", success: "pronto" };
const desenhos = { interrupted: "timeout", cancelled: "cancelled", truncated: "waiting", error: "error" } as const;

/** O mesmo objeto enquanto o conteúdo for igual: `classNames={{…}}` escrito na hora não redesenha a resposta inteira. */
function useIgual<T>(valor: T): T {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => valor, [JSON.stringify(valor)]);
}
/** Lê só o que chegou. Se o analisador falhar, a resposta sai como texto puro: melhor que derrubar a conversa. */
function useDocumento(content: string, fim: Fim): Documento | null {
  const anterior = useRef<Documento | undefined>(undefined);
  return useMemo(() => { try { return (anterior.current = analisar(content, fim, anterior.current)); } catch { return null; } }, [content, fim]);
}
const LOTE = 20;
/** Um bloco nasce em um lote e nunca sai dele. Os lotes prontos não custam nada a cada pedaço, e fora da tela nem são desenhados. */
const Lote = memo(function Lote({ blocos, leve }: { blocos: DadosDoBloco[]; leve: boolean }) {
  return <div className={styles.lote} data-leve={leve || undefined}>{blocos.map(b => <Bloco key={b.chave} bloco={b} />)}</div>;
}, (a, b) => a.leve === b.leve && a.blocos.length === b.blocos.length && a.blocos.every((x, i) => x === b.blocos[i]));

/** Há texto crescendo agora? Se não, o cursor espera na linha de baixo. */
const cresce = (b: DadosDoBloco | undefined): boolean => !b ? true : "fim" in b ? b.fim === "chegando" : "blocos" in b ? cresce(b.blocos.at(-1)) : "itens" in b ? cresce(b.itens.at(-1)?.blocos.at(-1)) : "filas" in b ? b.filas.at(-1)?.fim === "chegando" : b.tipo === "codigo" && b.aberto;

const CITACOES = /\s*\[[^\]]*\]\(#fonte-[^)]*\)/g;
const texto = (b: DadosDoBloco): string => "texto" in b ? plano(lerLinha(b.texto.replace(CITACOES, ""))) : "blocos" in b ? b.blocos.map(texto).join(" ") : "itens" in b ? b.itens.flatMap(i => i.blocos.map(texto)).join("; ") : "";
/** O que o leitor de tela ouve no fim: a resposta curta inteira; da longa, o primeiro parágrafo. */
function resumo(content: string, pronta: string) {
  const { blocos } = analisar(content.slice(0, 4000)), tudo = blocos.map(texto).filter(Boolean).join(" ");
  if (tudo && tudo.length <= 280 && content.length <= 4000) return tudo;
  const primeiro = texto(blocos.find(b => b.tipo === "paragrafo") ?? blocos[0]!).slice(0, 280);
  return `${primeiro}${/[.!?…]$/.test(primeiro) ? "" : "."} ${pronta}`;
}

export const StreamingResponse = forwardRef<HTMLDivElement, StreamingResponseProps>(function StreamingResponse(
  { content, status = "success", error, onRetry, onResume, actions, imageOrigins, remoteImages = "link", headingLevel = 3, appearance = "none", labels, classNames,
    renderCode, renderLink, renderTable, renderImage, className, ...props },
  ref,
) {
  const raiz = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => raiz.current!, []);
  useGuardarFoco(raiz);

  // Sem useDeferredValue, de propósito: com a máquina lenta, cada pedaço cancelava o desenho do anterior, e o texto parava de andar.
  const ativa = status === "pending" || status === "running", documento = useDocumento(content, fins[status] ?? "parado");
  const textos = useIgual({ ...textosPadrao, ...labels }), classes = useIgual(classNames ?? {}), origens = useIgual(imageOrigins), refs = documento?.refs;
  const opcoes = useMemo<Opcoes>(() => ({ refs, textos, classes, origens, nivel: headingLevel, perguntar: remoteImages === "ask", renderCode, renderLink, renderTable, renderImage }),
    [refs, textos, classes, origens, headingLevel, remoteImages, renderCode, renderLink, renderTable, renderImage]);

  const lotes = Math.ceil((documento?.blocos.length ?? 0) / LOTE), longa = lotes > 2, [leve, setLeve] = useState(false);
  useEffect(() => { if (!longa) return; let q = requestAnimationFrame(() => { q = requestAnimationFrame(() => setLeve(true)); }); return () => cancelAnimationFrame(q); }, [longa]);

  const calada = useContext(VozContexto), [voz, setVoz] = useState(""), antes = useRef(false);
  const falar = useEvento(() => setVoz(ativa ? textos.responding : status === "success" ? resumo(content, textos.ready) : textos[status as keyof typeof desenhos]));
  useEffect(() => {
    if (ativa === antes.current) return;
    antes.current = ativa;
    if (!calada) falar();
  }, [ativa, calada, falar]);
  // Depois de falado, o texto sai da página: não aparece em dobro na leitura nem na busca.
  useEffect(() => { if (!voz) return; const fim = setTimeout(() => setVoz(""), 2000); return () => clearTimeout(fim); }, [voz]);

  const parou = !ativa && status !== "success", repetir = onRetry && { texto: textos.retry, agir: onRetry }, continuar = onResume && { texto: textos.resume, agir: onResume };
  // Repetir uma resposta cortada pelo tamanho só cortaria de novo.
  const botoes = !parou ? [] : (status === "error" ? [repetir] : status === "truncated" ? [continuar ?? repetir] : [continuar, repetir]).filter(b => !!b);
  const nada = documento?.blocos.length === 0;

  return (
    <div tabIndex={-1} aria-busy={ativa || undefined} {...props} ref={raiz} className={juntar(painel.painel, styles.resposta, className)} data-appearance={appearance} data-status={status}>
      <OpcoesContexto.Provider value={opcoes}>
        {/* Entre dois blocos, o cursor cairia sobre o aviso de resposta que a conversa põe logo abaixo. */}
        <div className={juntar(styles.conteudo, classes.content)} data-chegando={ativa || undefined} data-ponta={(ativa && !calada && documento && !cresce(documento.blocos.at(-1))) || undefined}>
          {documento ? Array.from({ length: lotes }, (_, i) => <Lote key={i} blocos={documento.blocos.slice(i * LOTE, (i + 1) * LOTE)} leve={leve && i < lotes - 1} />) : <p className={styles.puro}>{limpar(content)}</p>}
        </div>
      </OpcoesContexto.Provider>
      {ativa && nada ? <p className={juntar(styles.espera, classes.notice)}><MarcaSituacao status="running" size={16} />{textos.pending}</p> : null}
      {parou ? (
        <div className={juntar(styles.aviso, classes.notice)}>
          <MarcaSituacao status={desenhos[status as keyof typeof desenhos]} size={16} />
          <div className={styles.motivo}><p>{textos[status as keyof typeof desenhos]}</p>{error ? <div>{error}</div> : null}</div>
          {botoes.length || actions ? <div className={styles.acoes}>{botoes.map(b => <Button key={b.texto} size="sm" variant="secondary" onClick={() => b.agir()}>{b.texto}</Button>)}{actions}</div> : null}
        </div>
      ) : null}
      <div role="status" className={styles.srOnly}>{voz}</div>
    </div>
  );
});
