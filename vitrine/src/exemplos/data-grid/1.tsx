// Funil de vendas: cada célula salva sozinha
import { DataGrid, formatPhone, parsePhone, type DataGridChange, type DataGridColumn } from "pingaui";
import { useState } from "react";

interface Negocio { id: string; empresa: string; etapa: string | null; valor: number | null; lojas: number | null; fecha: string | null; telefone: string; contrato: boolean; obs: string; criado: string }

const etapas = [{ value: "novo", label: "Novo contato" }, { value: "qualificado", label: "Qualificado" }, { value: "proposta", label: "Proposta enviada" }, { value: "negociacao", label: "Negociação" }, { value: "ganho", label: "Ganho" }, { value: "perdido", label: "Perdido" }];
const empresas = ["Rede Bom Pão", "Colégio Horizonte", "Hotel Maré Alta", "Studio Lótus", "Transportes Lima", "Óticas Visão", "Farmácia Central", "Clínica Vida Plena", "Auto Peças Norte", "Livraria Capital", "Academia Pulso", "Pet Amigo", "Construtora Vale", "Doces da Serra"];
const inicio: Negocio[] = Array.from({ length: 42 }, (_, i) => ({
  id: `n${i}`, empresa: empresas[i % 14]! + (i < 14 ? "" : ` ${Math.floor(i / 14) + 1}`), etapa: etapas[(i * 5) % 6]!.value, valor: 4200 + ((i * 7310) % 46000), lojas: 1 + ((i * 3) % 12),
  fecha: `2027-0${1 + (i % 4)}-${String(1 + ((i * 7) % 28)).padStart(2, "0")}`, telefone: `55119${String(81230000 + i * 4721)}`, contrato: i % 3 === 0,
  obs: i % 4 ? "" : "Pediu desconto para fechar neste mês", criado: `2026-1${i % 3}-${String(1 + ((i * 5) % 28)).padStart(2, "0")}`,
}));

const colunas: DataGridColumn<Negocio>[] = [
  { key: "empresa", header: "Empresa", width: 200, validate: v => (String(v).trim() ? null : "Dê um nome para a empresa") },
  { key: "etapa", header: "Etapa", type: "select", options: etapas, width: 170 },
  { key: "valor", header: "Valor", type: "money", width: 140, validate: v => (Number(v) < 0 ? "O valor não pode ser negativo" : null) },
  { key: "lojas", header: "Lojas", type: "number", width: 90 },
  { key: "fecha", header: "Fecha em", type: "date", width: 130 },
  { key: "telefone", header: "Telefone", width: 160, format: v => formatPhone(String(v ?? "")), parse: t => (t.trim() ? (parsePhone(t) ?? undefined) : "") },
  { key: "contrato", header: "Contrato", type: "checkbox", width: 100 },
  { key: "obs", header: "Observação", width: 260 },
  { key: "criado", header: "Criado em", type: "date", width: 120, readOnly: true },
];
const id = (n: Negocio) => n.id;
const servidor = () => new Promise(resolve => setTimeout(resolve, 700));

export default function Exemplo() {
  const [rows, setRows] = useState(inicio);
  const salvar = async (changes: DataGridChange<Negocio>[]) => {
    await servidor();
    const porLinha = new Map<string, object>();
    for (const c of changes) porLinha.set(c.id, { ...porLinha.get(c.id), [c.key]: c.value });
    setRows(atual => atual.map(r => ({ ...r, ...porLinha.get(r.id) })));
  };
  const criar = () => {
    const nova = `n${Date.now()}`;
    setRows(atual => [...atual, { id: nova, empresa: "", etapa: "novo", valor: null, lojas: null, fecha: null, telefone: "", contrato: false, obs: "", criado: "2026-12-26" }]);
    return nova;
  };
  return <DataGrid label="Negócios" columns={colunas} rows={rows} getRowId={id} onChange={salvar} onAddRow={criar} freezeFirstColumn maxHeight={440} />;
}
