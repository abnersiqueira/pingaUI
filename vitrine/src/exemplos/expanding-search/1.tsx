// Busca que abre a partir do ícone e mostra resultados
import { ExpandingSearch } from "pingaui";

export default () => <ExpandingSearch label="Buscar" placeholder="Buscar páginas" items={[{ id: "1", title: "Clientes", group: "Páginas" }, { id: "2", title: "Conversas", group: "Páginas" }, { id: "3", title: "Relatórios", group: "Páginas" }]} suggestions={[{ id: "1", title: "Clientes" }]} />;
