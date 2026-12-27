// Ícone de um projeto
import { Button, EmojiPicker, Field, Popover, PopoverContent, PopoverTrigger } from "pingaui";
import { useState } from "react";

export default function Exemplo() {
  const [icone, setIcone] = useState({ emoji: "🚀", nome: "foguete" }), [aberto, setAberto] = useState(false);
  return (
    <div style={{ display: "flex", alignItems: "end", gap: 8 }}>
      <Popover open={aberto} onOpenChange={setAberto}>
        <PopoverTrigger asChild><Button variant="secondary" iconOnly aria-label={`Ícone do projeto: ${icone.nome}`}><span style={{ fontSize: 20, lineHeight: 1 }}>{icone.emoji}</span></Button></PopoverTrigger>
        <PopoverContent aria-label="Escolher ícone"><EmojiPicker onSelect={(emoji, { name }) => { setIcone({ emoji, nome: name }); setAberto(false); }} /></PopoverContent>
      </Popover>
      <Field label="Nome do projeto" defaultValue="Lançamento de janeiro" />
    </div>
  );
}
