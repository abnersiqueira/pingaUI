import type { MessageRejection } from "./useAnexos";

export interface MessageInputLabels {
  /** Nome do campo para o leitor de tela. */
  field: string;
  placeholder: string;
  notePlaceholder: string;
  send: string;
  sending: string;
  sent: string;
  saveNote: string;
  stop: string;
  voice: string;
  /** O que dizer quando `onSend` falha. Recebe o erro. */
  sendError: (error: unknown) => string;
  retry: string;
  dismiss: string;
  mode: string;
  reply: string;
  note: string;
  noteHint: string;
  waitResponse: string;
  attach: string;
  attachments: string;
  dropFiles: string;
  remove: string;
  uploadFailed: string;
  /** A linha acima dos anexos. */
  uploadStatus: (count: { total: number; uploading: number; failed: number }) => string;
  rejected: (reason: MessageRejection["reason"], limits: { maxSize?: string; maxFiles?: number }) => string;
  /** Quanto falta para o limite; negativo quando passou. */
  counter: (remaining: number) => string;
  overLimit: (excess: number) => string;
  options: (count: number, label: string) => string;
  searching: string;
  noOptions: string;
  optionsError: string;
}

const s = (n: number) => (n === 1 ? "" : "s");

export const padrao: MessageInputLabels = {
  field: "Mensagem", placeholder: "Escreva uma mensagem", notePlaceholder: "Escreva para a equipe", send: "Enviar mensagem", sending: "Enviando…", sent: "Mensagem enviada", saveNote: "Salvar nota", stop: "Parar resposta", voice: "Gravar áudio",
  sendError: () => "A mensagem não foi enviada. O texto e os anexos continuam aqui.",
  retry: "Tentar de novo", dismiss: "Fechar aviso", mode: "Tipo de mensagem", reply: "Resposta", note: "Nota interna", noteHint: "Só a equipe vê",
  waitResponse: "Pare a resposta ou espere terminar para enviar.",
  attach: "Anexar arquivo", attachments: "Anexos", dropFiles: "Solte para anexar", remove: "Remover", uploadFailed: "Falhou",
  uploadStatus: ({ total, uploading, failed }) => failed ? `${failed} anexo${s(failed)} ${failed === 1 ? "falhou" : "falharam"}. Tente de novo ou remova para enviar.`
    : uploading ? `Subindo ${uploading} anexo${s(uploading)}. O envio libera quando terminar.` : `${total} anexo${s(total)}`,
  rejected: (reason, { maxSize, maxFiles }) => reason === "type" ? "Tipo de arquivo não aceito" : reason === "size" ? `Maior que ${maxSize}` : `O limite é de ${maxFiles} anexo${s(maxFiles!)}`,
  counter: n => n < 0 ? `${-n} a mais` : `Restam ${n}`,
  overLimit: n => `Tire ${n} caractere${s(n)} para enviar.`,
  options: (n, label) => `${n} ${n === 1 ? "opção" : "opções"} em ${label}`,
  searching: "Buscando…", noOptions: "Nada encontrado", optionsError: "Não foi possível buscar. Continue digitando para tentar de novo.",
};

export function tamanho(bytes: number) {
  const [n, unidade] = bytes < 1024 ? [bytes, "B"] : bytes < 1024 ** 2 ? [bytes / 1024, "KB"] : bytes < 1024 ** 3 ? [bytes / 1024 ** 2, "MB"] : [bytes / 1024 ** 3, "GB"];
  return `${n.toLocaleString("pt-BR", { maximumFractionDigits: n < 10 ? 1 : 0 })} ${unidade}`;
}
