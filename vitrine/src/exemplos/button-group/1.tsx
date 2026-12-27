// Ações relacionadas em um só bloco, com menu opcional
import { ButtonGroup } from "pingaui";
import { Copy, FolderInput } from "lucide-react";

export default () => <ButtonGroup label="Edição" items={[{ id: "copiar", label: "Copiar", icon: <Copy size={16} /> }, { id: "mover", label: "Mover", icon: <FolderInput size={16} /> }]} menu={{ label: "Mais ações", items: [{ id: "arquivar", label: "Arquivar" }, { id: "excluir", label: "Excluir", destructive: true }] }} />;
