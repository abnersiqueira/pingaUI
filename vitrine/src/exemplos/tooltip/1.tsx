// Dica curta sobre um controle
import { Button, Tooltip } from "pingaui";
import { Send } from "lucide-react";

export default () => <Tooltip content="Enviar agora"><Button iconOnly variant="secondary" aria-label="Enviar"><Send size={16} /></Button></Tooltip>;
