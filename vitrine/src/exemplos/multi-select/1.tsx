// Lista de opções com vários valores
import { MultiSelect } from "pingaui";

export default () => <MultiSelect label="Setores" options={["Suporte", "Vendas", "Financeiro"].map(s => ({ value: s, label: s }))} defaultValue={["Suporte"]} />;
