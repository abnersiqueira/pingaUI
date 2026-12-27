// Todos os estados
import { MessageInput, type MessageDraft, type MessageInputHandle, type MessageInputProps } from "pingaui";
import { useEffect, useRef } from "react";

const nada = () => {}, nunca = () => new Promise<never>(() => {});
const com = (text: string): MessageDraft => ({ text, mentions: [], attachments: [] });
const contrato = new File(["x".repeat(480_000)], "contrato-de-prestacao-de-servicos.pdf"), foto = new File(["x"], "comprovante.csv");

/** Só para a vitrine: anexa ou envia assim que aparece, para o estado ficar à vista. */
function Estado({ nome, anexar, enviar, ...props }: Partial<MessageInputProps> & { nome: string; anexar?: File[]; enviar?: boolean }) {
  const acao = useRef<MessageInputHandle>(null), caixa = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (anexar) acao.current!.attach(anexar);
    if (enviar) caixa.current!.querySelector<HTMLButtonElement>("[data-state=on]")?.click();
  }, []);
  return (
    <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", alignContent: "start", gap: 8 }}>
      <span style={{ color: "var(--g-muted)", fontSize: 13 }}>{nome}</span>
      <MessageInput ref={caixa} actionRef={acao} onSend={nada} {...props} />
    </div>
  );
}

export default () => (
  <div style={{ width: "100%", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 340px), 1fr))", gap: 24 }}>
    <Estado nome="Vazia" onUpload={nunca} onVoice={nada} />
    <Estado nome="Pronta para enviar" onUpload={nunca} onVoice={nada} defaultValue={{ text: "Oi, @Ana Souza! Pode conferir?", mentions: [{ id: "1", label: "Ana Souza", start: 4, end: 14 }], attachments: [] }} />
    <Estado nome="Resposta em curso" onUpload={nunca} onVoice={nada} responding onStop={nada} defaultValue={com("E a Clínica Vértice?")} />
    <Estado nome="Enviando" onUpload={nunca} onSend={nunca} enviar defaultValue={com("Segue o boleto atualizado.")} />
    <Estado nome="Anexo subindo" anexar={[contrato]} onUpload={(_, { onProgress }) => { onProgress(0.42); return nunca(); }} defaultValue={com("Segue o contrato.")} />
    <Estado nome="Anexo com falha" anexar={[foto]} onUpload={() => Promise.reject(new Error())} defaultValue={com("Segue o comprovante.")} />
    <Estado nome="Arquivos recusados" anexar={[contrato, new File(["x"], "instalador.exe")]} accept=".pdf,.exe" maxSize={100 * 1024} onUpload={nunca} />
    <Estado nome="Envio recusado" enviar onUpload={nunca} onSend={() => Promise.reject(new Error())} defaultValue={com("Bom dia! O boleto foi pago ontem.")} />
    <Estado nome="Passou do limite" maxLength={40} onUpload={nunca} defaultValue={com("Bom dia! Aqui vai uma mensagem maior do que o canal aceita.")} />
    <Estado nome="Nota interna" mode="note" onModeChange={nada} onUpload={nunca} defaultValue={com("Cliente pediu para ligar depois das 14 h.")} />
    <Estado nome="Encerrada" closed={{ reason: "Esta conversa foi encerrada por Ana Souza.", actionLabel: "Reabrir" }} />
    <Estado nome="Sem moldura" appearance="none" onUpload={nunca} />
  </div>
);
