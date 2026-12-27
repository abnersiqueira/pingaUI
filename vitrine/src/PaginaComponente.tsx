import { Button, CopyButton } from "pingaui";
import { ChevronLeft, ChevronRight, type LucideIcon } from "lucide-react";
import { base } from "./base";
import { componentes, hrefGrupo, lerCodigo, type Componente } from "./catalogo";
import { Codigo } from "./Codigo";
import { lerDocumento, type Secao } from "./documento";
import { Markdown } from "./Markdown";
import { Artigo, Cabecalho, Guia, type Bloco } from "./paginas";
import { Previa } from "./Previa";

/** Vai ao componente vizinho; na ponta da lista, fica desativado. */
function Passo({ para, nome, Icone }: { para?: Componente; nome: string; Icone: LucideIcon }) {
  const icone = <Icone size={16} aria-hidden="true" />;
  if (!para) return <Button iconOnly size="sm" variant="secondary" disabled aria-label={nome}>{icone}</Button>;
  const rotulo = `${nome}: ${para.titulo}`;
  return <Button asChild iconOnly size="sm" variant="secondary" aria-label={rotulo} title={rotulo}><a href={para.href}>{icone}</a></Button>;
}

interface Conteudo { md: string; importacao: string; secoes: Secao[]; codigos: string[] }
/** Documento e códigos chegam juntos, antes de a página aparecer: nada pula depois. */
export async function carregarComponente(c: Componente) {
  const [documento, codigos] = await Promise.all([lerDocumento(c.slug), Promise.all(c.exemplos.map(e => lerCodigo(e.arquivo)))]);
  return () => <PaginaComponente componente={c} conteudo={{ ...documento, codigos }} />;
}

function PaginaComponente({ componente: c, conteudo: { md, importacao, secoes, codigos } }: { componente: Componente; conteudo: Conteudo }) {
  const posicao = componentes.indexOf(c), anterior = componentes[posicao - 1], proximo = componentes[posicao + 1];
  const [principal, ...outros] = c.exemplos;
  const blocos: Bloco[] = secoes.map(s => ({ ...s, conteudo: <Markdown tokens={s.tokens} /> }));
  if (outros.length) {
    // Os exemplos ficam logo depois do uso.
    blocos.splice(blocos.findIndex(b => b.id === "uso") + 1, 0, {
      id: "exemplos", titulo: "Exemplos",
      conteudo: outros.map((e, i) => <div key={e.titulo} className="exemplo"><h3>{e.titulo}</h3><Previa exemplo={e} codigo={codigos[i + 1]!} grupo={c.grupo} /></div>),
    });
  }
  return (
    <Artigo
      topo={<>
        <div className="trilha">
          <nav aria-label="Onde estou"><a href={`${base}/`}>Componentes</a><ChevronRight size={14} aria-hidden="true" /><a href={hrefGrupo(c.grupo)}>{c.grupo}</a><ChevronRight size={14} aria-hidden="true" /><span aria-current="page">{c.titulo}</span></nav>
          <div>
            <span>{posicao + 1} de {componentes.length}</span>
            <Passo para={anterior} nome="Anterior" Icone={ChevronLeft} />
            <Passo para={proximo} nome="Próximo" Icone={ChevronRight} />
          </div>
        </div>
        <Cabecalho titulo={c.titulo} resumo={c.resumo}><CopyButton size="sm" variant="secondary" text={md}>Copiar página</CopyButton></Cabecalho>
        {principal ? <Previa exemplo={principal} codigo={codigos[0]!} grupo={c.grupo} /> : null}
        <div className="importar"><Codigo codigo={importacao} /><p><Guia completo={c.completo} /></p></div>
      </>}
      blocos={blocos}
      fim={
        <nav className="vizinhos" aria-label="Outros componentes">
          {anterior ? <a href={anterior.href}><ChevronLeft size={16} aria-hidden="true" /><span><small>Anterior</small>{anterior.titulo}</span></a> : <span />}
          {proximo ? <a href={proximo.href}><span><small>Próximo</small>{proximo.titulo}</span><ChevronRight size={16} aria-hidden="true" /></a> : null}
        </nav>
      }
    />
  );
}
