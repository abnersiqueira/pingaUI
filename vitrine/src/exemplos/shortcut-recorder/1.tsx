// Grava um atalho de teclado e avisa conflitos
import { ShortcutRecorder } from "pingaui";

export default () => <ShortcutRecorder label="Abrir busca" defaultValue="mod+k" resetValue="mod+k" />;
