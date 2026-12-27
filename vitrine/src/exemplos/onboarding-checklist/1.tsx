// Lista de primeiros passos, com progresso
import { OnboardingChecklist } from "pingaui";

export default () => <OnboardingChecklist title="Primeiros passos" defaultCompleted={["conta"]} steps={[{ id: "conta", title: "Criar a conta" }, { id: "canal", title: "Conectar o WhatsApp", description: "Leva cerca de 2 minutos.", actionLabel: "Conectar" }, { id: "equipe", title: "Convidar a equipe", actionLabel: "Convidar" }]} />;
