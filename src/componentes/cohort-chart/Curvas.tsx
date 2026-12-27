import { useMemo, type MouseEvent } from "react";
import { caminho, marcas, type Ponto } from "../../graficos/escala";
import moldura from "../../graficos/moldura.module.css";
import { juntar } from "../../pecas/aparencia";
import { parcial, taxa, tom, type Cohort, type Lugar } from "./calculo";
import type { DesenhoProps } from "./Grade";

/** Todas as turmas alinhadas pela idade. A cor vai da mais antiga à mais nova. */
export function Curvas({ cohorts, media, cores, absoluto, largura, altura, formatValue, formatPercent, t, classes, lido, clicavel, aoApontar, aoEscolher }: DesenhoProps & { altura: number }) {
  const n = media.length, formato = absoluto ? formatValue : formatPercent;
  const eixo = useMemo(() => {
    const ler = (c: Cohort, j: number) => c.size > 0 && c.values[j] != null ? absoluto ? c.values[j]! : taxa(c, j) : null;
    const todos = cohorts.flatMap(c => c.values.map((_, j) => ler(c, j))).filter(v => v !== null);
    const linhas = marcas(Math.min(...todos, Infinity) === Infinity ? 0 : Math.min(...todos), todos.length ? Math.max(...todos) : 1);
    const esquerda = Math.max(...linhas.map(v => formato(v).length)) * 7.5 + 12, baixo = altura - 26, de = linhas[0]!, ate = linhas.at(-1)!;
    return { ler, linhas, esquerda, baixo, x: (j: number) => esquerda + (largura - esquerda - 10) * (n > 1 ? j / (n - 1) : 0.5), y: (v: number) => baixo - (v - de) / (ate - de) * (baixo - 10) };
  }, [cohorts, absoluto, largura, altura, formato, n]);
  const { ler, x, y, baixo, esquerda } = eixo;
  // Um dado que falta abre a linha, e o período em andamento sai tracejado.
  const trechos = (c: Cohort) => {
    const cheios: Ponto[][] = [[]];
    c.values.forEach((_, j) => { const v = ler(c, j); if (v === null) cheios.push([]); else if (!parcial(c, j)) cheios.at(-1)!.push([x(j), y(v)]); });
    const k = c.values.length - 1, a = c.partial && k > 0 ? ler(c, k - 1) : null, b = c.partial ? ler(c, k) : null;
    return { cheio: cheios.filter(p => p.length > 1).map(p => caminho(p)).join(""), resto: a !== null && b !== null ? caminho([[x(k - 1), y(a)], [x(k), y(b)]]) : "" };
  };
  const fundo = useMemo(() => cohorts.map((c, i) => {
    const { cheio, resto } = trechos(c), cor = tom(cores, 0.4 + 0.6 * (cohorts.length > 1 ? i / (cohorts.length - 1) : 1), [0, 1]);
    return cheio || resto ? <g key={i} stroke={cor}>{cheio ? <path data-turma="" d={cheio} /> : null}{resto ? <path strokeDasharray="1 5" d={resto} /> : null}</g> : null;
  }), [cohorts, cores, eixo]);

  const turma = lido && lido.i >= 0 ? cohorts[lido.i]! : null, valor = turma && lido ? ler(turma, lido.j) : null;
  // Em valor absoluto, a média vira o que esta turma teria se ficasse como as outras.
  const peso = !absoluto ? 1 : turma?.size ?? 0;
  const media2 = caminho(peso ? media.flatMap((m, j): Ponto[] => m.taxa === null ? [] : [[x(j), y(m.taxa * peso)]]) : []);
  const perto = (e: MouseEvent<SVGSVGElement>): Lugar | null => {
    const r = e.currentTarget.getBoundingClientRect(), py = e.clientY - r.top;
    const j = Math.max(0, Math.min(n - 1, Math.round((e.clientX - r.left - esquerda) / (largura - esquerda - 10) * (n - 1))));
    let i = -1, menor = Infinity;
    cohorts.forEach((c, k) => { const v = ler(c, j), d = v === null ? Infinity : Math.abs(y(v) - py); if (d < menor) { menor = d; i = k; } });
    return i < 0 ? null : { i, j };
  };
  const passo = Math.ceil(n * 26 / (largura - esquerda)), sel = turma ? trechos(turma) : null;
  return (
    <>
      <svg width={largura} height={altura} fill="none" strokeLinecap="round" strokeLinejoin="round" style={{ cursor: clicavel ? "pointer" : undefined }} aria-hidden="true"
        onPointerMove={e => aoApontar(perto(e))} onClick={e => { const l = perto(e); if (l) { aoApontar(l); aoEscolher(l); } }}>
        {eixo.linhas.map(v => <g key={v}><path d={`M${esquerda},${y(v)}H${largura}`} stroke="var(--g-border)" /><text x={esquerda - 12} y={y(v) + 4} textAnchor="end">{formato(v)}</text></g>)}
        {media.map((_, j) => j % passo === 0 && Math.abs((lido?.j ?? -99) - j) >= passo || j === lido?.j ? <text key={j} x={x(j)} y={altura - 4} textAnchor="middle" data-forte={j === lido?.j || undefined}>{j}</text> : null)}
        <g strokeWidth="1.5" style={{ opacity: turma ? 0.25 : 1, transition: "opacity var(--g-fast)" }}>{fundo}</g>
        {lido ? <path d={`M${x(lido.j)},10V${baixo}`} stroke="var(--g-control-border)" /> : null}
        {lido ? cohorts.map((c, i) => { const v = ler(c, lido.j); return v === null ? null : <circle key={i} cx={x(lido.j)} cy={y(v)} r="2.5" fill="var(--g-control-border)" />; }) : null}
        <path d={media2} stroke="var(--g-text)" strokeWidth="2" />
        {sel ? <g stroke="var(--g-accent)" strokeWidth="2.75"><path d={sel.cheio} /><path strokeDasharray="1 5" d={sel.resto} /></g> : null}
        {lido && valor !== null ? <><circle cx={x(lido.j)} cy={y(valor)} r="5.5" fill="var(--g-panel)" stroke="var(--g-accent)" strokeWidth="2.5" /></> : null}
      </svg>
      <ul className={juntar(moldura.legenda, classes.legend)}>
        <li>{t.oldest}<i style={{ width: 72, height: 3, background: `linear-gradient(90deg, ${[0.4, 0.7, 1].map(p => tom(cores, p, [0, 1])).join(", ")})` }} />{t.newest}</li>
        {peso ? <li><i style={{ width: 18, height: 3, background: "var(--g-text)" }} />{t.average}</li> : null}
      </ul>
    </>
  );
}
