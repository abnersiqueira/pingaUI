// Lista de opções com um valor
import { Select } from "pingaui";

export default () => <Select label="Setor" options={[{ value: "suporte", label: "Suporte" }, { value: "vendas", label: "Vendas" }, { value: "financeiro", label: "Financeiro" }]} defaultValue="suporte" />;
