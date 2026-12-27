// Quase no limite, e acima dele
import { UsageMeter } from "pingaui";

export default () => (
  <div style={{ display: "grid", gap: 32 }}>
    <UsageMeter label="Atendentes" limit={20} decimals={0} freeLabel="Vagas" segments={[{ id: "ativos", label: "Ativos", value: 16 }, { id: "convites", label: "Convites enviados", value: 3 }]} />
    <UsageMeter label="Mensagens de campanha em dezembro" unit="mil" limit={20} segments={[{ id: "novidades", label: "Novidades", value: 14.8 }, { id: "cobranca", label: "Cobrança", value: 7.1 }, { id: "lembretes", label: "Lembretes", value: 1.6 }]} />
  </div>
);
