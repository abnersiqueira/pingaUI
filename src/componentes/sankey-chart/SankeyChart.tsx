"use client";

import { forwardRef, memo, useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type SyntheticEvent } from "react";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";
import { corDaSerie, numero } from "../../graficos/escala";
import { Moldura, type ChartBaseProps, type ChartLabels, type ChartPart } from "../../graficos/Moldura";
import { juntar } from "../../pecas/aparencia";
import { contorno, dispor, montar, trajeto, type Faixa, type Grafo, type No, type Plano, type SankeyLink, type SankeyNode } from "./disposicao";
import styles from "./sankey-chart.module.css";

export type { SankeyLink, SankeyNode };
/** Um nó, ou uma ligação pelas duas pontas. */
export type SankeySelection = { node: string } | { source: string; target: string };
export type SankeyPart = Exclude<ChartPart, "legend"> | "node" | "link" | "label" | "note";
export interface SankeyLabels extends ChartLabels {
  /** Colunas da tabela. */
  columns: [path: string, value: string, share: string];
  path: (source: string, target: string) => string;
  /** A leitura sem nada apontado. */
  summary: (biggest: string, share: string) => string;
  node: (name: string, share: string) => string;
  /** Depois da leitura do nó, quando a entrada e a saída são diferentes. */
  imbalance: (enters: string, leaves: string) => string;
  link: (source: string, target: string, ofSource: string, ofTarget: string) => string;
  selected: string;
  /** Aviso das ligações que formam ciclo. */
  hidden: (count: number) => string;
}
const padrao: Omit<SankeyLabels, keyof ChartLabels> = {
  columns: ["Caminho", "Valor", "Da origem"],
  path: (de, para) => `${de} para ${para}`,
  summary: (nome, parte) => `${nome} é a maior origem, ${parte} do total`,
  node: (nome, parte) => `${nome}, ${parte} do total`,
  imbalance: (entra, sai) => `Entram ${entra} e saem ${sai}`,
  link: (de, para, daOrigem, doDestino) => `De ${de} para ${para}, ${daOrigem} da origem e ${doDestino} do destino`,
  selected: "Fixado",
  hidden: n => n === 1 ? "1 ligação que volta ficou fora do desenho. Ela está na tabela." : `${n} ligações que voltam ficaram fora do desenho. Elas estão na tabela.`,
};

export interface SankeyChartProps extends Omit<ChartBaseProps, "colors" | "labels" | "classNames"> {
  nodes: SankeyNode[];
  links: SankeyLink[];
  /** Depois do número grande, como "conversas". */
  unit?: string;
  formatValue?: (value: number) => string;
  /** A leitura sem nada apontado, no lugar da maior origem. */
  summary?: string;
  /** Uma lista, aplicada conforme `colorBy`, ou uma cor por `id` de nó. Quem fica sem cor é neutro. */
  colors?: string[] | Record<string, string>;
  /** De quem a faixa pega a cor. Em `node`, todo nó tem a sua, e a faixa leva a da origem. */
  colorBy?: "source" | "target" | "layer" | "node";
  /** `auto`: na horizontal, e na vertical quando as camadas não cabem na largura. */
  orientation?: "auto" | "horizontal" | "vertical";
  /** `auto` reduz os cruzamentos; `data` mantém a ordem de `nodes`. */
  order?: "auto" | "data";
  selected?: SankeySelection | null;
  defaultSelected?: SankeySelection | null;
  onSelectedChange?: (selected: SankeySelection | null) => void;
  labels?: Partial<SankeyLabels>;
  classNames?: Partial<Record<SankeyPart, string>>;
}

const neutra = "var(--_neutra)", faixaNeutra = "var(--_faixa-neutra)", letra = 7;
// Um formatador só para tudo: criar um por número levava metade do tempo de montagem.
const formato = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 }), numeroPadrao = (v: number) => formato.format(v), inteiro = numero(), decimal = numero(1);
const parte = (v: number, de: number) => de ? `${(v > 0 && v / de < 0.1 ? decimal : inteiro)((100 * v) / de)}%` : "–";
const chave = (s: SankeySelection | null | undefined) => !s ? "" : "node" in s ? JSON.stringify(s.node) : JSON.stringify([s.source, s.target]);
const escolhaDe = (alvo: No | Faixa): SankeySelection => "de" in alvo ? { source: alvo.de.id, target: alvo.para.id } : { node: alvo.id };

