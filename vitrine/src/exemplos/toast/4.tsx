// Fechar todos
import { Button, toast } from "pingaui";

export default function Exemplo() {
  return <Button variant="ghost" onClick={() => toast.dismiss()}>Fechar avisos</Button>;
}
