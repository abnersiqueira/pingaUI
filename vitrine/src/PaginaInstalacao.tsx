import { lerInstalacao } from "./documento";
import { Markdown } from "./Markdown";
import { Artigo, Cabecalho } from "./paginas";

export async function carregarInstalacao() {
  const secoes = await lerInstalacao();
  return () => (
    <Artigo
      topo={<Cabecalho titulo="Instalação" resumo="Como colocar o pingaUI em um sistema Vite ou Next.js." />}
      blocos={secoes.map(s => ({ ...s, titulo: s.id === "instalacao" ? "Pacote" : s.titulo, conteudo: <Markdown tokens={s.tokens} /> }))}
    />
  );
}
