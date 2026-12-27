// Carregando e desativado
import { Button } from "pingaui";
import { useState } from "react";

export default function Exemplo() {
  const [carregando, setCarregando] = useState(false);
  const carregar = () => { setCarregando(true); setTimeout(() => setCarregando(false), 1200); };
  return (
    <>
      <Button loading={carregando} onClick={carregar}>Ver carregando</Button>
      <Button variant="secondary" loading>Carregando</Button>
      <Button disabled>Desativado</Button>
      <Button variant="secondary" disabled>Desativado</Button>
    </>
  );
}
