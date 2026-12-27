// Busca de comandos pelo teclado
import { CommandPalette } from "pingaui";

export default () => <CommandPalette autoFocus={false} items={[{ id: "1", label: "Nova conversa", group: "Criar", shortcut: "N" }, { id: "2", label: "Novo cliente", group: "Criar" }, { id: "3", label: "Ajustes", group: "Ir para" }]} />;
