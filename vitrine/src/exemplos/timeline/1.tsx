// Acontecimentos por dia, do mais novo ao mais antigo
import { Timeline } from "pingaui";

const agora = Date.UTC(2026, 11, 23, 15);
export default () => <Timeline label="Histórico" now={agora} timeZone="America/Sao_Paulo" events={[{ id: "1", at: agora - 300_000, actor: "Ana", title: "respondeu ao cliente" }, { id: "2", at: agora - 90_000_000, actor: "Bruno", title: "abriu o chamado", detail: "Cobrança em dobro." }]} />;
