"use client";

import { Fragment, memo, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { CitacaoContexto } from "../../ia/citacao";
import type { Alinhamento, Bloco as DadosDoBloco, Fila as DadosDaFila, Item as DadosDoItem, Trecho } from "../../ia/markdown/analisar";
import { imagemLiberada, type Endereco } from "../../ia/markdown/enderecos";
import { lerLinha, plano, type No } from "../../ia/markdown/linha";
import { MarcaSituacao } from "../../ia/MarcaSituacao";
import { juntar } from "../../pecas/aparencia";
import { Codigo } from "./Codigo";
import { OpcoesContexto, type Opcoes } from "./opcoes";
import styles from "./streaming-response.module.css";

type Citar = ((id: string, texto: string) => ReactNode) | null;
const semEsquema = (s: string) => s.trim().replace(/^(?:https?:\/\/|mailto:|tel:)/i, "").replace(/\/$/, "").toLowerCase();

function Link({ endereco, texto, children }: { endereco: Endereco; texto: string; children: ReactNode }) {
  const { renderLink, classes } = useContext(OpcoesContexto), { href, host } = endereco;
  const deFora = renderLink?.({ href, host, children });
  if (deFora !== undefined) return <>{deFora}</>;
  // O texto é escrito pela IA; o domínio, não. Só some quando os dois já dizem a mesma coisa.
  const evidente = [semEsquema(href), semEsquema(host)].includes(semEsquema(texto));
  return <a className={juntar(styles.link, classes.link)} href={href} target="_blank" rel="noopener noreferrer nofollow" referrerPolicy="no-referrer">{children}{evidente ? null : <span className={styles.dominio}> ({host})</span>}</a>;
}

function Imagem({ endereco, texto, dentroDeLink }: { endereco: Endereco; texto: string; dentroDeLink: boolean }) {
  const { renderImage, classes, origens, perguntar, textos } = useContext(OpcoesContexto), { href, host } = endereco;
  const [pedida, setPedida] = useState(false), quadro = useRef<HTMLSpanElement>(null), nome = texto.trim() || textos.image;
  useEffect(() => { if (pedida) quadro.current?.focus({ preventScroll: true }); }, [pedida]);
  const deFora = renderImage?.({ src: href, alt: texto, host });
  if (deFora !== undefined) return <>{deFora}</>;
  // O tamanho é reservado: a imagem que chega depois não empurra o texto.
  if (pedida || imagemLiberada(href, origens)) return <span ref={quadro} tabIndex={-1} className={juntar(styles.imagem, classes.image)}><img src={href} alt={texto} loading="lazy" decoding="async" referrerPolicy="no-referrer" /></span>;
  if (dentroDeLink) return <>{nome}</>;
  if (perguntar && href.startsWith("https:")) return <button type="button" className={juntar(styles.pedir, classes.image)} onClick={() => setPedida(true)}>{textos.showImage}: {nome} ({host})</button>;
  return <Link endereco={endereco} texto="">{nome}</Link>;
}

const marcas = { forte: "strong", enfase: "em", riscado: "del" } as const;
const desenhar = (nos: No[], citar: Citar, dentroDeLink = false): ReactNode[] => nos.map((no, i) => {
  if (typeof no === "string") return no;
  switch (no.tipo) {
    case "quebra": return <br key={i} />;
    case "codigo": return <code key={i} className={styles.trecho}>{no.texto}</code>;
    case "citacao": return <Fragment key={i}>{citar ? citar(no.id, no.texto) : no.texto}</Fragment>;
    case "imagem": return no.endereco ? <Imagem key={i} endereco={no.endereco} texto={no.texto} dentroDeLink={dentroDeLink} /> : no.texto;
    case "link": return <Link key={i} endereco={no.endereco} texto={plano(no.nos)}>{desenhar(no.nos, citar, true)}</Link>;
    default: { const Marca = marcas[no.tipo]; return <Marca key={i}>{desenhar(no.nos, citar, dentroDeLink)}</Marca>; }
  }
});
const Texto = memo(function Texto({ texto, fim }: Trecho) {
  const { refs } = useContext(OpcoesContexto), citar = useContext(CitacaoContexto);
  return <>{desenhar(useMemo(() => lerLinha(texto, fim, refs), [texto, fim, refs]), citar)}</>;
});
const ponta = (fim: Trecho["fim"]) => fim === "chegando" || undefined;

const Fila = memo(function Fila({ fila, alinhar }: { fila: DadosDaFila; alinhar: Alinhamento[] }) {
  // A célula que ainda cresce é a última com texto.
  const ativa = fila.celulas.findLastIndex(Boolean);
  return <tr>{fila.celulas.map((c, i) => {
    const fim = i === ativa ? fila.fim : "pronto";
    // À direita ou no meio, cada letra que chega empurraria as outras: o valor aparece inteiro.
    const espera = fim === "chegando" && !fila.cheia && alinhar[i] && alinhar[i] !== "left";
    return <td key={i} style={{ textAlign: alinhar[i] }} data-ponta={ponta(fim)}>{espera ? null : <Texto texto={c} fim={fim} />}</td>;
  })}</tr>;
});
const simples = (celulas: string[]) => celulas.map(c => plano(lerLinha(c)));

function Tabela({ bloco: { cabecalho, filas, alinhar } }: { bloco: Extract<DadosDoBloco, { tipo: "tabela" }> }) {
  const { textos, classes, renderTable } = useContext(OpcoesContexto), primeira = filas[0]?.celulas;
  // A largura das colunas sai do cabeçalho e da primeira linha, e não muda mais: linha nova não empurra as de cima.
  const pesos = useMemo(() => { const [a, b] = [simples(cabecalho), simples(primeira ?? [])]; return a.map((c, i) => Math.min(28, Math.max(6, c.length + 1, (b[i]?.length ?? 0) + 2))); }, [cabecalho, primeira]);
  const total = pesos.reduce((a, b) => a + b, 0);
  // O mínimo para rolar de lado: 12 letras em cada coluna já dão para ler. Se todas são largas, o texto quebra antes de a tabela rolar.
  const minimo = Math.ceil(total * Math.max(...pesos.map(p => Math.min(p, 12) / p)));
  const nossa = (
    <div className={juntar(styles.tabela, classes.table)} role="region" aria-label={textos.table} tabIndex={0}>
      <table style={{ minWidth: `calc(${minimo}ch + ${pesos.length * 28}px)` }}>
        <colgroup>{pesos.map((p, i) => <col key={i} style={{ width: `${(100 * p / total).toFixed(2)}%` }} />)}</colgroup>
        <thead><tr>{cabecalho.map((c, i) => <th key={i} scope="col" style={{ textAlign: alinhar[i] }}><Texto texto={c} fim="pronto" /></th>)}</tr></thead>
        <tbody>{filas.map((f, i) => <Fila key={i} fila={f} alinhar={alinhar} />)}</tbody>
      </table>
    </div>
  );
  const deFora = renderTable?.({ header: simples(cabecalho), rows: filas.map(f => simples(f.celulas)), open: filas.at(-1)?.fim === "chegando", children: nossa });
  return deFora === undefined ? nossa : <>{deFora}</>;
}

const Item = memo(function Item({ item }: { item: DadosDoItem }) {
  const { textos } = useContext(OpcoesContexto);
  return (
    <li data-tarefa={item.feito === undefined ? undefined : ""}>
      {item.feito === undefined ? null : <><MarcaSituacao status={item.feito ? "success" : "pending"} size={16} className={styles.marca} /><span className={styles.srOnly}>{item.feito ? textos.done : textos.todo}: </span></>}
      {item.blocos.map(b => <Bloco key={b.chave} bloco={b} />)}
    </li>
  );
});

export const Bloco = memo(function Bloco({ bloco: b }: { bloco: DadosDoBloco }) {
  const { classes, nivel }: Opcoes = useContext(OpcoesContexto);
  switch (b.tipo) {
    case "paragrafo": return <p className={juntar(styles.paragrafo, classes.paragraph)} data-ponta={ponta(b.fim)}><Texto texto={b.texto} fim={b.fim} /></p>;
    case "titulo": { const H = `h${Math.min(6, nivel + b.nivel - 1)}` as "h3"; return <H className={juntar(styles.titulo, classes.heading)} data-nivel={b.nivel} data-ponta={ponta(b.fim)}><Texto texto={b.texto} fim={b.fim} /></H>; }
    case "codigo": return <Codigo codigo={b.codigo} lingua={b.lingua} aberto={b.aberto} />;
    case "citacao": return <blockquote className={juntar(styles.citacao, classes.quote)}>{b.blocos.map(x => <Bloco key={x.chave} bloco={x} />)}</blockquote>;
    case "lista": { const L = b.ordenada ? "ol" : "ul"; return <L className={juntar(styles.lista, classes.list)} start={b.ordenada && b.inicio !== 1 ? b.inicio : undefined}>{b.itens.map(x => <Item key={x.chave} item={x} />)}</L>; }
    case "tabela": return <Tabela bloco={b} />;
    case "regua": return <hr className={styles.regua} />;
  }
});
