// Partes de um todo em blocos, com aproximação
import { Treemap } from "pingaui";

export default () => <Treemap label="Receita" data={{ id: "total", label: "Total", children: [{ id: "se", label: "Sudeste", children: [{ id: "sp", label: "São Paulo", value: 420 }, { id: "rj", label: "Rio de Janeiro", value: 210 }] }, { id: "ne", label: "Nordeste", children: [{ id: "pe", label: "Pernambuco", value: 160 }, { id: "ba", label: "Bahia", value: 140 }] }] }} />;
