import { Button } from "pingaui";
import { Suspense, startTransition, useEffect, useRef, useState, type ReactNode } from "react";
import { base } from "./base";
import type { Componente } from "./catalogo";

export interface Bloco { id: string; titulo: string; conteudo: ReactNode }

export function Cabecalho({ titulo, resumo, children }: { titulo: string; resumo: ReactNode; children?: ReactNode }) {
  return <header className="cabecalho"><div><h1 tabIndex={-1}>{titulo}</h1><p>{resumo}</p></div>{children}</header>;
}

/** Texto à esquerda e índice da página à direita. Com `abertura`, ela vem antes, na largura toda. */
export function Artigo({ topo, abertura, blocos, fim }: { topo: ReactNode; abertura?: ReactNode; blocos: Bloco[]; fim?: ReactNode }) {
  const [atual, setAtual] = useState("");
  // Seção pedida por clique ou pelo endereço. Vale até a pessoa rolar, porque as últimas não chegam ao topo da tela.
  const pedida = useRef("");
  useEffect(() => {
    const secoes = [...document.querySelectorAll<HTMLElement>("section[id]")];
    const medir = () => {
      const noFim = innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
      const alvo = noFim && scrollY > 0 ? secoes.at(-1) : secoes.filter(s => s.getBoundingClientRect().top <= 96).at(-1);
      setAtual(pedida.current || alvo?.id || "");
    };
    const soltar = () => { pedida.current = ""; };
    const pedirDoEndereco = () => { pedida.current = document.getElementById(location.hash.slice(1))?.id ?? ""; medir(); };
    pedirDoEndereco();
    document.getElementById(pedida.current)?.scrollIntoView();
    const gestos = ["wheel", "touchmove", "keydown", "pointerdown"];
    gestos.forEach(g => addEventListener(g, soltar, { passive: true }));
    addEventListener("scroll", medir, { passive: true });
    addEventListener("hashchange", pedirDoEndereco);
    return () => { removeEventListener("hashchange", pedirDoEndereco); gestos.forEach(g => removeEventListener(g, soltar)); removeEventListener("scroll", medir); };
  }, []);
  const secoes = blocos.map(b => <section key={b.id} id={b.id} aria-labelledby={`${b.id}-titulo`}><h2 id={`${b.id}-titulo`}>{b.titulo}</h2>{b.conteudo}</section>);
  const indice = (
    <nav className="indice" aria-label="Nesta página">
      <strong>Nesta página</strong>
      {blocos.map(b => <a key={b.id} href={`#${b.id}`} onClick={() => { pedida.current = b.id; setAtual(b.id); }} aria-current={b.id === atual ? "true" : undefined}>{b.titulo}</a>)}
    </nav>
  );
  if (abertura) return <main id="conteudo" className="largo">{topo}{abertura}<div className="referencia"><div>{secoes}</div>{indice}</div></main>;
  return <><main id="conteudo">{topo}{secoes}{fim}</main>{indice}</>;
}

/** Diz se a caixa está perto da tela. Com `manter`, continua valendo depois que ela sai. */
export function usePerto(manter = false) {
  const caixa = useRef<HTMLDivElement>(null);
  const [perto, setPerto] = useState(false);
  useEffect(() => {
    const vigia = new IntersectionObserver(entradas => startTransition(() => setPerto(antes => entradas.at(-1)!.isIntersecting || (manter && antes))), { rootMargin: "300px" });
    vigia.observe(caixa.current!);
    return () => vigia.disconnect();
  }, [manter]);
  return [caixa, perto] as const;
}

/** A demonstração só existe enquanto o cartão está perto da tela: mais de cem, animando ao mesmo tempo, travariam o navegador. */
export function Miniatura({ componente: { grupo, exemplos: [principal] } }: { componente: Componente }) {
  const [caixa, perto] = usePerto();
  // inert: a miniatura é só para ver; quem interage é a página do componente.
  return <div ref={caixa} className="miniatura" data-grupo={grupo} inert><div className="palco-area">{perto && principal ? <Suspense><principal.Demo /></Suspense> : null}</div></div>;
}

/** Quanto do documento da peça está pronto. A forma do sinal muda junto com o texto. */
export const Guia = ({ completo }: { completo: boolean }) => (
  <span className="guia" data-completo={completo || undefined}><i aria-hidden="true" />{completo ? "Guia completo" : "Guia básico"}</span>
);

export const Tabela = ({ titulos, linhas }: { titulos: string[]; linhas: ReactNode[][] }) => (
  <div className="tabela" tabIndex={0} role="region" aria-label={`Tabela: ${titulos[0]}`}>
    <table>
      <thead><tr>{titulos.map(t => <th key={t} scope="col">{t}</th>)}</tr></thead>
      <tbody>{linhas.map((linha, i) => <tr key={i}>{linha.map((celula, j) => <td key={j}>{celula}</td>)}</tr>)}</tbody>
    </table>
  </div>
);

export const NaoEncontrada = () => (
  <main id="conteudo">
    <Cabecalho titulo="Página não encontrada" resumo="Este endereço não existe na vitrine." />
    <p><Button asChild><a href={`${base}/`}>Ver todos os componentes</a></Button></p>
  </main>
);
