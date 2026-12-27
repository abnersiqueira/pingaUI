// Árvore de pastas e itens
import { TreeView } from "pingaui";

export default () => <TreeView aria-label="Documentos" defaultExpandedIds={["contratos"]} nodes={[{ id: "contratos", label: "Contratos", children: [{ id: "2025", label: "2025.pdf" }, { id: "2026", label: "2026.pdf" }] }, { id: "marca", label: "Marca", children: [{ id: "logo", label: "logo.svg" }] }]} />;
