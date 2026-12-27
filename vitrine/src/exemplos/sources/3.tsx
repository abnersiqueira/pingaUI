// Com a sua marca, nomes no lugar dos números e uma ação sua
import { Button, Citation, PingaTheme, Sources, type Source, type SourcesProps } from "pingaui";
import { useCallback, useState, type CSSProperties } from "react";

const fontes: Source[] = [
  { id: "pesquisa", title: "Pesquisa de satisfação de novembro", shortTitle: "Pesquisa", origin: "412 respostas", url: "https://pesquisas.exemplo.com/novembro", excerpt: "A demora para responder aparece em 38% dos comentários ruins." },
  { id: "fila", title: "Relatório da fila", shortTitle: "Fila", origin: "Atendimento", url: "https://painel.exemplo.com/fila", excerpt: "Tempo mediano até a primeira resposta: 14 min." },
  { id: "meta", title: "Metas do trimestre", shortTitle: "Metas", origin: "Planejamento", excerpt: "Primeira resposta em até 5 min." },
];
const medidas = { "--g-sources-citation-size": "12px", "--g-sources-citation-width": "9em", "--g-sources-panel-width": "320px" } as CSSProperties;

export default function Exemplo() {
  const [erradas, setErradas] = useState<string[]>([]);
  const desenhar = useCallback<NonNullable<SourcesProps["renderSource"]>>((fonte, { place, children }) => place === "list" ? undefined : (
    <>
      {children}
      <Button size="sm" variant="secondary" style={{ margin: "0 10px 10px" }} aria-pressed={erradas.includes(fonte.id)} onClick={() => setErradas(e => e.includes(fonte.id) ? e.filter(x => x !== fonte.id) : [...e, fonte.id])}>
        {erradas.includes(fonte.id) ? "Marcada para rever" : "Não sustenta a frase"}
      </Button>
    </>
  ), [erradas]);
  return (
    <PingaTheme accent="#0f8a6d" shape="square">
      <Sources sources={fontes} citationFormat="name" appearance="panel" renderSource={desenhar} labels={{ sources: "De onde saiu" }} style={{ width: "100%", maxWidth: 560, ...medidas }}>
        <p style={{ margin: 0, fontSize: 15, lineHeight: 1.7 }}>
          A nota caiu porque os clientes esperam demais.<Citation sourceId="pesquisa" /> A primeira resposta leva 14 minutos, quase o triplo da meta.<Citation sourceId="fila" /><Citation sourceId="meta" />
        </p>
      </Sources>
    </PingaTheme>
  );
}
