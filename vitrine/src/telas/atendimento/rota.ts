import { useSyncExternalStore } from "react";
import { conversas } from "./dados";

export const areas = { atendimento: "Atendimento", negocios: "Negócios", operacao: "Operação", painel: "Painel" };
export type Area = keyof typeof areas;
export interface Rota {
  area: Area;
  conversa: string | null;
  /** Os dados do cliente por cima da conversa, quando não cabem ao lado. */
  cliente: boolean;
  /** Modo decisão: os pedidos em sequência, por cima da conversa, que continua montada. */
  decidindo: boolean;
}

const ouvir = (f: () => void) => { addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); };
const ler = () => location.hash.slice(1);
/** O endereço guarda a área, a conversa e o que está por cima dela: o Voltar do navegador e o do celular funcionam sem mais nada. */
export function useRota(): Rota {
  const [area = "", conversa = "", parte] = useSyncExternalStore(ouvir, ler).split("/");
  return { area: area in areas ? (area as Area) : "atendimento", conversa: conversas.some(c => c.id === conversa) ? conversa : null, cliente: parte === "cliente", decidindo: parte === "decidir" };
}
/** Fora do React, e na hora: duas teclas seguidas não esperam a tela redesenhar. */
export const conversaAgora = () => ler().split("/")[1] ?? "";
export const irPara = (conversa: string) => { location.hash = `#atendimento/${conversa}`; };

let foco: HTMLElement | null = null, entrou = false;
/** Entra no modo decisão e guarda onde a pessoa estava. */
export function decidirAgora() {
  foco = document.activeElement as HTMLElement | null;
  entrou = true;
  location.hash = `#atendimento/${conversaAgora()}/decidir`;
}
/** Volta para onde a pessoa estava. Quem chegou pelo endereço não tem para onde voltar. */
export function sairDaDecisao() {
  if (entrou) history.back(); else location.replace(`#atendimento/${conversaAgora()}`);
  entrou = false;
}
/** Onde estava o foco antes do modo decisão. */
export const focoDeAntes = () => (foco?.isConnected && foco !== document.body ? foco : null);
