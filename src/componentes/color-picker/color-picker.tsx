"use client";

import { Check, Pipette, Plus } from "lucide-react";
import { useId, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { useValor } from "../../ganchos/useValor";
import { Ancorado } from "../../pecas/Ancorado";
import { juntar } from "../../pecas/aparencia";
import { limitar } from "../../pecas/degraus";
import fechar from "../../pecas/fechar.module.css";
import { traco } from "../../pecas/icone";
import { andar } from "../../pecas/setas";
import leitor from "../../pecas/so-leitor.module.css";
import tom from "../../pecas/tom.module.css";
import toque from "../../pecas/toque.module.css";
import { contraste, escrever, parseColor, toHex, type ColorFormat, type Hsva } from "./cores";
import styles from "./color-picker.module.css";

export { parseColor, toHex, type ColorFormat, type Hsva } from "./cores";

export interface ColorSwatch {
  id: string;
  color: string;
}
export interface ColorPickerProps {
  /** Hex, `rgb()`, `hsl()` ou `oklch()`. Os avisos vêm sempre em hex. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (hex: string) => void;
  /** O fundo contra o qual o contraste é medido. */
  background?: string;
  label?: string;
  /** As cores salvas. */
  swatches?: ColorSwatch[];
  defaultSwatches?: ColorSwatch[];
  onSwatchesChange?: (swatches: ColorSwatch[]) => void;
  maxSwatches?: number;
  defaultFormat?: ColorFormat;
  className?: string;
}

const formatos: ColorFormat[] = ["hex", "rgb", "hsl", "oklch"], nomes = { hex: "Hex", rgb: "RGB", hsl: "HSL", oklch: "OKLCH" };
const branco: Hsva = { h: 0, s: 0, v: 1, a: 1 }, porcento = (n: number) => Math.round(n * 100);
type ContaGotas = new () => { open: () => Promise<{ sRGBHex: string }> };

interface CursorProps {
  nome: string;
  classe?: string;
  /** Posição, de 0 a 1. */
  x: number;
  y?: number;
  passo: number;
  valor: number;
  maximo: number;
  dito: string;
  aoMudar: (x: number, y: number) => void;
}
/** Uma área em que se arrasta um ponto, em uma direção ou, com `y`, em duas. */
function Cursor({ nome, classe, x, y, passo, valor, maximo, dito, aoMudar }: CursorProps) {
  const area = useRef<HTMLDivElement>(null), alca = useRef<HTMLDivElement>(null), duas = y !== undefined;
  const levar = (event: PointerEvent) => {
    const c = area.current!.getBoundingClientRect();
    aoMudar(limitar((event.clientX - c.left) / c.width, 0, 1), limitar(1 - (event.clientY - c.top) / c.height, 0, 1));
  };
  const teclar = (event: KeyboardEvent) => {
    const { key } = event, anda = event.shiftKey ? passo * 10 : passo, dy = { ArrowUp: 1, ArrowDown: -1 }[key] ?? 0, dx = { ArrowRight: 1, ArrowLeft: -1 }[key] ?? 0, salto = { PageUp: 1, PageDown: -1 }[key] ?? 0;
    const novo = key === "Home" ? 0 : key === "End" ? 1 : x + (duas ? dx * anda : (dx + dy) * anda) + (duas ? 0 : salto * passo * 10);
    if (!dx && !dy && !salto && key !== "Home" && key !== "End") return;
    event.preventDefault();
    aoMudar(limitar(novo, 0, 1), limitar((y ?? 0) + (duas ? dy * anda + salto * passo * 10 : 0), 0, 1));
  };
  return (
    <div
      ref={area} className={juntar(styles.area, classe)} data-duas={duas ? "" : undefined}
      onPointerDown={event => { if (event.button) return; event.preventDefault(); event.currentTarget.setPointerCapture?.(event.pointerId); alca.current!.focus({ preventScroll: true }); levar(event); }}
      onPointerMove={event => { if (event.buttons & 1 && event.currentTarget.hasPointerCapture?.(event.pointerId)) levar(event); }}
    >
      <div
        ref={alca} className={styles.alca} role="slider" tabIndex={0} aria-label={nome} aria-roledescription={duas ? "controle em duas direções" : undefined} aria-valuemin={0} aria-valuemax={maximo} aria-valuenow={valor} aria-valuetext={dito}
        style={{ left: `${x * 100}%`, top: duas ? `${(1 - y) * 100}%` : undefined }} onKeyDown={teclar}
      />
    </div>
  );
}

export function ColorPicker({ value, defaultValue = "#2F6BFF", onValueChange, background = "#FFFFFF", label = "Cor", swatches, defaultSwatches, onSwatchesChange, maxSwatches = 7, defaultFormat = "hex", className }: ColorPickerProps) {
  const id = useId(), painel = `${id}-panel`, botao = useRef<HTMLButtonElement>(null), campo = useRef<HTMLInputElement>(null), salvas = useRef<HTMLDivElement>(null);
  const [aberto, setAberto] = useState(false), [formato, setFormato] = useState(defaultFormat), [rascunho, setRascunho] = useState<string | null>(null), [erro, setErro] = useState(""), [aviso, setAviso] = useState("");
  const [guardada, setGuardada] = useState<Hsva>(() => parseColor(value ?? defaultValue) ?? branco), [amostras, mudarAmostras] = useValor(swatches, defaultSwatches ?? [], onSwatchesChange);
  // Guardada em HSV: em hex, o matiz se perderia ao passar por um cinza. Se o valor de fora é outro, vale ele.
  const deFora = value === undefined ? null : parseColor(value, guardada.h), cor = deFora && toHex(deFora) !== toHex(guardada) ? deFora : guardada, hex = toHex(cor);
  const por = (nova: Hsva) => { setGuardada(nova); setRascunho(null); setErro(""); if (toHex(nova) !== hex) onValueChange?.(toHex(nova)); };

  const texto = rascunho ?? escrever(cor, formato);
  const ler = () => {
    if (rascunho === null) return;
    const lida = parseColor(rascunho, cor.h);
    if (lida) por(lida); else setErro("Informe uma cor em hex, RGB, HSL ou OKLCH");
  };
  const pegar = () => {
    const Gotas = (window as unknown as { EyeDropper?: ContaGotas }).EyeDropper;
    // Fechar o conta-gotas com Esc rejeita a promessa: não há o que fazer.
    if (Gotas) new Gotas().open().then(({ sRGBHex }) => { const lida = parseColor(sRGBHex, cor.h); if (lida) por(lida); }, () => {});
  };

  const iguais = (a: string) => { const lida = parseColor(a); return !!lida && toHex(lida) === hex; }, cheia = amostras.length >= maxSwatches, tem = amostras.some(s => iguais(s.color)), foco = Math.max(0, amostras.findIndex(s => iguais(s.color)));
  const salvar = () => { if (cheia || tem) return; mudarAmostras([...amostras, { id: `${hex}-${Date.now().toString(36)}`, color: hex }]); setAviso(`${hex} salva`); };
  const botoes = () => [...salvas.current!.querySelectorAll<HTMLElement>("[role=option]")];
  const teclarAmostra = (event: KeyboardEvent, i: number) => {
    const passo = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (event.altKey && passo) {
      event.preventDefault();
      const j = i + passo;
      if (j < 0 || j >= amostras.length) return;
      const nova = [...amostras];
      [nova[i], nova[j]] = [nova[j]!, nova[i]!];
      mudarAmostras(nova);
      setAviso(`Posição ${j + 1} de ${amostras.length}`);
    } else if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      setAviso(`${amostras[i]!.color} removida`);
      const vizinha = botoes()[i + 1] ?? botoes()[i - 1];
      mudarAmostras(amostras.filter((_, k) => k !== i));
      if (vizinha) vizinha.focus(); else campo.current?.focus();
    } else andar(event, botoes());
  };

  const razao = contraste(cor, parseColor(background) ?? branco), nivel = razao >= 7 ? "AAA" : razao >= 4.5 ? "AA" : razao >= 3 ? "AA grande" : "Baixo";
  // Para baixo: 4,496 não pode virar 4,5.
  const escrito = (Math.floor(razao * 100) / 100).toLocaleString("pt-BR", { maximumFractionDigits: 2 }), tinta = { "--_cor": hex, "--_pura": toHex({ h: cor.h, s: 1, v: 1, a: 1 }), "--_opaca": toHex({ ...cor, a: 1 }), "--_base": background } as CSSProperties;
  const cabeca = <><span className={styles.bolinha} aria-hidden="true" /><span className={styles.rotulo}>{label}</span><span className={styles.codigo}>{hex}</span></>;
  return (
    <>
      <button ref={botao} type="button" className={juntar(styles.gatilho, className)} style={tinta} aria-haspopup="dialog" aria-expanded={aberto} aria-controls={aberto ? painel : undefined} onClick={() => setAberto(true)}>{cabeca}</button>
      <Ancorado aberto={aberto} aoFechar={() => { ler(); setAberto(false); }} ancora={botao} cresce solido role="dialog" id={painel} aria-label={`Cor: ${label}`} tabIndex={-1} aoFocar={no => no.focus({ preventScroll: true })} className={styles.painel} style={tinta}>
        <div className={styles.topo}>
          {cabeca}
          {typeof window !== "undefined" && "EyeDropper" in window ? <button type="button" className={juntar(fechar.fechar, toque.toque, styles.acao)} aria-label="Pegar uma cor da tela" title="Pegar uma cor da tela" onClick={pegar}><Pipette {...traco} size={16} /></button> : null}
          <button type="button" className={juntar(fechar.fechar, toque.toque, styles.acao)} aria-label="Concluir" onClick={() => { ler(); setAberto(false); }}><Check {...traco} size={16} /></button>
        </div>
        <div className={styles.corpo}>
          <Cursor nome="Saturação e brilho" classe={styles.plano} x={cor.s} y={cor.v} passo={0.01} valor={porcento(cor.s)} maximo={100} dito={`Saturação ${porcento(cor.s)}%, brilho ${porcento(cor.v)}%`} aoMudar={(s, v) => por({ ...cor, s, v })} />
          <Cursor nome="Matiz" classe={styles.matiz} x={cor.h / 360} passo={1 / 360} valor={Math.round(cor.h)} maximo={360} dito={`${Math.round(cor.h)} graus`} aoMudar={x => por({ ...cor, h: Math.min(x * 360, 359.99) })} />
          <Cursor nome="Opacidade" classe={styles.alfa} x={cor.a} passo={0.01} valor={porcento(cor.a)} maximo={100} dito={`${porcento(cor.a)}%`} aoMudar={a => por({ ...cor, a })} />
          <div className={styles.escrita} data-erro={erro ? "" : undefined}>
            <button type="button" className={styles.formato} aria-label={`Formato: ${nomes[formato]}. Trocar formato`} onClick={() => { setRascunho(null); setErro(""); setFormato(formatos[(formatos.indexOf(formato) + 1) % formatos.length]!); }}>{nomes[formato]}</button>
            <input
              ref={campo} value={texto} aria-label={`${label} em ${nomes[formato]}`} aria-invalid={erro ? true : undefined} aria-describedby={`${id}-error`} autoComplete="off" spellCheck={false} onChange={event => { setRascunho(event.target.value); setErro(""); }} onBlur={ler} onFocus={event => event.currentTarget.select()}
              onKeyDown={event => { if (event.key === "Enter" && !event.nativeEvent.isComposing) { event.preventDefault(); ler(); } }}
            />
          </div>
          <p id={`${id}-error`} className={styles.erro} aria-live="polite">{erro}</p>
          <div className={styles.contraste}>
            <span className={styles.amostra} aria-hidden="true">Aa</span>
            <span aria-hidden="true"><b>{escrito}:1</b> contraste</span>
            <span className={juntar(tom.tom, styles.nivel)} data-tone={razao >= 4.5 ? "success" : razao >= 3 ? "warning" : "danger"} aria-hidden="true">{nivel}</span>
            <span className={leitor.srOnly}>{`Contraste de ${escrito} para 1, ${razao >= 3 ? `passa em ${nivel === "AA grande" ? "AA só para texto grande" : nivel}` : "abaixo do mínimo"}`}</span>
          </div>
          <div className={styles.salvas}>
            <button type="button" className={juntar(fechar.fechar, toque.toque, styles.salvar)} aria-label={`Salvar ${hex}`} aria-disabled={cheia || tem || undefined} title={cheia ? `Cabem ${maxSwatches} cores` : tem ? "Cor já salva" : "Salvar cor"} onClick={salvar}><Plus {...traco} size={16} /></button>
            <div ref={salvas} className={styles.fila} role="listbox" aria-label="Cores salvas" aria-orientation="horizontal">
              {amostras.map((s, i) => <button key={s.id} type="button" role="option" className={juntar(styles.salva, toque.toque)} style={{ "--_cor": s.color } as CSSProperties} aria-selected={iguais(s.color)} aria-label={`${s.color}. Alt e setas para mover, Delete para remover`} title={s.color} tabIndex={i === foco ? 0 : -1} onClick={() => { const lida = parseColor(s.color, cor.h); if (lida) por(lida); }} onKeyDown={event => teclarAmostra(event, i)} />)}
            </div>
          </div>
          <span className={leitor.srOnly} role="status" aria-live="polite">{aviso}</span>
        </div>
      </Ancorado>
    </>
  );
}
