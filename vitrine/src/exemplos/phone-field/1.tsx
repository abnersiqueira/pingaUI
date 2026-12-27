// Do Brasil e de fora
import { PhoneField } from "pingaui";

export default function Exemplo() {
  return (
    <div style={{ display: "grid", gap: 16, width: 320 }}>
      <PhoneField label="WhatsApp" help="Com DDD. De fora do Brasil, comece com +" />
      <PhoneField label="Contato em Portugal" defaultValue="351912345678" />
    </div>
  );
}
