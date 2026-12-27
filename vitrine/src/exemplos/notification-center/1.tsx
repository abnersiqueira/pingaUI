// Notificações com lidas, não lidas e detalhes
import { NotificationCenter } from "pingaui";

export default () => <NotificationCenter notifications={[{ id: "1", title: "Nova mensagem", description: "Ana respondeu ao orçamento.", time: "5 min", tone: "info" }, { id: "2", title: "Pagamento recebido", time: "1 h", read: true, tone: "success" }]} />;
