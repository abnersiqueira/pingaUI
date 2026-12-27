// Opções em pastilhas, uma ou várias
import { ChipGroup } from "pingaui";
import { useState } from "react";

export default function Exemplo() {
  const [canais, setCanais] = useState(["whatsapp"]);
  return <ChipGroup label="Canais" multiple value={canais} onValueChange={setCanais} options={[{ value: "whatsapp", label: "WhatsApp" }, { value: "email", label: "E-mail" }, { value: "telefone", label: "Telefone" }]} />;
}
