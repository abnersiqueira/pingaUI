// 40 nós e 120 ligações
import { SankeyChart } from "pingaui";

const etapas = ["Origem", "Fila", "Equipe", "Ação", "Fim"];
const nodes = Array.from({ length: 40 }, (_, i) => ({ id: `n${i}`, label: `${etapas[Math.floor(i / 8)]} ${(i % 8) + 1}` }));
// Três destinos para cada nó, sempre os mesmos números.
const links = Array.from({ length: 120 }, (_, i) => {
  const camada = Math.floor(i / 30), de = i % 8, para = (de * 3 + Math.floor(i / 8) * 2 + camada) % 8;
  return { source: `n${camada * 8 + de}`, target: `n${(camada + 1) * 8 + para}`, value: 20 + ((i * 37) % 90) };
});

export default () => <SankeyChart label="Todas as filas do mês" unit="atendimentos" nodes={nodes} links={links} height={560} colorBy="layer" />;
