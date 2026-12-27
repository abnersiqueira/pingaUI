// Em janela, com ⌘K
import { Button, CommandPaletteDialog, toast } from "pingaui";
import { useEffect, useState } from "react";

const comandos = [
  { id: "1", label: "Nova conversa", description: "com um contato da agenda", group: "Criar", shortcut: "N" },
  { id: "2", label: "Novo cliente", group: "Criar" },
  { id: "3", label: "Ajustes", description: "do seu espaço", group: "Ir para" },
  { id: "4", label: "Relatório de atendimentos", group: "Ir para" },
];

export default function Exemplo() {
  const [aberta, setAberta] = useState(false);
  // O atalho é do sistema: só ele sabe se ⌘K já tem outro dono na tela.
  useEffect(() => {
    const teclar = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "k") return;
      event.preventDefault();
      setAberta(true);
    };
    window.addEventListener("keydown", teclar);
    return () => window.removeEventListener("keydown", teclar);
  }, []);
  return (
    <>
      <Button variant="secondary" onClick={() => setAberta(true)}>Buscar comando</Button>
      <CommandPaletteDialog open={aberta} onOpenChange={setAberta} items={comandos} onSelect={item => toast({ title: item.label })} />
    </>
  );
}
