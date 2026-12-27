// Menu de ações aberto por um botão
import { DropdownMenu } from "pingaui";
import { Copy, Pencil, Trash2 } from "lucide-react";

export default () => <DropdownMenu label="Opções" items={[{ label: "Editar", icon: <Pencil size={16} /> }, { label: "Duplicar", icon: <Copy size={16} /> }, { label: "Excluir", icon: <Trash2 size={16} />, destructive: true, separatorBefore: true }]} />;
