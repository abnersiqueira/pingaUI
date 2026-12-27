// Texto que menciona pessoas com @ e canais com #
import { MentionInput } from "pingaui";

export default () => <MentionInput aria-label="Mensagem" placeholder="Digite @ para citar alguém" people={[{ id: "1", name: "Ana Souza", role: "Suporte" }, { id: "2", name: "Bruno Lima", role: "Vendas" }]} channels={[{ id: "1", name: "suporte", members: 8 }]} />;
