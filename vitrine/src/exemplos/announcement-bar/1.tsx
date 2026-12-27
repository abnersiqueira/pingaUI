// Faixa de avisos no topo, com rodízio
import { AnnouncementBar } from "pingaui";

export default () => <AnnouncementBar messages={[{ id: "1", message: "Nova integração com o WhatsApp", action: { label: "Conhecer", href: "#" } }, { id: "2", message: "Manutenção no domingo, às 2h" }]} />;
