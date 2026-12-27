// Estados e dados imperfeitos
import { SankeyChart } from "pingaui";

const nodes = [{ id: "fila", label: "Fila" }, { id: "analise", label: "Análise" }, { id: "obra", label: "Execução" }, { id: "pronto", label: "Pronto" }];
const links = [{ source: "fila", target: "analise", value: 80 }, { source: "analise", target: "obra", value: 60 }, { source: "obra", target: "pronto", value: 45 }];
const nada = { nodes: [], links: [], height: 140 };

export default () => (
  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 300px), 1fr))", gap: 16, width: "100%" }}>
    <SankeyChart label="Sai menos do que entra" unit="pedidos" nodes={nodes} links={links} height={200} selected={{ node: "analise" }} colorBy="layer" />
    <SankeyChart label="Com volta para a fila" unit="pedidos" nodes={nodes} links={[...links, { source: "obra", target: "fila", value: 12 }]} height={200} colorBy="node" />
    <SankeyChart label="Carregando" status="loading" {...nada} />
    <SankeyChart label="Vazio" {...nada} />
    <SankeyChart label="Com erro" status="error" onRetry={() => {}} {...nada} />
    <SankeyChart label="Sem moldura e sem botão de tabela" appearance="none" tableToggle={false} nodes={nodes} links={links} height={140} />
  </div>
);