function pintar(grafo: Grafo, colors: SankeyChartProps["colors"], por: NonNullable<SankeyChartProps["colorBy"]>) {
  const cores = new Map<No, string>();
  if (colors && !Array.isArray(colors)) for (const no of grafo.nos) { if (colors[no.id]) cores.set(no, colors[no.id]!); }
  else {
    const paleta = colors ?? [0, 1, 2, 3].map(i => corDaSerie(i)), sentido = por === "target" ? -1 : 1;
    // Na ordem dos dados, e não na do desenho: a cor de um nó não muda quando os valores mudam.
    grafo.nos.filter(no => por === "source" ? no.saem.length : por === "target" ? no.entram.length : true)
      .sort((a, b) => sentido * (a.camada - b.camada) || a.indice - b.indice)
      .forEach((no, i) => { const cor = paleta[por === "layer" ? no.camada : i]; if (cor) cores.set(no, cor); });
  }
  const faixa = (f: Faixa) => {
    const de = cores.get(f.de), para = cores.get(f.para);
    return (por === "target" ? para ?? de : de ?? para) ?? faixaNeutra;
  };
  return { no: (no: No) => cores.get(no) ?? neutra, faixa };
}

/** De onde vem e para onde vai cada parte de um volume. */
export const SankeyChart = forwardRef<HTMLElement, SankeyChartProps>(function SankeyChart({
  nodes, links, unit = "", formatValue = numeroPadrao, summary, colors, colorBy = "source", orientation = "auto", order = "auto",
  selected, defaultSelected = null, onSelectedChange, height = 300, status = "ready", labels, classNames: c = {}, style, onKeyDown, ...props
}, ref) {
  const t = { ...padrao, ...labels };
  const grafo = useMemo(() => montar(nodes, links, order), [nodes, links, order]);
  const cores = useMemo(() => pintar(grafo, colors, colorBy), [grafo, colors, colorBy]);
  const [interna, setInterna] = useState(defaultSelected), [largura, setLargura] = useState(0);
  // `base` é o nó de onde as setas continuam quando a leitura está em uma ligação dele.
  const [ativo, setAtivo] = useState<{ item: SankeySelection; base: string; tecla?: boolean } | null>(null);
  const escolhida = selected === undefined ? interna : selected;
  const achar = (s: SankeySelection | null | undefined): No | Faixa | undefined => s ? "node" in s ? grafo.nos.find(no => no.id === s.node) : grafo.faixas.find(f => f.de.id === s.source && f.para.id === s.target) : undefined;
  const escolher = (item: SankeySelection | null) => {
    const nova = item && chave(item) === chave(escolhida) ? null : item;
    setInterna(nova);
    onSelectedChange?.(nova);
  };

  const problemas = grafo.problemas.join("; ");
  useEffect(() => { if (process.env.NODE_ENV !== "production" && problemas) console.warn(`SankeyChart: ${problemas}`); }, [problemas]);

  const ler = (alvo: No | Faixa) => "de" in alvo
    ? t.link(alvo.de.nome, alvo.para.nome, parte(alvo.valor, alvo.de.valor), parte(alvo.valor, alvo.para.valor))
    : t.node(alvo.nome, parte(alvo.valor, grafo.total)) + (alvo.entra && alvo.sai && Math.abs(alvo.entra - alvo.sai) > alvo.valor * 1e-9 ? `. ${t.imbalance(formatValue(alvo.entra), formatValue(alvo.sai))}` : "");
  const fixado = achar(escolhida), alvo = achar(ativo?.item) ?? fixado;
  const maior = grafo.nos.filter(no => no.valor > no.entra).reduce<No | null>((m, no) => m && m.valor - m.entra >= no.valor - no.entra ? m : no, null);
  const detalhe = alvo ? (alvo === fixado ? `${t.selected}. ` : "") + ler(alvo) : summary ?? (maior ? t.summary(maior.nome, parte(maior.valor - maior.entra, grafo.total)) : "");
  // A leitura mais longa já tem lugar no cabeçalho: se ele crescesse, o desenho fugiria do ponteiro.
  const maisLonga = useMemo(() => Math.max(0, ...[...grafo.nos, ...grafo.faixas].map(a => ler(a).length)) + t.selected.length + 2, [grafo, labels, formatValue]);
  const linhas = largura ? Math.ceil((maisLonga * letra) / Math.max(120, largura - 56)) : 1;

  const teclar = (e: KeyboardEvent<HTMLElement>) => {
    onKeyDown?.(e);
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === "Escape" && fixado) { e.stopPropagation(); escolher(null); return; }
    const base = grafo.nos.find(no => no.id === ativo?.base);
    if (!ativo || !base || (e.target as HTMLElement).getAttribute("role") !== "group") return;
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); escolher(ativo.item); }
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const lista = [base, ...base.saem, ...base.entram], i = lista.findIndex(a => chave(escolhaDe(a)) === chave(ativo.item));
    setAtivo({ item: escolhaDe(lista[(i + (e.key === "ArrowDown" ? 1 : -1) + lista.length) % lista.length]!), base: base.id, tecla: true });
  };

  const pronto = (status === "ready" || status === "refreshing") && !grafo.faixas.length ? "empty" : status;
  return (
    <Moldura ref={ref} {...props} height={height} status={pronto} labels={labels} classNames={{ ...c, detail: juntar(styles.detalhe, c.detail), plot: juntar(styles.area, c.plot), table: juntar(styles.tabela, c.table) }}
      style={{ ...style, "--_linhas": linhas } as CSSProperties} onKeyDown={teclar}
      valor={[formatValue(alvo ? alvo.valor : grafo.total), unit].filter(Boolean).join(" ")} detalhe={detalhe}
      tabela={{ colunas: t.columns, linhas: grafo.todas.map(f => [t.path(f.de.nome, f.para.nome), formatValue(f.valor), parte(f.valor, f.de.valor)]) }}
      total={grafo.nos.length} ativo={ativo ? grafo.nos.findIndex(no => no.id === ativo.base) : null}
      aoMudar={i => setAtivo(i === null ? null : { item: { node: grafo.nos[i]!.id }, base: grafo.nos[i]!.id, tecla: true })}>
      {(largura, altura) => (
        <>
          <Desenho {...{ grafo, cores, largura, altura, orientation, formatValue, alvo, fixado, estilo: style }} tecla={Boolean(ativo?.tecla)} aoMedir={setLargura}
            aoApontar={a => { if (chave(a && escolhaDe(a)) !== chave(ativo?.item)) setAtivo(a && { item: escolhaDe(a), base: ("de" in a ? a.de : a).id }); }}
            aoEscolher={a => { if (a || fixado) escolher(a && escolhaDe(a)); }} classeNo={c.node} classeFaixa={c.link} classeRotulo={c.label} />
          {grafo.voltas.length ? <p className={juntar(styles.nota, c.note)}>{t.hidden(grafo.voltas.length)}</p> : null}
        </>
      )}
    </Moldura>
  );
});

