// Menu da conta com situação, tema e saída
import { UserMenu } from "pingaui";
import { Settings, User } from "lucide-react";

export default () => <UserMenu user={{ name: "Ana Souza", email: "ana@exemplo.com.br", plan: "Equipe" }} showName items={[{ label: "Perfil", icon: <User size={16} /> }, { label: "Ajustes", icon: <Settings size={16} /> }]} onSignOut={() => {}} />;
