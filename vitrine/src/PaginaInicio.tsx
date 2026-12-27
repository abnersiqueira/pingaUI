import { Button, SearchField, SegmentedControl } from "pingaui";
import { ChevronRight, Code, Columns2, LayoutGrid, List, Square } from "lucide-react";
import { Suspense, useEffect, useState } from "react";
import { base, pacote } from "./base";
import { componentes, contem, lerCodigo, porGrupo, type Categoria, type Componente, type Exemplo } from "./catalogo";
import { Codigo } from "./Codigo";
import { codigoTema } from "./marca";
import { Cabecalho, Guia, Miniatura, usePerto } from "./paginas";
import { useTema } from "./tema";
import TelaViva from "./TelaViva";
import { VestirMarca } from "./VestirMarca";

const pecas = ["split-view", "data-table", "selection-bar", "segmented-control", "search-field", "badge", "usage-meter", "toast"].map(s => componentes.find(c => c.slug === s)!);

function Tela() {
  const { opcoes } = useTema();
  const [codigo, setCodigo] = useState<string | null>(null);
  return (
    <>
      <VestirMarca />
      <TelaViva />
      <div className="viva-pe">
        <p><span className="viva-com">Feita com</span> {pecas.map(c => <a key={c.slug} href={c.href} aria-label={`Peça ${c.titulo}`}>{c.titulo}</a>)}</p>
        <Button size="sm" variant="ghost" aria-expanded={codigo !== null} onClick={async () => setCodigo(codigo === null ? (await import("./TelaViva.tsx?raw")).default : null)}><Code size={16} aria-hidden="true" />{codigo === null ? "Ver o código da tela" : "Fechar o código"}</Button>
      </div>
      {codigo === null ? null : <div className="viva-codigo"><Codigo codigo={codigo} /></div>}
      <div className="viva-tema"><p>O tema que está na tela, pronto para o seu sistema. <a href={`${base}/tema`}>Ajustar cada parte</a></p><Codigo codigo={codigoTema(opcoes)} /></div>
    </>
  );
}

const guias = [{ value: "todos", label: "Todos" }, { value: "completo", label: "Guia completo" }, { value: "basico", label: "Guia básico" }];
const vistas = [{ nome: "Miniaturas", valor: "grade", Icone: LayoutGrid }, { nome: "Lista", valor: "lista", Icone: List }];

function Catalogo() {
  // O filtro mora no endereço: o Voltar do navegador devolve a lista como estava.
  const [f, setF] = useState(() => { const p = new URLSearchParams(location.search); return { q: p.get("q") ?? "", guia: p.get("guia") ?? "todos", vista: p.get("vista") ?? "grade" }; });
  useEffect(() => {
    const p = new URLSearchParams({ ...(f.q && { q: f.q }), ...(f.guia !== "todos" && { guia: f.guia }), ...(f.vista !== "grade" && { vista: f.vista }) }).toString();
    if (location.pathname === `${base}/`) history.replaceState(history.state, "", `${base}/${p && `?${p}`}${location.hash}`);
  }, [f]);
  const mudar = (parte: Partial<typeof f>) => setF(antes => ({ ...antes, ...parte }));
  const achados = componentes.filter(c => contem([c.titulo, c.resumo, c.termos, c.grupo], f.q) && (f.guia === "todos" || c.completo === (f.guia === "completo")));
  const filtrado = f.q.trim() || f.guia !== "todos";
  return (
    <div className="catalogo" id="catalogo">
      <h2>Catálogo</h2>
      <div className="catalogo-filtros" role="group" aria-label="Filtros do catálogo">
        <SearchField label="Filtrar o catálogo" value={f.q} onValueChange={q => mudar({ q })} placeholder="Nome, uso ou categoria" />
        <SegmentedControl label="Situação do guia" value={f.guia} onValueChange={guia => mudar({ guia })} options={guias} />
        <div className="colunas" role="group" aria-label="Como mostrar">
          {vistas.map(({ nome, valor, Icone }) => <Button key={valor} iconOnly size="sm" variant={f.vista === valor ? "secondary" : "ghost"} aria-pressed={f.vista === valor} aria-label={nome} title={nome} onClick={() => mudar({ vista: valor })}><Icone size={16} aria-hidden="true" /></Button>)}
        </div>
      </div>
      <p className="catalogo-conta"><span role="status">{achados.length === componentes.length ? `${componentes.length} componentes` : `${achados.length} de ${componentes.length} componentes`}</span>. O guia completo diz quando usar, estados, teclado e acessibilidade; o básico, uso e propriedades.</p>
      {porGrupo(achados).map(({ grupo, href, itens }) => (
        <div key={grupo} className="categoria">
          <h2><a href={href}>{grupo}</a> <span className="contagem">{itens.length}</span></h2>
          <div className={f.vista === "lista" ? "linhas" : "grade"}>
            {itens.map(c => (
              <article key={c.slug}>
                {f.vista === "lista" ? null : <Miniatura componente={c} />}
                <h3><a href={c.href}>{c.titulo}</a></h3>
                <p>{c.resumo}</p>
                <Guia completo={c.completo} />
              </article>
            ))}
          </div>
        </div>
      ))}
      {achados.length ? null : <div className="catalogo-vazio"><p>Nenhum componente com esses filtros.</p>{filtrado ? <Button variant="secondary" onClick={() => mudar({ q: "", guia: "todos" })}>Limpar filtros</Button> : null}</div>}
    </div>
  );
}

