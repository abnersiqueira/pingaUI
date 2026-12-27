// Lista de opções com busca
import { Combobox } from "pingaui";

export default () => <Combobox label="Cidade" options={["São Paulo", "Rio de Janeiro", "Recife", "Curitiba"].map(c => ({ value: c, label: c }))} />;
