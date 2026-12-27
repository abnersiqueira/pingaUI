import { useMemo, useRef, type CSSProperties, type MouseEvent, type PointerEvent, type ReactNode } from "react";
import { caminho, type Ponto } from "../../graficos/escala";
import leitor from "../../pecas/so-leitor.module.css";
import moldura from "../../graficos/moldura.module.css";
import { useIsoLayoutEffect } from "../../ganchos/useIsoLayoutEffect";
import { juntar } from "../../pecas/aparencia";
import { taxa, tom, type Cohort, type Lugar, type Media } from "./calculo";
import type { CohortCell, CohortLabels, CohortPart } from "./CohortChart";
import styles from "./cohort-chart.module.css";

export interface DesenhoProps {
  cohorts: Cohort[]; media: Media[]; cores: string[]; min: number; max: number; absoluto: boolean; largura: number;
  formatValue: (v: number) => string; formatPercent: (v: number) => string;
  t: Omit<CohortLabels, "table" | "chart" | "loading" | "empty" | "error" | "retry">; classes: Partial<Record<CohortPart, string>>;
  ativo: Lugar | null; lido: Lugar | null; escolhido: Lugar | null; clicavel: boolean;
  aoApontar: (l: Lugar | null) => void; aoEscolher: (l: Lugar) => void;
}

const maiuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const seletor = ({ i, j }: Lugar) => `[data-i="${i}"] > [data-j="${j}"]`;

export function Grade({ cohorts, media, cores, min, max, absoluto, largura, formatValue, formatPercent, t, classes, ativo, lido, escolhido, clicavel, aoApontar, aoEscolher, rotulo, superficie, renderCell, celula, porTecla }: DesenhoProps & {
  rotulo: string; superficie: string; renderCell?: (c: CohortCell) => ReactNode; celula: (i: number, j: number) => CohortCell; porTecla: boolean;
}) {
  const rolagem = useRef<HTMLDivElement>(null), ultimo = useRef(""), n = media.length;

  // As células não mudam enquanto o ponteiro anda: quem marca a turma e a idade é o efeito abaixo.
  const topo = useMemo(() => (
    <tr>
      <th scope="col">{t.cohort} <span>{t.size}</span></th>
      {media.map((_, j) => <th key={j} scope="col" data-j={j}><span aria-hidden="true">{j}</span><span className={leitor.srOnly}>{t.age(j)}</span></th>)}
    </tr>
  ), [media, t]);
  const escrever = (c: CohortCell) => c.value === null || (c.rate === null && !absoluto) ? "–" : absoluto ? formatValue(c.value) : formatPercent(c.rate!);
  const linhas = useMemo(() => <>
    {cohorts.map((x, i) => (
      <tr key={i} data-i={i}>
        <th scope="row" className={classes.cohort}>{x.label} <span>{formatValue(x.size)}</span></th>
        {x.values.map((_, j) => {
          const c = celula(i, j), { rate, partial } = c;
          return (
            <td key={j} data-j={j} data-fim={j === x.values.length - 1 || undefined} data-partial={partial || undefined} className={classes.cell} style={rate === null ? undefined : { "--tom": tom(cores, rate, [min, max]) } as CSSProperties}>
              {renderCell ? renderCell(c) : escrever(c)}
              {partial ? <span className={leitor.srOnly}>, {t.partial}</span> : null}
            </td>
          );
        })}
        {x.values.length < n ? <td colSpan={n - x.values.length} /> : null}
      </tr>
    ))}
  </>, [cohorts, media, cores, min, max, absoluto, formatValue, formatPercent, renderCell, t, classes.cohort, classes.cell]);

  // Uma coluna larga o bastante para "R$ 48,2 mil" em uma linha só: abaixo disso, a grade rola.
  const letras = useMemo(() => renderCell ? 0 : Math.max(0, ...cohorts.flatMap((x, i) => x.values.map((_, j) => escrever(celula(i, j)).length))), [cohorts, absoluto, formatValue, formatPercent, renderCell]);
  useIsoLayoutEffect(() => {
    const el = rolagem.current!;
    el.dataset.rola = [el.scrollWidth > el.clientWidth + 1 && "x", el.scrollHeight > el.clientHeight + 1 && "y"].filter(Boolean).join(" ");
  }, [largura, linhas]);
  useIsoLayoutEffect(() => {
    const el = escolhido && rolagem.current!.querySelector(seletor(escolhido));
    el?.setAttribute("aria-current", "true");
    return () => el?.removeAttribute("aria-current");
  }, [escolhido?.i, escolhido?.j, linhas]);
  useIsoLayoutEffect(() => {
    if (!ativo) return;
    const el = rolagem.current!, marcados = el.querySelectorAll(`[data-i="${ativo.i}"], [data-j="${ativo.j}"]`);
    for (const m of marcados) m.setAttribute("data-ativo", "");
    if (porTecla) el.querySelector(seletor(ativo))?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
    return () => { for (const m of marcados) m.removeAttribute("data-ativo"); };
  }, [ativo?.i, ativo?.j, porTecla, linhas]);

  const lugar = (e: PointerEvent | MouseEvent): Lugar | null => {
    const el = (e.target as Element).closest<HTMLElement>("td[data-j]");
    return el && { i: Number(el.parentElement!.dataset.i), j: Number(el.dataset.j) };
  };
  return (
    <>
      <div ref={rolagem} className={styles.grade} tabIndex={-1} data-aponta={ativo ? "" : undefined} style={{ "--n": n, "--texto": `${letras * 6.6 + 10}px`, "--vao": "var(--g-cohort-gap, 2px)", "--superficie": `var(--g-cohort-surface, ${superficie})`, position: "relative", contain: "content", maxHeight: "var(--g-cohort-max-height, max(560px, 80svh))", marginInline: "calc(var(--vao) * -1)", scrollPadding: "128px 6px 6px calc(var(--nome) + 6px)", scrollbarWidth: "thin", outline: 0, cursor: clicavel ? "pointer" : undefined } as CSSProperties}
        onPointerMove={e => {
          // Rolar pelas setas passa células sob um ponteiro parado, e o WebKit avisa disso como movimento: ele não pode roubar o lugar.
          const onde = `${e.clientX},${e.clientY}`, parado = onde === ultimo.current;
          ultimo.current = onde;
          if (!parado && !(e.target as Element).matches("table, tr, tbody")) aoApontar(lugar(e));
        }}
        onClick={e => { const l = lugar(e); if (l) { aoApontar(l); aoEscolher(l); } }}>
        <table>
          <caption className={leitor.srOnly}>{rotulo}</caption>
          <thead>
            {topo}
            <tr aria-hidden="true"><td>{t.axis}</td><td colSpan={n}><Perfil {...{ cohorts, media, min, max, lido }} /></td></tr>
            <tr data-i={-1} className={classes.average}>
              <th scope="row">{t.average}</th>
              {media.map((m, j) => <td key={j} data-j={j}>{m.taxa === null ? "–" : formatPercent(m.taxa)}</td>)}
            </tr>
          </thead>
          <tbody>{linhas}</tbody>
        </table>
      </div>
      <ul className={juntar(moldura.legenda, classes.legend)}>
        <li>{formatPercent(min)}<i style={{ width: 72, background: `linear-gradient(90deg, ${cores.join(", ")})` }} />{formatPercent(max)}</li>
        {cohorts.some(x => x.partial) ? <li><i data-partial="" />{maiuscula(t.partial)}</li> : null}
      </ul>
    </>
  );
}

