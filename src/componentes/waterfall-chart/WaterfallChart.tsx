"use client";

import { forwardRef, useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { corDaSerie } from "../../graficos/escala";
import { Moldura, type ChartBaseProps, type ChartLabels, type ChartPart } from "../../graficos/Moldura";
import { juntar } from "../../pecas/aparencia";
import { eixo, somar, type Parte, type WaterfallBaseline, type WaterfallStep } from "./contas";
import styles from "./waterfall-chart.module.css";

export type { WaterfallBaseline, WaterfallStep };
export type WaterfallChartPart = ChartPart | "step" | "bar" | "name" | "amount" | "connector" | "note";
export interface WaterfallChartLabels extends ChartLabels {
  step: string; amount: string; running: string;
  /** Parte sem valor. */
  missing: string;
  /** Junto da leitura da parte escolhida. */
  selected: string;
  change: (from: string, to: string) => string;
  /** O aviso de eixo cortado. */
  baseline: (value: string) => string;
}
const padrao = {
  step: "Parte", amount: "Valor", running: "Acumulado", missing: "sem valor", selected: "escolhida",
  change: (de: string, para: string) => `de ${de} para ${para}`, baseline: (v: string) => `O eixo começa em ${v}, não em zero`,
};

export interface WaterfallChartProps extends Omit<ChartBaseProps, "labels" | "classNames"> {
  /** De 2 a 24 partes, na ordem da soma. */
  steps: WaterfallStep[];
  /** `auto`: em pé, e deitado quando os nomes ou os valores não cabem. `vertical` rola de lado se faltar largura. */
  orientation?: "auto" | "vertical" | "horizontal";
  /** Fios que ligam uma parte à outra. */
  connectors?: boolean;
  /** Onde o eixo começa. `auto` corta o eixo quando a mudança é pequena perto do valor. O corte aparece na tela. */
  baseline?: WaterfallBaseline;
  /** Recebe o valor sem sinal: o "+" e o "−" são do gráfico. */
  formatValue?: (value: number) => string;
  /** O valor junto da barra, se precisar ser mais curto. */
  formatLabel?: (value: number) => string;
  /** A leitura com nenhuma parte ativa. Sem ela, a diferença entre o começo e o fim. */
  summary?: { value: string; detail: string };
  selectedId?: string | null;
  defaultSelectedId?: string | null;
  /** Clique, Enter ou Espaço em uma parte; `null` quando ela é solta. */
  onSelectedChange?: (id: string | null) => void;
  labels?: Partial<WaterfallChartLabels>;
  classNames?: Partial<Record<WaterfallChartPart, string>>;
}

const formato = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });
/** Largura aproximada em 12 px: basta para decidir se cabe, sem medir a página. */
const largo = (texto: string) => texto.length * 7.2;
const maior = (textos: string[]) => Math.max(0, ...textos.map(largo));

// No sentido de quem atravessa a barra. `--_b` é a grossura dela, e `--_r`, o canto.
const meio = "calc(50% - var(--_b) / 2)", depois = "calc(50% + var(--_b) / 2 + 2px)", vao = "calc(100% - var(--_b) - 4px)";
/** O canto redondo fica na ponta: em cima, à direita, embaixo ou à esquerda. */
const cantos = ["var(--_r) var(--_r) 0 0", "0 var(--_r) var(--_r) 0", "0 0 var(--_r) var(--_r)", "var(--_r) 0 0 var(--_r)"];

