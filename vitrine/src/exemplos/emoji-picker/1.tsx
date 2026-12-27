// Em uma mensagem, no lugar do cursor
import { Button, EmojiPicker, Popover, PopoverContent, PopoverTrigger, Textarea } from "pingaui";
import { Smile } from "lucide-react";
import { useRef, useState } from "react";

export default function Exemplo() {
  const [texto, setTexto] = useState("Seu pedido saiu para entrega"), [aberto, setAberto] = useState(false);
  const campo = useRef<HTMLTextAreaElement>(null);
  const inserir = (emoji: string) => {
    const { selectionStart, selectionEnd } = campo.current!;
    setTexto(texto.slice(0, selectionStart) + emoji + texto.slice(selectionEnd));
    setAberto(false);
  };
  return (
    <div style={{ width: "100%", maxWidth: 420, display: "grid", gap: 8 }}>
      <Textarea ref={campo} label="Mensagem" rows={3} value={texto} onChange={e => setTexto(e.target.value)} />
      <Popover open={aberto} onOpenChange={setAberto}>
        <PopoverTrigger asChild><Button size="sm" variant="secondary" style={{ justifySelf: "start" }}><Smile size={16} strokeWidth={1.75} absoluteStrokeWidth aria-hidden="true" /> Emoji</Button></PopoverTrigger>
        <PopoverContent aria-label="Escolher emoji"><EmojiPicker onSelect={inserir} /></PopoverContent>
      </Popover>
    </div>
  );
}
