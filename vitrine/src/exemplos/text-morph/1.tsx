// Troca de texto que aproveita as letras iguais
import { Button, TextMorph } from "pingaui";
import { useState } from "react";

export default function Exemplo() {
  const [aberto, setAberto] = useState(false);
  return <Button variant="secondary" onClick={() => setAberto(!aberto)}><TextMorph>{aberto ? "Fechar detalhes" : "Abrir detalhes"}</TextMorph></Button>;
}
