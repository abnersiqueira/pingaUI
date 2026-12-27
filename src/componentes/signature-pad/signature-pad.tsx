"use client";

import { Delete, Download, Play, Redo2, Square, Undo2, X } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { juntar } from "../../pecas/aparencia";
import fechar from "../../pecas/fechar.module.css";
import { traco } from "../../pecas/icone";
import { andar } from "../../pecas/setas";
import leitor from "../../pecas/so-leitor.module.css";
import toque from "../../pecas/toque.module.css";
import { Button } from "../button/Button";
import { larguras, PAD_HEIGHT, PAD_WIDTH, signatureToPng, signatureToSvg, strokePath, type InkColor, type InkPoint, type InkStroke, type InkWidth } from "./tinta";
import styles from "./signature-pad.module.css";

export { getStrokeOutline, outlineToPath, PAD_HEIGHT, PAD_WIDTH, signatureToPng, signatureToSvg, strokePath, type InkColor, type InkPoint, type InkStroke, type InkWidth, type OutlineOptions } from "./tinta";

export interface SignaturePadProps {
  /** O nome embaixo da linha. */
  signer?: string;
  hint?: string;
  defaultColor?: InkColor;
  defaultWidth?: InkWidth;
  onChange?: (strokes: InkStroke[]) => void;
  /** Nome do arquivo baixado, sem a extensão. */
  fileName?: string;
  label?: string;
  className?: string;
}

const cores: [InkColor, string][] = [["black", "Tinta preta"], ["blue", "Tinta azul"], ["violet", "Tinta violeta"]], espessuras: [InkWidth, string][] = [["fine", "Fina"], ["medium", "Média"], ["bold", "Grossa"]];
/** Ao reproduzir, uma pausa comprida entre dois traços não faz ninguém esperar. */
const PAUSA = 250;

interface OpcoesProps<T> { nome: string; opcoes: [T, string][]; valor: T; aoMudar: (v: T) => void; ponto: (v: T) => ReactNode }
function Opcoes<T extends string>({ nome, opcoes, valor, aoMudar, ponto }: OpcoesProps<T>) {
  const grupo = useRef<HTMLDivElement>(null);
  return (
    <div ref={grupo} className={styles.opcoes} role="radiogroup" aria-label={nome} onKeyDown={event => andar(event, grupo.current!.querySelectorAll("button"))?.click()}>
      {opcoes.map(([v, dito]) => <button key={v} type="button" role="radio" className={styles.opcao} aria-checked={v === valor} aria-label={dito} title={dito} tabIndex={v === valor ? 0 : -1} onClick={() => aoMudar(v)}>{ponto(v)}</button>)}
    </div>
  );
}

