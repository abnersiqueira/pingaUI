// Ação principal com outras ações em um menu ao lado
import { SplitButton } from "pingaui";

export default () => <SplitButton label="Publicar" actions={[{ label: "Agendar" }, { label: "Salvar rascunho" }, { label: "Descartar", destructive: true }]} />;