interface DesenhoProps {
  grafo: Grafo; cores: ReturnType<typeof pintar>; largura: number; altura: number; orientation: "auto" | "horizontal" | "vertical"; formatValue: (v: number) => string;
  alvo?: No | Faixa; fixado?: No | Faixa; estilo?: CSSProperties; tecla: boolean;
  aoMedir: (largura: number) => void; aoApontar: (alvo: No | Faixa | null) => void; aoEscolher: (alvo: No | Faixa | null) => void;
  classeNo?: string; classeFaixa?: string; classeRotulo?: string;
}

interface Montagem { plano: Plano; vertical: boolean; no: number; recuo: number; w: number; h: number; rotulos: { no: No; valor: string; style: CSSProperties; lado: "antes" | "depois" | "meio"; uma: boolean }[] }

const barra = (vertical: boolean, x: number, y: number, w: number, h: number) => vertical ? { x: y, y: x, width: Math.max(1, h), height: w } : { x, y, width: w, height: Math.max(1, h) };

const mover = ({ vertical, recuo }: Montagem) => vertical ? `translate(0 ${recuo})` : `translate(${recuo} 0)`;

/** Escolhe a orientação, reserva o lugar dos nomes e posiciona tudo. */
function encaixar(grafo: Grafo, largura: number, altura: number, orientation: DesenhoProps["orientation"], medidas: { no: number; espaco: number }, formatValue: (v: number) => string): Montagem {
  const { camadas } = grafo, ultima = camadas - 1, { no, espaco } = medidas;
  const valores = new Map(grafo.nos.map(n => [n, formatValue(n.valor)])), porCamada = Array.from({ length: camadas }, (_, i) => grafo.nos.filter(n => n.camada === i));
  const maisCheia = Math.max(...porCamada.map(l => l.length)), pontas = [porCamada[0]!, porCamada[ultima]!];
  const duasLinhas = Math.max(...pontas.map(l => l.length)) * 40 <= altura;
  const texto = (n: No, juntos: boolean) => letra * (juntos ? n.nome.length + valores.get(n)!.length + 1 : Math.max(n.nome.length, valores.get(n)!.length));
  // O nome comprido da ponta cede lugar antes de o fluxo virar ou rolar.
  const passoMinimo = camadas < 4 ? 56 : Math.min(104, Math.max(...porCamada.slice(1, -1).flat().map(n => texto(n, true))) + 14);
  const limite = Math.min(largura * 0.27, 180, Math.max(72, (largura - no - ultima * passoMinimo) / 2 - 10));
  const lados = pontas.map(l => Math.ceil(Math.min(limite, Math.max(...l.map(n => texto(n, !duasLinhas))))) + 10);
  const minimo = lados[0]! + lados[1]! + no + ultima * passoMinimo;
  const vertical = orientation === "vertical" || (orientation === "auto" && largura < minimo && maisCheia * 44 <= largura * 0.65);

  if (vertical) {
    const recuo = 38, ao = Math.max(altura - 2 * recuo, ultima * 92 + no);
    const cabe = Math.max(44, Math.min(110, (largura * 0.65) / maisCheia)), larg = (n: No) => Math.min(cabe, texto(n, false) + 6);
    const plano = dispor(grafo, { ao, atraves: largura, no, espaco, rotulos: (n, h) => { const s = Math.max(2, (larg(n) - h) / 2); return [s, s]; } });
    const uma = porCamada.map((_, c) => plano.nos.every(p => p.no.camada !== c || p.h > texto(p.no, true) + 8));
    return {
      plano, vertical, no, recuo, w: plano.atraves, h: ao + 2 * recuo,
      rotulos: plano.nos.map(({ no: n, x, y, h }) => {
        const junta = uma[n.camada]!, w = Math.max(larg(n), Math.min(h, texto(n, junta) + 8));
        return { no: n, valor: valores.get(n)!, lado: "meio", uma: junta, style: { left: y + h / 2 - w / 2, width: w, top: recuo + x + (n.camada === ultima ? no + 3 : junta ? -19 : -35) } };
      }),
    };
  }
  const w = Math.max(largura, minimo), ao = w - lados[0]! - lados[1]!, linha = duasLinhas ? 34 : 16, passo = (ao - no) / Math.max(1, ultima);
  const naPonta = (n: No) => n.camada === 0 || n.camada === ultima;
  const plano = dispor(grafo, { ao, atraves: altura, no, espaco, rotulos: (n, h) => { const s = Math.max(2, (linha - h) / 2); return naPonta(n) ? [s, s] : [18, 2]; } });
  return {
    plano, vertical, no, recuo: lados[0]!, w, h: plano.atraves,
    rotulos: plano.nos.map(({ no: n, x, y, h }) => {
      const valor = valores.get(n)!, top = y + h / 2 - linha / 2;
      if (n.camada === 0) return { no: n, valor, lado: "antes", uma: !duasLinhas, style: { left: 0, width: lados[0]! - 10, top } };
      if (n.camada === ultima) return { no: n, valor, lado: "depois", uma: !duasLinhas, style: { left: w - lados[1]! + 10, width: lados[1]! - 10, top } };
      // No meio, o nome fica no espaço acima do nó, e só avança sobre a camada vizinha se ela for uma ponta.
      const cabe = Math.min(...[n.camada - 1, n.camada + 1].map(v => v === 0 || v === ultima ? 2 * passo - 2 * no : passo - 6)), largo = Math.min(cabe, texto(n, true) + 8);
      return { no: n, valor, lado: "meio", uma: true, style: { left: lados[0]! + x + no / 2 - largo / 2, width: largo, top: y - 18 } };
    }),
  };
}