export const Inicio = () => (
  <main id="conteudo" className="largo inicio">
    <Cabecalho titulo="Componentes React para sistemas web" resumo="Do campo de CPF à tabela de milhares de linhas, com textos em português. Esta tela é feita com eles: use.">
      <div className="instalar"><Codigo codigo={`npm i ${pacote.nome}`} lang="bash" /></div>
    </Cabecalho>
    <Tela />
    <Catalogo />
  </main>
);

/** Um exemplo que funciona, com o nome e o código no rodapé. */
function Quadro({ componente: c, exemplo: { titulo, arquivo, Demo } }: { componente: Componente; exemplo: Exemplo }) {
  // Quem já apareceu fica, para não perder o que a pessoa digitou.
  const [caixa, perto] = usePerto(true);
  const [codigo, setCodigo] = useState<string | null>(null);
  const aberto = codigo !== null, acao = aberto ? "Ver exemplo" : "Ver código";
  return (
    <article className="quadro">
      {aberto ? <Codigo codigo={codigo} /> : null}
      <div ref={caixa} className="palco" data-grupo={c.grupo} hidden={aberto}><div className="palco-area">{perto ? <Suspense><Demo /></Suspense> : null}</div></div>
      <footer>
        <div><h2><a href={c.href}>{c.titulo}</a></h2><p>{titulo}</p></div>
        <Button size="sm" variant="secondary" aria-label={`${acao}: ${c.titulo}, ${titulo}`} onClick={async () => setCodigo(aberto ? null : await lerCodigo(arquivo))}>{acao}</Button>
      </footer>
    </article>
  );
}

const colunas = [{ nome: "Uma coluna", valor: 1, Icone: Square }, { nome: "Duas colunas", valor: 2, Icone: Columns2 }];

export function PaginaCategoria({ categoria: { grupo, resumo, itens } }: { categoria: Categoria }) {
  const [quantas, setQuantas] = useState(2);
  const quadros = itens.flatMap(c => c.exemplos.map(e => <Quadro key={c.slug + e.titulo} componente={c} exemplo={e} />));
  return (
    <main id="conteudo" className="largo">
      <div className="trilha">
        <nav aria-label="Onde estou"><a href={`${base}/`}>Componentes</a><ChevronRight size={14} aria-hidden="true" /><span aria-current="page">{grupo}</span></nav>
        <div className="colunas" role="group" aria-label="Colunas">
          {colunas.map(({ nome, valor, Icone }) => (
            <Button key={valor} iconOnly size="sm" variant={quantas === valor ? "secondary" : "ghost"} aria-pressed={quantas === valor} aria-label={nome} title={nome} onClick={() => setQuantas(valor)}><Icone size={15} aria-hidden="true" /></Button>
          ))}
        </div>
      </div>
      <Cabecalho titulo={grupo} resumo={`${resumo} ${itens.length} componentes, ${quadros.length} exemplos.`} />
      <div className="galeria" data-colunas={quantas}>
        {quadros}
      </div>
    </main>
  );
}
