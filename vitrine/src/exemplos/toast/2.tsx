// Com detalhe e ação
import { Button, toast } from "pingaui";

export default function Exemplo() {
  return (
    <Button
      variant="secondary"
      onClick={() => toast({
        title: "Conversa arquivada",
        description: "Ela continua disponível na busca.",
        action: { label: "Desfazer", onAction: () => toast({ title: "Conversa de volta à fila", tone: "success" }) },
      })}
    >
      Arquivar conversa
    </Button>
  );
}
