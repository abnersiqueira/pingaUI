// Com foto, situação e ação
import { Avatar, Button, Item, ItemGroup } from "pingaui";
import { useState } from "react";

const pessoas = [
  { nome: "Ana Souza", texto: "Oi, meu pedido ainda não chegou", hora: "10:42" },
  { nome: "Bruno Lima", texto: "Pode mandar o boleto?", hora: "10:15" },
  { nome: "Carla Reis", texto: "Obrigada pela ajuda!", hora: "09:58" },
];

export default function Exemplo() {
  const [atual, setAtual] = useState("Ana Souza");
  return (
    <ItemGroup label="Conversas" style={{ maxWidth: 480 }}>
      {pessoas.map(p => (
        <Item
          key={p.nome} title={p.nome} description={p.texto} meta={p.hora} media={<Avatar name={p.nome} aria-hidden="true" />}
          selected={atual === p.nome} onSelect={() => setAtual(p.nome)}
          actions={<Button size="sm" variant="ghost" aria-label={`Transferir ${p.nome}`}>Transferir</Button>}
        />
      ))}
    </ItemGroup>
  );
}