function Desenho({ grafo, cores, largura, altura, orientation, formatValue, alvo, fixado, estilo, tecla, aoMedir, aoApontar, aoEscolher, classeNo, classeFaixa, classeRotulo }: DesenhoProps) {
  const caixa = useRef<HTMLDivElement>(null);
  const [medidas, setMedidas] = useState({ no: 8, espaco: 24 });
  // O navegador resolve as variáveis em px, qualquer que seja a unidade.
  useIsoLayoutEffect(() => {
    aoMedir(largura);
    const css = getComputedStyle(caixa.current!), no = Number.parseFloat(css.rowGap) || 8, espaco = Number.parseFloat(css.columnGap), novo = { no, espaco: Number.isNaN(espaco) ? 24 : espaco };
    setMedidas(m => m.no === novo.no && m.espaco === novo.espaco ? m : novo);
  }, [largura, grafo, estilo]);
  const m = useMemo(() => encaixar(grafo, largura, altura, orientation, medidas, formatValue), [grafo, largura, altura, orientation, medidas, formatValue]);
  const luz = useMemo(() => alvo && trajeto(grafo, alvo), [grafo, alvo]);
  const { plano, vertical, no, recuo, w, h } = m;

  useIsoLayoutEffect(() => {
    const area = caixa.current!.parentElement!, posto = alvo && plano.nos.find(n => n.no === ("de" in alvo ? alvo.de : alvo));
    if (tecla && posto && area.scrollWidth > area.clientWidth) area.scrollLeft = (vertical ? posto.y + posto.h / 2 : recuo + posto.x) - area.clientWidth / 2;
  }, [tecla, alvo, plano]);

  const doEvento = (e: SyntheticEvent) => {
    const { n, l } = (e.target as Element).closest<HTMLElement>("[data-n], [data-l]")?.dataset ?? {};
    return n ? grafo.nos[Number(n)]! : l ? grafo.faixas[Number(l)]! : null;
  };
  return (
    <div ref={caixa} className={styles.desenho} style={{ width: w, height: h }} onPointerOver={e => aoApontar(doEvento(e))} onClick={e => aoEscolher(doEvento(e))}>
      {/* Em SVG próprio, o navegador só muda a opacidade do que já pintou. */}
      <svg width={w} height={h} aria-hidden="true" className={styles.fundo} data-apagado={luz ? "" : undefined}>
        <Fundo {...{ m, grafo, cores, classeNo, classeFaixa }} />
      </svg>
      {luz ? (
        <svg width={w} height={h} aria-hidden="true" className={styles.luz} data-luz="">
          <g transform={mover(m)}>
            {plano.faixas.map(({ faixa, pontos, espessura }, i) => {
              const quanto = luz.faixas.get(faixa);
              return quanto ? <path key={i} d={contorno(pontos, Math.max(0.75, espessura * quanto), vertical)} style={{ fill: cores.faixa(faixa) }} data-fixado={faixa === fixado || undefined} /> : null;
            })}
            {plano.nos.map(p => {
              const quanto = luz.nos.get(p.no);
              return quanto ? <rect key={p.no.id} className={styles.no} {...barra(vertical, p.x, p.y, no, p.h * quanto)} style={{ fill: cores.no(p.no) }} data-fixado={p.no === fixado || undefined} /> : null;
            })}
          </g>
        </svg>
      ) : null}
      {m.rotulos.map(({ no, valor, style, lado, uma }) => (
        <span key={no.id} className={juntar(styles.rotulo, classeRotulo)} style={style} data-n={grafo.nos.indexOf(no)} data-lado={lado} data-linhas={uma ? 1 : 2} data-fora={luz && !luz.nos.has(no) ? "" : undefined}>
          <b>{no.nome}</b> <span>{valor}</span>
        </span>
      ))}
    </div>
  );
}

