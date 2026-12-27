// Muitas partes, nomes longos e subtotais
import { WaterfallChart } from "pingaui";

const partes = [
  { id: "bruta", label: "Receita bruta", value: 812400, total: true },
  { id: "impostos", label: "Impostos sobre a venda", value: -71200 }, { id: "descontos", label: "Descontos concedidos na renovação do contrato anual", value: -38650 }, { id: "estornos", label: "Estornos", value: -4120 },
  { id: "liquida", label: "Receita líquida", total: true },
  { id: "nuvem", label: "Servidores e banco de dados", value: -96300 }, { id: "mensagens", label: "Tarifas de mensagem", value: -58900 }, { id: "suporte", label: "Equipe de suporte", value: -112000 },
  { id: "bruto", label: "Lucro bruto", total: true },
  { id: "vendas", label: "Vendas e marketing", value: -148500 }, { id: "produto", label: "Produto e engenharia", value: -164200 }, { id: "escritorio", label: "Escritório", value: -21800 }, { id: "juros", label: "Rendimento de aplicações", value: 6900 },
  { id: "lucro", label: "Lucro do trimestre", total: true },
];

export default () => <WaterfallChart label="Do faturamento ao lucro" steps={partes} formatValue={v => `R$ ${v.toLocaleString("pt-BR")}`} summary={{ value: "R$ 103.630", detail: "de lucro, 12,8% da receita bruta" }} />;
