// Lista que carrega, com um só anúncio
import { Avatar, Button, Skeleton } from "pingaui";
import { useEffect, useState } from "react";

const clientes = ["Ana Souza", "Bruno Lima", "Carla Reis"];

export default function Exemplo() {
  const [carregando, setCarregando] = useState(true);
  useEffect(() => {
    if (!carregando) return;
    const espera = setTimeout(() => setCarregando(false), 1500);
    return () => clearTimeout(espera);
  }, [carregando]);
  return (
    <div style={{ display: "grid", gap: 16, width: 280 }}>
      <p role="status" style={{ margin: 0 }}>{carregando ? "Carregando clientes…" : "3 clientes"}</p>
      {clientes.map(nome => (
        <Skeleton key={nome} loading={carregando} avatar lines={2}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}><Avatar name={nome} aria-hidden="true" />{nome}</div>
        </Skeleton>
      ))}
      <Button variant="secondary" disabled={carregando} onClick={() => setCarregando(true)}>Carregar de novo</Button>
    </div>
  );
}
