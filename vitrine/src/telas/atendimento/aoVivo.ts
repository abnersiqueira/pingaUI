// A operação inteira, de mentira: centenas de conversas que mudam sozinhas. Sem rede e sem sorteio: a sequência é sempre a mesma.
import { useSyncExternalStore } from "react";

export type Andamento = "ia" | "espera" | "falhou" | "equipe" | "fim";
export interface Execucao {
  id: string; cliente: string; fluxo: string; canal: string; equipe: string; situacao: Andamento; desde: number;
  /** A equipe já foi avisada. */
  avisada?: boolean;
  /** Está na sua fila: abre a conversa. */
  conversa?: string;
}
export interface Operacao {
  lista: Execucao[];
  /** Novas por minuto na última meia hora; a última ainda está em andamento. */
  minutos: { em: number; novas: number; total: number }[];
  pico: { total: number; em: number };
  /** O que a pessoa mudou por aqui: aparece mesmo com a tela pausada. */
  mexidas: ReadonlySet<string>;
}

const negocios = ["Padaria", "Mercado", "Clínica", "Escola", "Farmácia", "Oficina", "Pousada", "Academia", "Livraria", "Floricultura", "Papelaria", "Restaurante", "Ótica", "Loja", "Transportes", "Construtora", "Estúdio", "Pet shop", "Confeitaria", "Laboratório", "Imobiliária", "Contabilidade", "Gráfica", "Sorveteria", "Marcenaria"];
const nomes = ["Ipê", "Jatobá", "Sabiá", "Cerrado", "Mandacaru", "Pampa", "Caatinga", "Araucária", "Buriti", "Jequitibá", "Guará", "Tucano", "Andorinha", "Girassol", "Maracujá", "Caju", "Umbu", "Pitanga", "Aroeira", "Violeta", "São Bento", "Santa Clara", "Bela Vista", "Boa Esperança", "Três Rios", "Alto da Serra", "Vila Nova", "Porto Seguro", "Monte Azul", "Campo Belo", "Lagoa", "Estrela"];
const fluxos = [["Segunda via de boleto", "Financeiro"], ["Troca de pedido", "Suporte"], ["Agendamento", "Suporte"], ["Novo cliente", "Comercial"], ["Rastrear entrega", "Suporte"], ["Nota fiscal", "Financeiro"], ["Orçamento", "Comercial"]] as const;
const canais = ["WhatsApp", "WhatsApp", "Site", "WhatsApp", "Instagram"];
const MINUTO = 60_000, PASSO = 1000;

let semente = 7;
/** De 0 a 1, sempre na mesma sequência. */
const proximo = () => (semente = (semente * 48271) % 2147483647) / 2147483647;
let criadas = 0;
function nova(situacao: Andamento, haMinutos = 0): Execucao {
  const n = criadas++, [fluxo, equipe] = fluxos[n % fluxos.length]!;
  return { id: `e${n}`, cliente: `${negocios[n % negocios.length]} ${nomes[(Math.floor(n / negocios.length) + n) % nomes.length]}`, fluxo, equipe, canal: canais[n % canais.length]!, situacao, desde: Date.now() - Math.round(haMinutos * MINUTO) };
}
function comeco(): Operacao {
  const lista = Array.from({ length: 742 }, () => { const v = proximo(); return nova(v < 0.94 ? "ia" : v < 0.965 ? "espera" : v < 0.974 ? "falhou" : v < 0.99 ? "equipe" : "fim", proximo() * 9); });
  const agora = Math.floor(Date.now() / MINUTO) * MINUTO;
  const minutos = Array.from({ length: 30 }, (_, i) => ({ em: agora - (29 - i) * MINUTO, novas: Math.round(96 + i * 0.9 + proximo() * 34), total: Math.round(655 + i * 2.6 + proximo() * 22) }));
  minutos[29] = { em: agora, novas: Math.round((Date.now() - agora) / MINUTO * 120), total: lista.length };
  return { lista, minutos, pico: { total: 812, em: agora - 47 * MINUTO }, mexidas: new Set() };
}

let estado: Operacao | undefined, relogio: ReturnType<typeof setInterval> | undefined;
const ler = () => (estado ??= comeco());
const ouvintes = new Set<() => void>();
const mudar = (parte: Partial<Operacao>) => { estado = { ...ler(), ...parte }; ouvintes.forEach(f => f()); };

function passo() {
  // Aba escondida: ninguém vê, nada muda.
  if (document.hidden) return;
  const { lista, minutos, pico } = ler(), agora = Date.now(), de = (s: Andamento) => lista.filter(e => e.situacao === s), novas: Execucao[] = [];
  const vira = new Map<string, Andamento>(), sortear = (s: Andamento, para: Andamento, chance: number) => { const grupo = de(s); if (grupo.length && proximo() < chance) vira.set(grupo[Math.floor(proximo() * grupo.length)]!.id, para); };
  sortear("ia", "fim", 1); sortear("ia", "fim", 0.9);
  sortear("ia", "espera", 0.3); sortear("ia", "falhou", 0.1);
  sortear("equipe", "fim", 0.3); sortear("falhou", "ia", de("falhou").length > 9 ? 1 : 0.03);
  // Quem foi avisado vai antes.
  const chamada = de("espera").find(e => e.avisada && agora - e.desde > 2000) ?? de("espera")[0];
  if (chamada && proximo() < (chamada.avisada ? 0.5 : de("espera").length / 70)) vira.set(chamada.id, "equipe");
  const ficam = lista.filter(e => e.situacao !== "fim").map(e => (vira.has(e.id) ? { ...e, situacao: vira.get(e.id)!, desde: agora, avisada: undefined } : e));
  const chegam = Math.max(0, Math.min(5, lista.length - ficam.length + Math.round((742 - lista.length) / 20 + proximo() * 2 - 0.8)));
  for (let i = 0; i < chegam; i++) novas.push(nova("ia"));
  const total = ficam.length + novas.length, minuto = Math.floor(agora / MINUTO) * MINUTO;
  // Os minutos em que ninguém olhava seguem no ritmo de sempre, sem buraco no gráfico.
  const serie = [...minutos];
  while (serie.at(-1)!.em < minuto) serie.push({ em: serie.at(-1)!.em + MINUTO, novas: serie.at(-1)!.em + MINUTO === minuto ? 0 : 108 + Math.round(proximo() * 24), total });
  serie[serie.length - 1] = { em: minuto, novas: serie.at(-1)!.novas + novas.length, total };
  mudar({ lista: [...ficam, ...novas], pico: total > pico.total ? { total, em: agora } : pico, minutos: serie.slice(-30) });
}

const ouvir = (f: () => void) => {
  ouvintes.add(f);
  relogio ??= setInterval(passo, PASSO);
  return () => { ouvintes.delete(f); if (!ouvintes.size) { clearInterval(relogio); relogio = undefined; } };
};
/** Só corre com alguém olhando. */
export const useOperacao = () => useSyncExternalStore(ouvir, ler);

const mexer = (id: string, parte: Partial<Execucao>) => mudar({ lista: ler().lista.map(e => (e.id === id ? { ...e, ...parte } : e)), mexidas: new Set([...ler().mexidas, id]) });
export const avisarEquipe = (id: string) => mexer(id, { avisada: true });
export const tentarDeNovo = (id: string) => mexer(id, { situacao: "ia", desde: Date.now() });
