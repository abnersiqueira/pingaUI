// Ícones que se transformam entre dois estados
import { Button, IconMorph } from "pingaui";
import { useState } from "react";

export default function Exemplo() {
  const [ativo, setAtivo] = useState(false);
  return (
    <Button variant="secondary" aria-pressed={ativo} onClick={() => setAtivo(!ativo)}>
      <IconMorph name="menu" state={ativo} /><IconMorph name="play" state={ativo} /><IconMorph name="heart" state={ativo} /> Alternar
    </Button>
  );
}
