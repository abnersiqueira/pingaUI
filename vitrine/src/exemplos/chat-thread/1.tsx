// Conversa com envio, anexos, reações e situação
import { ChatThread } from "pingaui";

export default () => <div style={{ height: 420, width: "100%" }}><ChatThread currentUserId="eu" participants={[{ id: "eu", name: "Você" }, { id: "ana", name: "Ana Souza" }]} defaultMessages={[{ id: "1", authorId: "ana", text: "Oi, meu pedido chegou?", createdAt: "2026-12-23T14:00:00Z" }, { id: "2", authorId: "eu", text: "Chega amanhã até as 12h.", createdAt: "2026-12-23T14:02:00Z", status: "read" }]} /></div>;