export function SignaturePad({ signer, hint = "Assine aqui", defaultColor = "black", defaultWidth = "medium", onChange, fileName = "signature", label = "Área de assinatura", className }: SignaturePadProps) {
  const id = useId(), folha = useRef<HTMLDivElement>(null), inicio = useRef(0), quadro = useRef(0);
  const [cor, setCor] = useState(defaultColor), [largura, setLargura] = useState(defaultWidth), [aviso, setAviso] = useState("");
  // `passos` guarda cada estado da folha: apagar tudo também se desfaz.
  const [{ passos, em }, setHistoria] = useState<{ passos: InkStroke[][]; em: number }>({ passos: [[]], em: 0 }), tracos = passos[em]!;
  const [fazendo, setFazendo] = useState<InkStroke | null>(null), vivo = useRef<InkStroke | null>(null), [tempo, setTempo] = useState<number | null>(null);

  const ir = (para: number, novos = passos) => { parar(); setHistoria({ passos: novos, em: para }); onChange?.(novos[para]!); };
  const por = (novos: InkStroke[]) => ir(em + 1, [...passos.slice(0, em + 1), novos]);
  const desfazer = () => { if (em > 0) { ir(em - 1); setAviso("Desfeito"); } };
  const refazer = () => { if (em < passos.length - 1) { ir(em + 1); setAviso("Refeito"); } };
  const apagar = () => { if (tracos.length) { por([]); setAviso("Assinatura apagada"); } };

  const pontos = (event: PointerEvent): InkPoint[] => {
    const c = folha.current!.getBoundingClientRect(), juntos = event.nativeEvent.getCoalescedEvents?.() ?? [];
    return (juntos.length ? juntos : [event.nativeEvent]).map(e => ({
      x: (e.clientX - c.left) / c.width * PAD_WIDTH, y: (e.clientY - c.top) / c.height * PAD_HEIGHT, p: e.pointerType === "pen" ? e.pressure : 0.5, t: Math.max(0, Math.round(e.timeStamp - inicio.current)),
    }));
  };
  const descer = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button || vivo.current) return;
    parar();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    inicio.current = event.timeStamp;
    const antes = tracos.at(-1), at = antes ? antes.at + (antes.points.at(-1)?.t ?? 0) + PAUSA : 0;
    vivo.current = { id: `${Date.now().toString(36)}-${tracos.length}`, points: pontos(event).slice(-1), color: cor, width: largura, at };
    setFazendo(vivo.current);
  };
  const mover = (event: PointerEvent) => {
    if (!vivo.current) return;
    vivo.current = { ...vivo.current, points: [...vivo.current.points, ...pontos(event)] };
    setFazendo(vivo.current);
  };
  const soltar = () => {
    const pronto = vivo.current;
    vivo.current = null;
    setFazendo(null);
    if (pronto) por([...tracos, pronto]);
  };

  function parar() { cancelAnimationFrame(quadro.current); setTempo(null); }
  useEffect(() => () => cancelAnimationFrame(quadro.current), []);
  const reproduzir = () => {
    if (tempo !== null) { parar(); return; }
    const ultimo = tracos.at(-1)!, fim = ultimo.at + (ultimo.points.at(-1)?.t ?? 0);
    let comeco: number | undefined;
    const passar = (agora: number) => { comeco ??= agora; if (agora - comeco >= fim) { setTempo(null); return; } setTempo(agora - comeco); quadro.current = requestAnimationFrame(passar); };
    setTempo(0);
    quadro.current = requestAnimationFrame(passar);
  };

  const teclou = (event: KeyboardEvent) => {
    if ((event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === "z") { event.preventDefault(); if (event.shiftKey) refazer(); else desfazer(); }
    else if ((event.key === "Delete" || event.key === "Backspace") && event.target === folha.current) { event.preventDefault(); apagar(); }
  };
  const baixar = async (tipo: "png" | "svg") => {
    try {
      const url = URL.createObjectURL(tipo === "png" ? await signatureToPng(tracos) : new Blob([signatureToSvg(tracos)], { type: "image/svg+xml" })), link = document.createElement("a");
      link.href = url;
      link.download = `${fileName}.${tipo}`;
      link.click();
      // O Safari ainda lê o endereço depois do clique.
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setAviso(`${tipo.toUpperCase()} baixado`);
    } catch { setAviso("Não foi possível baixar a imagem"); }
  };

  const desenhos = useMemo(() => tracos.map(s => strokePath(s)), [tracos]), vazia = !tracos.length && !fazendo, parada = !tracos.length;
  const acao = (dito: string, Icone: typeof Undo2, fazer: () => void, disabled: boolean, extra?: { "aria-pressed": boolean }) => <button type="button" className={juntar(fechar.fechar, toque.toque, styles.acao)} aria-label={dito} title={dito} disabled={disabled} onClick={fazer} {...extra}><Icone {...traco} size={18} /></button>;
  return (
    <div className={juntar(styles.raiz, className)} data-ink={cor} onKeyDown={teclou}>
      <div
        ref={folha} className={styles.folha} role="img" tabIndex={0} aria-roledescription="área de assinatura" aria-describedby={`${id}-teclas`} aria-label={`${label}. ${parada ? "Vazia" : tracos.length === 1 ? "1 traço" : `${tracos.length} traços`}. Desenhe com o ponteiro, a caneta ou o dedo.`}
        onPointerDown={descer} onPointerMove={mover} onPointerUp={soltar} onPointerCancel={() => { vivo.current = null; setFazendo(null); }}
      >
        <div className={styles.linha} aria-hidden="true">
          <X {...traco} size={14} /><span className={styles.dica} data-some={vazia ? undefined : ""}>{hint}</span>
        </div>
        {signer ? <span className={styles.nome} aria-hidden="true">{signer}</span> : null}
        <svg className={styles.tinta} viewBox={`0 0 ${PAD_WIDTH} ${PAD_HEIGHT}`} aria-hidden="true">
          {tracos.map((s, i) => tempo !== null && tempo < s.at ? null : <path key={s.id} data-color={s.color} d={tempo === null || tempo > s.at + (s.points.at(-1)?.t ?? 0) ? desenhos[i] : strokePath(s, tempo - s.at)} />)}
          {fazendo ? <path data-color={fazendo.color} d={strokePath(fazendo)} /> : null}
        </svg>
      </div>
      <div className={styles.barra}>
        <div className={styles.grupo}>
          <Opcoes nome="Cor da tinta" opcoes={cores} valor={cor} aoMudar={setCor} ponto={v => <span className={styles.cor} data-color={v} />} />
          <span className={styles.divisa} aria-hidden="true" />
          <Opcoes nome="Espessura do traço" opcoes={espessuras} valor={largura} aoMudar={setLargura} ponto={v => <span className={styles.ponto} style={{ width: larguras[v] + 2, height: larguras[v] + 2 }} />} />
        </div>
        <div className={styles.grupo}>
          {acao("Desfazer", Undo2, desfazer, em === 0)}
          {acao("Refazer", Redo2, refazer, em === passos.length - 1)}
          {acao(tempo === null ? "Reproduzir assinatura" : "Parar", tempo === null ? Play : Square, reproduzir, parada, { "aria-pressed": tempo !== null })}
          {acao("Apagar assinatura", Delete, apagar, parada)}
        </div>
      </div>
      <div className={styles.salvar}>
        <span>Salvar como</span>
        {(["png", "svg"] as const).map(t => <Button key={t} variant="secondary" size="sm" disabled={parada} aria-label={`Baixar ${t.toUpperCase()}`} onClick={() => void baixar(t)}><Download {...traco} size={16} />{t.toUpperCase()}</Button>)}
      </div>
      <p id={`${id}-teclas`} className={leitor.srOnly}>Pressione Control ou Command Z para desfazer, com Shift para refazer, e Delete para apagar.</p>
      <p className={leitor.srOnly} role="status" aria-live="polite">{aviso}</p>
    </div>
  );
}
