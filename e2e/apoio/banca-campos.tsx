// Página só de teste: um campo no fim da tela, solto ou no fim de uma janela que rola.
import { useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { Cascader, ColorPicker, Combobox, DatePicker, DateRangePicker, Dialog, FilterToolbar, PingaTheme, Input, MentionInput, MoneyInput, MorphSelect, MultiSelect, NumberField, PasswordField, PhoneInput, Select, TagInput, TimePicker } from "../../dist/index.js";

const itens = Array.from({ length: 30 }, (_, i) => ({ value: `v${i}`, label: `Opção ${i + 1}` }));
const Filtros = () => {
  const [filtros, setFiltros] = useState([{ id: "setor", label: "Setor", value: "Suporte" }]);
  return <FilterToolbar filters={filtros} onRemove={id => setFiltros(f => f.filter(x => x.id !== id))} onClearAll={() => setFiltros([])} addFilter={{ fields: itens.map(i => ({ id: i.value, label: i.label, options: ["Sim", "Não"] })), onAdd: f => setFiltros(a => [...a, { id: f.id, label: f.label, value: f.value ?? "" }]) }} />;
};
const Data = () => { const [dia, setDia] = useState<Date | undefined>(new Date(2026, 4, 14)); return <DatePicker label="Campo" value={dia} onChange={setDia} />; };
const Horario = () => <TimePicker label="Campo" defaultValue="09:00" format="24h" minuteStep={15} />;

const campos: Record<string, ReactNode> = {
  "combobox": <Combobox label="Campo" options={itens} />,
  "multi-select": <MultiSelect label="Campo" options={itens} />,
  "mention-input": <MentionInput aria-label="Campo" people={itens.map(i => ({ id: i.value, name: i.label, role: "Suporte" }))} channels={[]} />,
  "time-picker": <Horario />,
  "date-picker": <Data />,
  "date-range-picker": <DateRangePicker label="Campo" />,
  "morph-select": <MorphSelect label="Campo" items={itens} />,
  "color-picker": <ColorPicker label="Campo" defaultValue="#0B63F0" />,
  "filter-toolbar": <Filtros />,
  "cascader": <Cascader label="Campo" options={itens} />,
  "phone-input": <PhoneInput label="Campo" />,
  "money-input": <MoneyInput label="Campo" defaultValue={150000} currencies={["BRL", "USD", "EUR", "GBP", "JPY", "CHF", "CAD", "AUD", "MXN", "ARS", "CLP", "COP"]} />,
  // Sem camada: entram só na conferência de contorno e altura.
  "input": <Input label="Campo" />,
  "select": <Select label="Campo" options={itens} />,
  "number-field": <NumberField label="Campo" defaultValue={3} />,
  "tag-input": <TagInput label="Campo" />,
  "password-field": <PasswordField label="Campo" />,
};

const q = new URLSearchParams(location.search), nome = q.get("campo")!;
const campo = campos[nome];
const Tela = () => q.get("onde") === "janela"
  ? <Dialog defaultOpen title="Janela em volta"><div style={{ height: 700 }}>Conteúdo comprido</div>{campo}</Dialog>
  : q.get("onde") === "todos" ? <div style={{ display: "grid", gap: 20, padding: 16, maxWidth: 360 }}>{Object.entries(campos).map(([k, c]) => <div key={k} data-campo={k}>{c}</div>)}</div>
  : q.get("onde") === "conteudo" ? <div style={{ padding: 16, maxWidth: 560 }}>{campo}{Array.from({ length: 12 }, (_, i) => <p key={i} style={{ margin: "14px 0", fontSize: 14, color: i % 3 ? "var(--g-text)" : "var(--g-accent)" }}>Conversa {i + 1}: o pedido saiu para entrega e chega ainda hoje no endereço informado.</p>)}</div>
  : <div style={{ boxSizing: "border-box", minHeight: "100vh", display: "flex", flexDirection: "column", justifyContent: "flex-end", padding: 16 }}><div style={{ maxWidth: 360 }}>{campo}</div></div>;
createRoot(document.querySelector("#palco")!).render(<PingaTheme><Tela /></PingaTheme>);