/** A média acima das colunas, na mesma régua delas, com a turma apontada por cima. */
function Perfil({ cohorts, media, min, max, lido }: Pick<DesenhoProps, "cohorts" | "media" | "min" | "max" | "lido">) {
  const n = media.length;
  const x = (j: number) => (j + 0.5) / n * 100, y = (v: number) => 92 - Math.max(0, Math.min(1, (v - min) / (max - min || 1))) * 84;
  const pontos = (v: (j: number) => number | null) => media.flatMap((_, j): Ponto[] => { const a = v(j); return a === null ? [] : [[x(j), y(a)]]; });
  const base = pontos(j => media[j]!.taxa), turma = lido && lido.i >= 0 ? cohorts[lido.i]! : null;
  const valor = lido && (turma ? taxa(turma, lido.j) : media[lido.j]!.taxa);
  return (
    <div style={{ position: "relative", height: 48, marginInline: "calc(var(--vao) / -2)", contain: "size layout" }}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" fill="none" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", overflow: "visible" }}>
        {base.length > 1 ? <path d={`${caminho(base)}L${base.at(-1)![0]},100L${base[0]![0]},100Z`} fill="var(--g-accent)" fillOpacity="0.1" /> : null}
        <path d={caminho(base)} stroke="var(--g-muted)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
        {turma ? <path d={caminho(pontos(j => taxa(turma, j)))} stroke="var(--g-accent)" strokeWidth="2.5" strokeLinecap="round" vectorEffect="non-scaling-stroke" /> : null}
      </svg>
      {lido && valor !== null ? <i style={{ position: "absolute", width: 11, height: 11, margin: -5.5, borderRadius: "50%", background: "var(--g-panel)", boxShadow: "0 0 0 2.5px var(--g-accent)", left: `${x(lido.j)}%`, top: `${y(valor)}%` }} /> : null}
    </div>
  );
}
