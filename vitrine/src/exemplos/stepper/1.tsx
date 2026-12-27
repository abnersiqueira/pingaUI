// Etapas de um processo e onde a pessoa está
import { Stepper } from "pingaui";

export default () => <Stepper current={1} steps={[{ id: "1", label: "Dados" }, { id: "2", label: "Canais" }, { id: "3", label: "Equipe" }]} />;
