// Uma escolha entre cartões
import { RadioCards } from "pingaui";

export default () => <RadioCards aria-label="Plano" defaultValue="equipe" options={[{ value: "inicial", label: "Inicial", description: "Até 3 atendentes", meta: "R$ 99" }, { value: "equipe", label: "Equipe", description: "Até 20 atendentes", meta: "R$ 299" }]} />;