/** Como um valor inicial vira o final, parte por parte. */
export const WaterfallChart = forwardRef<HTMLElement, WaterfallChartProps>(function WaterfallChart({
  steps, orientation = "auto", connectors = true, baseline = "zero", formatValue = formato.format, formatLabel = formatValue, summary,
  selectedId, defaultSelectedId = null, onSelectedChange, status = "ready", colors, labels, classNames: c = {}, onKeyDownCapture, ...props
}, ref) {
  const t = { ...padrao, ...labels }, quadro = useRef<HTMLDivElement>(null), porTecla = useRef(false);
  const [sobre, setSobre] = useState<number | null>(null), [propria, setPropria] = useState(defaultSelectedId);
  const partes = useMemo(() => somar(steps), [steps]), { de, ate, base } = useMemo(() => eixo(partes, baseline), [partes, baseline]);
  const id = selectedId === undefined ? propria : selectedId, achada = partes.findIndex(p => p.passo.id === id), escolhida = achada < 0 ? null : achada;
  // Os dados podem encurtar com o ponteiro parado sobre uma parte que saiu.
  const lida = sobre !== null && sobre < partes.length ? sobre : null, ativo = lida ?? escolhida;

  const escolher = (i: number) => {
    const novo = i === escolhida ? null : partes[i]!.passo.id;
    setPropria(novo);
    onSelectedChange?.(novo);
  };
  // Antes da Moldura, que trata as setas e o Esc da leitura.
  const teclar = (e: KeyboardEvent<HTMLElement>) => {
    onKeyDownCapture?.(e);
    porTecla.current = true;
    const area = quadro.current?.parentElement;
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || !area?.contains(e.target as Node)) return;
    if ((e.key === "Enter" || e.key === " ") && ativo !== null) { e.preventDefault(); if (!e.repeat) escolher(ativo); }
    else if (e.key === "Escape" && lida === null && escolhida !== null) escolher(escolhida);
    else if (/^Arrow(Up|Down)$/.test(e.key) && "deitado" in quadro.current!.dataset) {
      e.preventDefault();
      area.dispatchEvent(new window.KeyboardEvent("keydown", { key: e.key === "ArrowDown" ? "ArrowRight" : "ArrowLeft", bubbles: true, cancelable: true }));
    }
  };
  useEffect(() => { if (porTecla.current && ativo !== null) quadro.current?.children[ativo]?.scrollIntoView?.({ block: "nearest", inline: "nearest" }); }, [ativo]);

  const alerta = partes.filter(p => p.difere).map(p => `"${p.passo.label}" veio com ${p.ate}, mas a soma dá ${p.soma}`).join("; ");
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" && alerta) console.warn(`WaterfallChart "${props.label}": ${alerta}. O gráfico mostra o valor informado.`);
  }, [alerta, props.label]);

  const nivel = (v: number, f = formatValue) => (v < 0 ? "−" : "") + f(Math.abs(v)), mudou = (v: number, f = formatValue) => (v > 0 ? "+" : "") + nivel(v, f);
  const valorDe = (p: Parte, f?: typeof formatValue) => p.tipo === "missing" ? "–" : p.tipo === "total" ? nivel(p.ate, f) : mudou(p.passo.value!, f);
  const lerParte = (p: Parte, i: number) => {
    const frase = p.passo.detail ?? (p.tipo === "missing" ? t.missing : p.tipo === "total" ? "" : t.change(nivel(p.de), nivel(p.ate)));
    return [p.passo.label + (frase && `: ${frase}`), i === escolhida && t.selected].filter(Boolean).join(", ");
  };
  const inicio = partes[0], fim = partes.at(-1), atual = ativo === null ? undefined : partes[ativo];
  const [valor, detalhe] = atual ? [valorDe(atual), lerParte(atual, ativo!)]
    : summary ? [summary.value, summary.detail]
    : inicio?.tipo === "total" && partes.length > 1 ? [mudou(fim!.ate - inicio.ate), t.change(nivel(inicio.ate), nivel(fim!.ate))]
    : [nivel(fim?.ate ?? 0), fim?.passo.label ?? ""];
  const frase = Math.max(0, ...partes.map(p => lerParte(p, escolhida ?? -1).length)) + (escolhida === null ? 0 : t.selected.length);
  const cor = (p: Parte) => {
    const i = p.tipo === "increase" ? 0 : p.tipo === "decrease" ? 1 : 2;
    // Um pouco da cor do texto leva o laranja a 3:1 com o fundo também no tema claro.
    return p.passo.color ?? colors?.[i] ?? (i === 2 ? "color-mix(in oklab, var(--g-accent) 25%, var(--g-muted))" : `color-mix(in oklab, ${corDaSerie(i)} 80%, var(--g-text))`);
  };

  const desenhar = (largura: number, altura: number) => {
    const rotulos = partes.map(p => valorDe(p, formatLabel)), nomes = partes.map(p => p.passo.label);
    const coluna = Math.min(120, Math.max(44, maior([...rotulos, ...nomes.flatMap(n => n.split(/\s+/))]) + 6)), cabe = largura / partes.length;
    const deitado = orientation === "horizontal" || (orientation === "auto" && (cabe < coluna || maior(nomes) > cabe * 1.7));
    const pct = (v: number) => `${((v - de) / (ate - de)) * 100}%`, sim = (v: boolean) => (v ? "" : undefined);
    // Um valor escrito embaixo da barra precisa de lugar quando ela chega perto do chão.
    const folga = partes.some(p => p.ate < (p.tipo === "total" ? base : p.de) && p.ate - de < (ate - de) * 0.14);
    const razao = (frase * 6.9) / (largura - 44), linhas = razao <= 1 ? 1 : Math.ceil(razao * 1.06);
    // O texto deitado alinha com o título, e o contorno da escolhida passa por fora.
    const [grade, celula, trilho, eixoDosTotais]: CSSProperties[] = deitado
      ? [{ minHeight: altura, gridTemplateColumns: "fit-content(38%) minmax(0, 1fr) auto", columnGap: 12, marginInline: props.appearance === "none" ? undefined : -6 }, { gridColumn: "1 / -1", gridTemplateColumns: "subgrid", paddingInline: 6 }, {}, { left: pct(base), insetBlock: 0 }]
      : [{ height: altura, gridTemplateRows: "minmax(0, 1fr) auto", gridAutoFlow: "column", gridAutoColumns: `minmax(${coluna}px, 1fr)` }, { gridRow: "1 / -1", gridTemplateRows: "subgrid" }, { margin: `22px 0 ${folga ? 20 : 0}px` }, { bottom: pct(base), insetInline: 0 }];
    return <>
      <div ref={el => { quadro.current = el; el?.closest("section")?.style.setProperty("--_linhas", `${linhas}`); }} tabIndex={-1} className={styles.quadro} data-deitado={sim(deitado)} data-lendo={sim(ativo !== null)} style={grade}>
        {partes.map((p, i) => {
          const origem = p.tipo === "total" ? base : p.de, desce = p.ate < origem, corta = base !== 0 && p.tipo === "total", minimo = p.ate === origem ? 1 : 3;
          const inicio = desce ? `calc(100% - ${pct(origem)})` : pct(origem), tamanho = `${(Math.abs(p.ate - origem) / (ate - de)) * 100}%`;
          const rotulo = <span className={juntar(styles.valor, c.amount)} style={deitado ? undefined : { [desce ? "top" : "bottom"]: "calc(100% + 3px)" }}>{rotulos[i]}</span>;
          return (
            <div key={p.passo.id} className={juntar(styles.parte, c.step)} style={celula} data-parte={p.passo.id} data-tipo={p.tipo} data-ativa={sim(i === ativo)} data-escolhida={sim(i === escolhida)} onPointerEnter={() => { porTecla.current = false; setSobre(i); }} onClick={() => escolher(i)}>
              <span className={juntar(styles.nome, c.name)}>{p.passo.label}</span>
              <div className={styles.trilho} style={trilho}>
                <span className={styles.fio} style={{ ...eixoDosTotais, borderStyle: base ? "dashed" : undefined }} />
                {connectors && i < partes.length - 1 ? <span className={juntar(styles.fio, c.connector)} style={deitado ? { left: pct(p.ate), top: depois, height: vao } : { bottom: pct(p.ate), left: depois, width: vao }} /> : null}
                <div className={styles.barra} data-sentido={desce ? "down" : "up"}
                  style={deitado ? { [desce ? "right" : "left"]: inicio, width: tamanho, minWidth: minimo, top: meio, height: "var(--_b)" } : { [desce ? "top" : "bottom"]: inicio, height: tamanho, minHeight: minimo, left: meio, width: "var(--_b)" }}>
                  {p.tipo === "missing" ? null : <i className={juntar(styles.tinta, c.bar)} data-corte={sim(corta)} style={{
                    background: cor(p), borderRadius: cantos[(deitado ? 1 : 0) + (desce ? 2 : 0)],
                    mask: corta ? `linear-gradient(${(deitado ? 98 : 8) + (base < 0 ? 180 : 0)}deg, #000 10px, #0000 0 13px, #000 0)` : undefined,
                  }} />}
                  {deitado ? null : rotulo}
                </div>
              </div>
              {deitado ? rotulo : null}
            </div>
          );
        })}
      </div>
      {base !== 0 ? <p className={juntar(styles.nota, c.note)}>{t.baseline(nivel(base))}</p> : null}
    </>;
  };

  return (
    <Moldura {...props} ref={ref} status={status === "ready" && !partes.length ? "empty" : status} labels={labels} classNames={{ ...c, detail: juntar(styles.frase, c.detail) }}
      valor={valor!} detalhe={detalhe!} total={partes.length} ativo={ativo} aoMudar={setSobre} onKeyDownCapture={teclar}
      tabela={{ colunas: [t.step, t.amount, t.running], linhas: partes.map(p => [p.passo.label, valorDe(p), nivel(p.ate)]) }}>
      {desenhar}
    </Moldura>
  );
});
