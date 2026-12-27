"use client";

import { useId, useMemo, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";
import { caminho, marcas, type Ponto } from "../../graficos/escala";
import type { ForecastPlace } from "./datas";
import { entre, linha, trechos, type ForecastRange, type Serie } from "./geometria";
import styles from "./forecast-chart.module.css";

/** Largura de um texto do eixo, em px, sem medir na página: sobra um pouco. */
const larguraDe = (texto: string) => texto.length * 6.8;
const naTela = (v: number) => Number(v.toFixed(2));

/** Quando o desenho muda, o anterior sai aos poucos por baixo do novo, que já vale. Só o que chegou a mais não deixa rastro. */
function Rastro({ chave, quadro, children }: { chave: string; quadro: string; children: ReactNode }) {
  const antes = useRef({ chave, quadro, children }), [velho, setVelho] = useState<{ n: number; desenho: ReactNode } | null>(null);
  useIsoLayoutEffect(() => {
    const a = antes.current;
    antes.current = { chave, quadro, children };
    if (a.quadro !== quadro) setVelho(null);
    else if (!chave.startsWith(a.chave)) setVelho(v => ({ n: (v?.n ?? 0) + 1, desenho: a.children }));
  }, [chave, quadro, children]);
  return <>{velho ? <g key={velho.n} data-saindo="" className={styles.saindo} onAnimationEnd={() => setVelho(null)}>{velho.desenho}</g> : null}{children}</>;
}

interface DesenhoProps {
  serie: Serie; datas: string[]; largura: number; altura: number; hoje: number; ativo: number | null; aoMudar: (i: number) => void;
  reta: boolean; faixas: boolean; grade: boolean; zero: boolean; cores: string[]; nome: string;
  valorEm: (v: number, onde: ForecastPlace) => string; dataEm: (d: string, onde: ForecastPlace) => string;
  /** A leitura mais comprida: reserva a altura, para o desenho não descer enquanto o ponteiro anda. */
  maisLonga: string;
}

export function Desenho({ serie, datas, largura, altura, hoje, ativo, aoMudar, reta, faixas, grade, zero, cores, nome, valorEm, dataEm, maisLonga }: DesenhoProps) {
  const id = useId().replace(/\W/g, ""), svg = useRef<SVGSVGElement>(null);
  const { total, real, previsto, ultimo } = serie;

  useIsoLayoutEffect(() => {
    const p = svg.current!.closest("section")!.querySelector<HTMLElement>("h3 ~ p")!, texto = p.firstChild!, atual = texto.nodeValue;
    p.style.minHeight = "";
    texto.nodeValue = maisLonga;
    const maior = p.offsetHeight;
    texto.nodeValue = atual;
    p.style.minHeight = `${maior}px`;
  }, [largura, maisLonga]);

  const m = useMemo(() => {
    let min = zero ? 0 : Infinity, max = zero ? 0 : -Infinity;
    for (const s of [real, previsto, serie.meta, serie.anterior, ...(faixas ? serie.faixas : [])]) for (const v of s.flat()) if (v !== null) { min = Math.min(min, v); max = Math.max(max, v); }
    const ticks = marcas(min, max, Math.max(2, Math.round(altura / 58))), de = ticks[0]!, ate = ticks.at(-1)!;
    const amostra = datas.filter((_, i) => i % Math.ceil(total / 24) === 0).map(d => larguraDe(dataEm(d, "axis")));
    const rotulo = Math.max(...amostra), meio = Math.min(rotulo / 2, 30);
    const L = Math.min(Math.max(meio, 10 + Math.max(...ticks.map(v => larguraDe(valorEm(v, "axis"))))), largura * 0.4);
    const direita = largura - Math.max(14, meio), topo = 14, base = altura - 28, passo = total > 1 ? (direita - L) / (total - 1) : 0;
    const x = (i: number) => (total > 1 ? L + i * passo : (L + direita) / 2), y = (v: number) => base - ((v - de) / (ate - de)) * (base - topo);
    return { ticks, rotulo, L, direita, topo, base, passo, x, y, linhaZero: naTela(y(Math.min(Math.max(0, de), ate))), corta: de < 0 && ate > 0 };
  }, [serie, datas, largura, altura, faixas, zero, valorEm, dataEm]);
  const { L, direita, topo, base, passo, x, y, rotulo } = m;

  const desenho = useMemo(() => {
    const direta = reta || total > largura; // com mais de um ponto por pixel, a curva não aparece
    const pontos = (s: (number | null)[]) => trechos(total, i => s[i]!).map(p => p.map(([i, v]): Ponto => [x(i), y(v)]));
    const liga = (i: number) => i === ultimo && previsto[i] === null && previsto[i + 1] != null; // a previsão parte do último realizado
    const vaoPrevisto = previsto.map((v, i) => v ?? (liga(i) ? real[i]! : null));
    const cones = !faixas ? [] : serie.faixas.map(f => trechos(total, (i): ForecastRange | null => f[i] ?? (liga(i) && f[i + 1] ? [real[i]!, real[i]!] : null)).map(t => {
      const p = t.length > 1 ? t.map(([i, v]) => [x(i), v] as const) : [-5, 5].map(d => [x(t[0]![0]) + d, t[0]![1]] as const);
      return entre(p.map(([a, v]) => [a, y(v[1])]), p.map(([a, v]) => [a, y(v[0])]), direta);
    }).join(""));
    const feitos = pontos(real), noFim = previsto.findLastIndex(v => v !== null);
    const area = feitos.filter(p => p.length > 1).map(p => `${caminho(p, direta)}L${naTela(p.at(-1)![0])},${m.linhaZero}L${naTela(p[0]![0])},${m.linhaZero}Z`).join("");
    const chave = (s: (number | null)[], extra: (i: number) => unknown = () => "") => s.map((v, i) => (v === null ? "" : `${naTela(x(i))},${naTela(y(v))},${extra(i)};`)).join("");
    const meta = linha(pontos(serie.meta), true), anterior = linha(pontos(serie.anterior), direta), quadro = `${largura}x${altura}`;
    // O nome fica embaixo, onde a previsão deixa lugar; se ela passa por ali, sobe.
    const baixas = [...previsto, ...(faixas ? serie.faixas.flatMap(f => f.map(v => v && v[0])) : [])].reduce<number>((a, v) => (v === null ? a : Math.max(a, y(v))), 0);
    const inicioDoNome = (ultimo < 0 ? L : x(ultimo)) + 12;
    return <>
      <defs>
        {/* A chave por largura faz a cortina nascer no lugar quando a caixa muda de tamanho. */}
        <clipPath id={`${id}c`}><rect key={largura} className={styles.cortina} x="-20" y="-20" width={largura + 40} height={altura + 40} style={{ transform: `translateX(${naTela((noFim < 0 ? L : x(noFim)) - largura - 12)}px)` }} /></clipPath>
      </defs>
      {m.ticks.map(v => <g key={v}>
        {grade ? <path data-linha="grade" className={styles.grade} d={`M${L},${naTela(y(v))}H${direita}`} /> : null}
        <text data-eixo="y" x={L - 10} y={y(v) + 4} textAnchor="end">{valorEm(v, "axis")}</text>
      </g>)}
      {m.corta ? <path data-zero="" className={styles.zero} d={`M${L},${m.linhaZero}H${direita}`} /> : null}
      <g clipPath={`url(#${id}c)`}>
        <Rastro quadro={quadro} chave={chave(previsto, i => (faixas ? serie.faixas.map(f => f[i]) : ""))}>
          {cones.map((d, k) => <path key={k} data-linha="faixa" className={styles.faixa} d={d} />)}
          {serie.temPrevisto ? <path data-linha="previsao" className={styles.previsao} d={linha(trechos(total, i => vaoPrevisto[i]!).map(p => p.map(([i, v]): Ponto => [x(i), y(v)])), direta)} /> : null}
        </Rastro>
      </g>
      <Rastro quadro={quadro} chave={`${meta}|${anterior}|${chave(real)}`}>
        <path data-linha="area" className={styles.area} d={area} />
        {anterior ? <path data-linha="anterior" className={styles.anterior} d={anterior} /> : null}
        {meta ? <path data-linha="meta" className={styles.meta} d={meta} /> : null}
        <path data-linha="realizado" className={styles.realizado} d={linha(feitos, direta)} />
      </Rastro>
      {serie.temPrevisto && direita - inicioDoNome > larguraDe(nome) ? <text x={inicioDoNome} y={base - baixas > 28 ? base - 10 : topo + 16}>{nome}</text> : null}
    </>;
  }, [serie, m, largura, altura, reta, faixas, grade, nome, valorEm, id]);

  const salto = Math.max(1, Math.ceil((rotulo + 14) / (passo || 1))), alvo = ativo ?? hoje, v = real[alvo] ?? previsto[alvo] ?? null;
  const rotuloAtivo = ativo === null ? "" : dataEm(datas[ativo]!, "axis"), meio = larguraDe(rotuloAtivo) / 2;
  const xAtivo = ativo === null ? 0 : Math.min(Math.max(x(ativo), meio), largura - meio);
  const mover = (e: PointerEvent<SVGSVGElement>) => {
    const caixa = e.currentTarget.getBoundingClientRect();
    aoMudar(Math.max(0, Math.min(total - 1, Math.round((((e.clientX - caixa.left) * largura) / caixa.width - L) / (passo || Infinity)))));
  };
  return (
    <svg ref={svg} width={largura} height={altura} className={styles.desenho} aria-hidden="true" onPointerMove={mover} onPointerDown={mover}
      style={{ "--_real": cores[0], "--_previsao": cores[1], "--_meta": cores[2], "--_anterior": cores[3] } as CSSProperties}>
      {desenho}
      {datas.map((_, i) => i).filter(i => i % salto === 0).map(i => ativo !== null && Math.abs(x(i) - xAtivo) < rotulo / 2 + meio + 6 ? null : <text key={i} data-eixo="x" x={x(i)} y={altura - 6} textAnchor="middle">{dataEm(datas[i]!, "axis")}</text>)}
      {ativo === null ? null : <>
        <path className={styles.cursor} d={`M${naTela(x(ativo))},${topo}V${base}`} />
        <text data-forte="" x={xAtivo} y={altura - 6} textAnchor="middle">{rotuloAtivo}</text>
        {real[hoje] != null && ativo !== hoje ? <circle className={styles.hoje} cx={x(hoje)} cy={y(real[hoje]!)} r="3.5" /> : null}
      </>}
      {v === null ? null : <g transform={`translate(${naTela(x(alvo))} ${naTela(y(v))})`}>
        <circle r="4" data-previsto={real[alvo] === null || undefined} className={styles.ponto} />
      </g>}
    </svg>
  );
}
