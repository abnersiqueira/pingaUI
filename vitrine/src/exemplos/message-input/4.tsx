// Com a sua marca
import { PingaTheme, MessageInput, type MessageTrigger } from "pingaui";
import { SendHorizontal } from "lucide-react";
import type { CSSProperties } from "react";

const iniciais = (nome: string) => <span style={{ display: "grid", placeItems: "center", width: 28, height: 28, background: "var(--g-accent-soft)", color: "var(--g-accent)", fontSize: 11, fontWeight: 700 }}>{nome.split(" ").map(p => p[0]).join("")}</span>;
const gatilhos: MessageTrigger[] = [{ char: "@", label: "Equipe", items: ["Lia Prado", "Rui Teles", "Nina Alves"].map(label => ({ id: label, label, icon: iniciais(label) })) }];
// Medidas: botão maior e quadrado, e um campo que já começa com três linhas.
const medidas = { "--g-message-input-button-size": "44px", "--g-message-input-send-radius": "0px", "--g-message-input-min-height": "88px" } as CSSProperties;

export default () => (
  <PingaTheme accent="#ff5a00" shape="square" theme="light">
    <div style={{ width: "100%", maxWidth: 560, padding: 20, background: "var(--g-bg)" }}>
      <MessageInput
        appearance="flat" style={medidas} onSend={() => {}} triggers={gatilhos} onUpload={async () => 1}
        defaultValue={{ text: "O portão da doca 3 não fecha. @Rui Teles já viu.", mentions: [{ id: "Rui Teles", label: "Rui Teles", start: 30, end: 40 }], attachments: [] }}
        placeholder="Conte o que aconteceu" labels={{ send: "Abrir chamado", attach: "Juntar prova" }}
        sendIcon={<SendHorizontal size={20} strokeWidth={2} aria-hidden="true" />}
      />
    </div>
  </PingaTheme>
);
