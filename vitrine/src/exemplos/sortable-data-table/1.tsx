// Tabela que ordena e seleciona, para poucas linhas
import { SortableDataTable } from "pingaui";

export default () => <SortableDataTable rowKey="id" selectable caption="Clientes" columns={[{ key: "nome", label: "Nome", sortable: true }, { key: "conversas", label: "Conversas", sortable: true, numeric: true }]} rows={[{ id: "1", nome: "Ana Souza", conversas: 12 }, { id: "2", nome: "Bruno Lima", conversas: 7 }, { id: "3", nome: "Carla Dias", conversas: 21 }]} />;