/** O que não muda ao apontar. */
const Fundo = memo(function Fundo({ m, grafo, cores, classeNo, classeFaixa }: { m: Montagem } & Pick<DesenhoProps, "grafo" | "cores" | "classeNo" | "classeFaixa">) {
  const { plano, vertical, no } = m;
  // As finas por cima, para continuarem à vista e ao alcance.
  const faixas = useMemo(() => plano.faixas.map((f, i) => ({ ...f, i, d: contorno(f.pontos, Math.max(0.75, f.espessura), vertical) })).sort((a, b) => b.espessura - a.espessura), [plano, vertical]);
  return (
    <g transform={mover(m)}>
      {faixas.map(({ faixa, d, i }) => <path key={i} className={classeFaixa} data-l={i} d={d} style={{ fill: cores.faixa(faixa) }} />)}
      {plano.nos.map(({ no: n, x, y, h }, i) => {
        // A área de toque vai até o meio do caminho para o vizinho, sem passar por cima dele.
        const antes = plano.nos[i - 1], depois = plano.nos[i + 1], meio = y + h / 2;
        const de = Math.max(Math.min(y, meio - 22), antes?.no.camada === n.camada ? (antes.y + antes.h + y) / 2 : -Infinity), ate = Math.min(Math.max(y + h, meio + 22), depois?.no.camada === n.camada ? (y + h + depois.y) / 2 : Infinity);
        return (
          <g key={n.id} data-n={i}>
            <rect className={juntar(styles.no, classeNo)} data-no={n.id} {...barra(vertical, x, y, no, h)} style={{ fill: cores.no(n) }} />
            <rect {...barra(vertical, x - 10, de, no + 20, ate - de)} fill="transparent" />
          </g>
        );
      })}
    </g>
  );
});
