// Barra flutuante de ações, com dicas e atalhos
import { FloatingButtonGroup } from "pingaui";
import { Bold, Italic, Link } from "lucide-react";

export default () => <FloatingButtonGroup label="Formatação" variant="floating" iconOnly items={[{ id: "negrito", label: "Negrito", icon: <Bold size={16} />, shortcut: "⌘B" }, { id: "italico", label: "Itálico", icon: <Italic size={16} />, shortcut: "⌘I" }, { type: "separator" }, { id: "link", label: "Link", icon: <Link size={16} /> }]} />;
