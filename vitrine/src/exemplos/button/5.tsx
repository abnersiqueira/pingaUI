// Com ícone
import { Button } from "pingaui";
import { Plus, Settings } from "lucide-react";

export default function Exemplo() {
  return (
    <>
      <Button><Plus size={16} strokeWidth={1.75} absoluteStrokeWidth aria-hidden="true" />Adicionar</Button>
      <Button iconOnly variant="secondary" aria-label="Adicionar contato"><Plus size={16} strokeWidth={1.75} absoluteStrokeWidth aria-hidden="true" /></Button>
      <Button iconOnly variant="ghost" aria-label="Ajustes"><Settings size={16} strokeWidth={1.75} absoluteStrokeWidth aria-hidden="true" /></Button>
    </>
  );
}
