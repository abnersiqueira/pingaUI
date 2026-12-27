// Servidor de mentira, sem rede e sem sorteio: a mesma sequência de cliques dá sempre o mesmo resultado.
import type { DataGridChange, KanbanMove, KanbanSuggestion, MessageDraft, TraceStep } from "pingaui";
import { useSyncExternalStore } from "react";
import { conversas, esperaVoce, EU, historico, negocios, novoId, porUrgencia, respostas, roteiros, sugestoes, type Arquivo, type Conversa, type Mensagem, type Negocio, type Pedido, type Situacao } from "./dados";

export const simulacoes = [
  { value: "normal", label: "Tudo funcionando", description: "Respostas em até um segundo" },
  { value: "lento", label: "Servidor lento", description: "Tudo leva quatro vezes mais" },
  { value: "envio", label: "Falha ao enviar", description: "O primeiro envio falha; o segundo dá certo" },
  { value: "queda", label: "Conexão cai na resposta", description: "O texto para no meio" },
  { value: "ferramenta", label: "Ferramenta não responde", description: "A consulta espera e desiste" },
  { value: "aprovacao", label: "Aprovação que vence", description: "O prazo acaba em 8 segundos" },
  { value: "acao", label: "Ação aprovada que falha", description: "A primeira não sai; tentar de novo dá certo" },
] as const;
export type Simulacao = (typeof simulacoes)[number]["value"];

interface Estado {
  simulacao: Simulacao;
  fila: Conversa[];
  /** Só as conversas já abertas. */
  mensagens: Record<string, Mensagem[]>;
  negocios: Negocio[];
  sugestoes: KanbanSuggestion[];
  /** Os pedidos já vistos, esperando ou não, na ordem em que chegaram. */
  pedidos: Endereco[];
  /** O que foi aprovado e ainda não saiu, ou não conseguiu sair. */
  envios: Envio[];
  /** A pessoa parou de receber conversas novas. */
  pausada: boolean;
  /** Ao resolver uma conversa, abre a próxima que espera. */
  proximaSozinha: boolean;
}
/** Onde está um pedido: a conversa e a mensagem que o traz. */
export interface Endereco { conversa: string; mensagem: string }
export interface Envio extends Endereco { titulo: string; empresa: string; situacao: "espera" | "saindo" | "falhou" | "feito" }
let estado: Estado = { simulacao: "normal", fila: conversas, mensagens: {}, negocios, sugestoes, pedidos: [], envios: [], pausada: false, proximaSozinha: true };
const ouvintes = new Set<() => void>();
const ouvir = (f: () => void) => { ouvintes.add(f); return () => { ouvintes.delete(f); }; };
const mudar = (parte: Partial<Estado>) => { estado = { ...estado, ...parte }; ouvintes.forEach(f => f()); };
/** `ler` devolve um pedaço do estado, sem criar objeto novo: quem lê a fila não redesenha a cada pedaço de texto. */
export const useServidor = <T,>(ler: (e: Estado) => T) => useSyncExternalStore(ouvir, () => ler(estado));

const espera = (ms: number, sinal?: AbortSignal) => new Promise<void>((pronto, parou) => {
  const relogio = setTimeout(pronto, estado.simulacao === "lento" ? ms * 4 : ms);
  sinal?.addEventListener("abort", () => { clearTimeout(relogio); parou(sinal.reason); }, { once: true });
});

/** O que já falhou desde que a simulação foi escolhida: na segunda vez, dá certo. */
const falharam = new Set<string>();
const falharUmaVez = (simulacao: Simulacao, chave: string) => {
  if (estado.simulacao !== simulacao || falharam.has(chave)) return false;
  falharam.add(chave);
  return true;
};

const daFila = (id: string) => estado.fila.find(c => c.id === id)!;
const mudarConversa = (id: string, parte: Partial<Conversa>) => mudar({ fila: estado.fila.map(c => (c.id === id ? { ...c, ...parte } : c)) });
const situar = (id: string, situacao: Situacao, mais?: Partial<Conversa>) => { if (daFila(id).situacao !== situacao) mudarConversa(id, { situacao, desde: Date.now(), colega: undefined, pedido: undefined, ...mais }); };
const mudarMensagem = (id: string, mensagem: string, parte: (m: Mensagem) => Partial<Mensagem>) => {
  const lista = estado.mensagens[id]!, i = lista.findLastIndex(m => m.id === mensagem);
  mudar({ mensagens: { ...estado.mensagens, [id]: lista.with(i, { ...lista[i]!, ...parte(lista[i]!) }) } });
};

let aberta: string | null = null;
const acrescentar = (id: string, m: Omit<Mensagem, "id" | "createdAt">) => {
  const nova: Mensagem = { id: novoId(id), createdAt: Date.now(), ...m };
  mudar({ mensagens: { ...estado.mensagens, [id]: [...estado.mensagens[id]!, nova] } });
  if (m.role === "user") mudarConversa(id, { resumo: m.content, naoLidas: aberta === id ? 0 : daFila(id).naoLidas + 1 });
  return nova.id;
};
const avisar = (id: string, content: string) => acrescentar(id, { role: "system", content });
const doCliente = (id: string, content: string) => acrescentar(id, { role: "user", content, author: { name: daFila(id).cliente.contato } });

const correndo = new Map<string, AbortController>();

async function responder(id: string, refazer?: Mensagem) {
  const roteiro = roteiros[id] ?? roteiros.geral!, controle = new AbortController(), { signal } = controle;
  correndo.get(id)?.abort("outra");
  correndo.set(id, controle);
  const m = refazer?.id ?? acrescentar(id, { role: "assistant", content: "", status: "running", author: { name: "Assistente" } });
  const pedacos = roteiro.texto.match(/\s*\S{1,5}/g)!;
  // Depois de uma queda, continua de onde parou: o que a pessoa já leu não some.
  let ditos = refazer?.status === "interrupted" ? refazer.content.match(/\s*\S{1,5}/g)!.length : 0, passos: TraceStep[] = ditos ? refazer!.passos! : [];
  const passo = (parte: Partial<TraceStep>) => { passos = passos.with(-1, { ...passos.at(-1)!, ...parte }); mudarMensagem(id, m, () => ({ passos })); };
  mudarMensagem(id, m, a => ({ status: "running", content: ditos ? a.content : "", passos, fontes: roteiro.fontes, pedido: undefined }));
  try {
    if (!ditos) for (const [i, p] of roteiro.passos.entries()) {
      passos = [...passos, { id: `${m}-p${i}`, title: p.fazendo, status: "running", startedAt: Date.now(), input: p.entrada, onCancel: () => parar(id) }];
      mudarMensagem(id, m, () => ({ passos }));
      if (p.entrada && falharUmaVez("ferramenta", id)) {
        await espera(6000, signal);
        passo({ status: "timeout", duration: 6000, onCancel: undefined, detail: "O sistema de consulta não respondeu em 6 segundos." });
        mudarMensagem(id, m, () => ({ status: "error" }));
        return;
      }
      await espera(p.ms, signal);
      passo({ status: "success", title: p.feito, result: p.resultado, output: p.saida, duration: p.ms, onCancel: undefined });
    }
    const queda = !ditos && falharUmaVez("queda", id) ? Math.floor(pedacos.length * 0.45) : Infinity;
    // Pelo relógio, e não por contagem: com a máquina lenta, os pedaços chegam juntos, como em uma conexão de verdade.
    const inicio = performance.now(), jaDitos = ditos, porSegundo = (roteiro.porSegundo ?? 45) / (estado.simulacao === "lento" ? 4 : 1);
    await new Promise<void>((pronto, parou) => {
      const relogio = setInterval(() => {
        const ate = Math.min(pedacos.length, queda, jaDitos + Math.floor(((performance.now() - inicio) / 1000) * porSegundo));
        if (ate > ditos) { ditos = ate; mudarMensagem(id, m, () => ({ content: pedacos.slice(0, ditos).join("") })); }
        if (ditos >= pedacos.length || ditos >= queda) { clearInterval(relogio); pronto(); }
      }, 1000 / porSegundo);
      signal.addEventListener("abort", () => { clearInterval(relogio); parou(signal.reason); }, { once: true });
    });
    if (ditos < pedacos.length) { mudarMensagem(id, m, () => ({ status: "interrupted" })); return; }
    const { pedido } = roteiro, prazo = estado.simulacao === "aprovacao" ? 8000 : 30 * 60_000;
    mudarMensagem(id, m, () => ({ status: "success", ...(pedido ? { pedido: { ...pedido, id: `${m}-pedido`, status: "waiting", venceEm: Date.now() + prazo } } : {}) }));
    if (pedido) { situar(id, "aprovacao", { pedido: pedido.curto }); contarPrazo(id, m, prazo); anotar(id, m); }
  } catch {
    passos = passos.map(p => (p.status === "running" ? { ...p, status: "cancelled", onCancel: undefined } : p));
    mudarMensagem(id, m, () => ({ status: "cancelled", passos }));
  } finally {
    if (correndo.get(id) === controle) correndo.delete(id);
  }
}

const prazos = new Map<string, ReturnType<typeof setTimeout>>();
const mudarPedido = (id: string, m: string, parte: Partial<Pedido>) => mudarMensagem(id, m, a => ({ pedido: { ...a.pedido!, ...parte } }));
export const pedidoDe = (id: string, m: string) => estado.mensagens[id]!.find(a => a.id === m)!.pedido!;
const anotar = (conversa: string, mensagem: string) => { if (!estado.pedidos.some(p => p.mensagem === mensagem)) mudar({ pedidos: [...estado.pedidos, { conversa, mensagem }] }); };
const depoisDoPedido = (id: string) => { if (daFila(id).situacao === "aprovacao") situar(id, "ia"); };
function contarPrazo(id: string, m: string, ms: number) {
  clearTimeout(prazos.get(m));
  prazos.set(m, setTimeout(() => {
    if (pedidoDe(id, m).status !== "waiting") return;
    mudarPedido(id, m, { status: "expired" });
    depoisDoPedido(id);
  }, ms));
}

const trazidas = new Map<string, Promise<void>>();
/** Traz as mensagens uma vez só, sem marcar nada como lido. */
function trazer(id: string) {
  const buscar = async () => {
    if (estado.simulacao === "lento") await espera(400);
    mudar({ mensagens: { ...estado.mensagens, [id]: historico[id]!() } });
    for (const m of estado.mensagens[id]!) if (m.pedido) { contarPrazo(id, m.id, m.pedido.venceEm! - Date.now()); anotar(id, m.id); }
    if (estado.simulacao === "aprovacao") encurtarPrazos();
  };
  return trazidas.get(id) ?? trazidas.set(id, buscar()).get(id)!;
}
/** As últimas mensagens, para conferir sem abrir: a conversa continua como não lida. */
export async function espiar(id: string) {
  await trazer(id);
  return estado.mensagens[id]!.slice(-3);
}
/** Os pedidos de conversas que ninguém abriu ainda. */
export const trazerPedidos = () => Promise.all(estado.fila.filter(c => c.situacao === "aprovacao").map(c => trazer(c.id)));

const iniciadas = new Set<string>();
/** Traz as mensagens e marca como lida. Na primeira vez, o cliente escreve logo em seguida, e a IA responde. */
export async function abrir(id: string) {
  aberta = id;
  if (daFila(id).naoLidas) mudarConversa(id, { naoLidas: 0 });
  if (iniciadas.has(id)) return;
  iniciadas.add(id);
  await trazer(id);
  const pergunta = roteiros[id]?.pergunta;
  if (!pergunta) return;
  await espera(900);
  doCliente(id, pergunta);
  await espera(500);
  if (daFila(id).situacao === "ia") await responder(id);
}
export const fechar = () => { aberta = null; };

export const parar = (id: string) => correndo.get(id)?.abort("parou");
export const refazer = (id: string, m: string) => { void responder(id, estado.mensagens[id]!.find(a => a.id === m)); };
export const avaliar = (id: string, m: string, feedback: "up" | "down") => mudarMensagem(id, m, a => ({ feedback: a.feedback === feedback ? undefined : feedback }));

export function assumir(id: string) {
  parar(id);
  situar(id, "voce");
  avisar(id, `${EU} assumiu a conversa`);
}
export function devolver(id: string) {
  situar(id, "ia");
  avisar(id, "O Assistente voltou a atender");
  if (estado.mensagens[id]!.findLast(m => m.role !== "system" && !m.nota)?.role === "user") void responder(id);
}
/** Devolve como desfazer. */
export function resolver(id: string) {
  const { situacao, desde, colega, pedido } = daFila(id);
  parar(id);
  situar(id, "resolvida");
  avisar(id, "Conversa resolvida");
  return () => { mudarConversa(id, { situacao, desde, colega, pedido }); avisar(id, "Conversa reaberta"); };
}
/** A próxima que espera a pessoa, na ordem da fila. */
export const proxima = (depoisDe: string) => estado.fila.filter(c => c.id !== depoisDe && esperaVoce(c)).sort(porUrgencia)[0]?.id;
export const proximaSozinha = () => estado.proximaSozinha;
export const seguirSozinha = (sim: boolean) => mudar({ proximaSozinha: sim });
export async function pausar(pausada: boolean) {
  await espera(400);
  if (falharUmaVez("envio", "pausa")) throw new Error("O servidor não respondeu. Tente de novo.");
  mudar({ pausada });
}

const vez = new Map<string, number>();
export async function enviar(id: string, { text, attachments }: MessageDraft<Arquivo>, nota: boolean) {
  await espera(300);
  if (falharUmaVez("envio", `mensagem ${id}`)) throw new Error("503");
  acrescentar(id, { role: "operator", content: text, author: { name: EU }, nota, arquivos: attachments.map(a => a.ref) });
  if (nota) return;
  const i = vez.get(id) ?? 0;
  vez.set(id, i + 1);
  void espera(2500).then(() => { if (daFila(id).situacao === "voce") doCliente(id, respostas[i % respostas.length]!); });
}
export async function subir(file: File, { onProgress, signal }: { onProgress: (fracao: number) => void; signal: AbortSignal }): Promise<Arquivo> {
  for (let i = 1; i <= 5; i++) { await espera(120, signal); onProgress(i / 5); }
  return { nome: file.name, tamanho: file.size < 1e6 ? `${Math.max(1, Math.round(file.size / 1e3))} KB` : `${(file.size / 1e6).toFixed(1).replace(".", ",")} MB` };
}

const DESFAZER = 6000;
const mudarEnvio = (m: string, situacao: Envio["situacao"] | null) => mudar({ envios: estado.envios.flatMap(e => (e.mensagem !== m ? e : situacao ? { ...e, situacao } : [])) });
/** Como a conversa estava antes da decisão, para voltar a ela. */
const antesDe = new Map<string, Partial<Conversa>>();
const saidas = new Map<string, ReturnType<typeof setTimeout>>();

/** `janela`: por quanto tempo dá para desfazer. A ação só sai do sistema depois dela. */
export async function decidir(id: string, m: string, status: "approved" | "denied", nota?: string, ajustes: Record<string, string> = {}, janela = DESFAZER) {
  await espera(600);
  if (falharUmaVez("envio", `pedido ${m}`)) throw new Error("503");
  // A mesma decisão pode chegar duas vezes, de duas abas: só a primeira vale.
  if (pedidoDe(id, m).status !== "waiting") return;
  const pedido = pedidoDe(id, m), agora = Date.now(), { situacao, desde, pedido: curto, cliente } = daFila(id);
  antesDe.set(m, { situacao, desde, pedido: curto });
  mudarPedido(id, m, {
    status, decidedBy: EU, decidedAt: agora, decisionNote: nota, undoUntil: agora + janela,
    changes: pedido.changes?.map(c => (c.id && ajustes[c.id] !== undefined ? { ...c, after: ajustes[c.id] } : c)),
  });
  depoisDoPedido(id);
  if (status === "approved") mudar({ envios: [...estado.envios.filter(e => e.mensagem !== m), { conversa: id, mensagem: m, titulo: pedido.title, empresa: cliente.empresa, situacao: "espera" }] });
  saidas.set(m, setTimeout(() => {
    mudarPedido(id, m, { undoUntil: undefined });
    if (status === "approved") void sair(id, m);
  }, janela));
}
/** A ação aprovada sai do sistema. */
export async function sair(id: string, m: string) {
  mudarEnvio(m, "saindo");
  await espera(700);
  const falhou = falharUmaVez("acao", m);
  mudarPedido(id, m, { status: falhou ? "failed" : "approved" });
  mudarEnvio(m, falhou ? "falhou" : "feito");
  if (!falhou) avisar(id, pedidoDe(id, m).feito);
}
export const esquecerEnvio = (m: string) => mudarEnvio(m, null);

async function voltarAtras(id: string, m: string, status: "undone" | "waiting") {
  await espera(200);
  if (!pedidoDe(id, m).undoUntil) throw new Error("409");
  clearTimeout(saidas.get(m));
  mudarEnvio(m, null);
  mudarPedido(id, m, { status, decidedAt: Date.now(), undoUntil: undefined });
}
/** O pedido acaba ali, sem efeito. */
export const desfazer = (id: string, m: string) => voltarAtras(id, m, "undone");
/** O pedido volta a esperar, como se ninguém tivesse decidido. */
export async function reabrir(id: string, m: string) {
  await voltarAtras(id, m, "waiting");
  mudarPedido(id, m, { decidedAt: undefined, decidedBy: undefined, decisionNote: undefined });
  contarPrazo(id, m, Math.max(0, pedidoDe(id, m).venceEm! - Date.now()));
  // Alguém pode ter assumido a conversa nesse meio-tempo.
  if (daFila(id).situacao === "ia") mudarConversa(id, antesDe.get(m)!);
}

function encurtarPrazos() {
  for (const [id, lista] of Object.entries(estado.mensagens)) for (const m of lista) if (m.pedido?.status === "waiting") { mudarPedido(id, m.id, { venceEm: Date.now() + 8000 }); contarPrazo(id, m.id, 8000); }
}
export function simular(simulacao: Simulacao) {
  falharam.clear();
  mudar({ simulacao });
  if (simulacao === "aprovacao") encurtarPrazos();
}

export async function mover({ itemId, to }: KanbanMove<Negocio>) {
  await espera(350);
  if (falharUmaVez("envio", "negocio")) throw new Error("503");
  const item = { ...estado.negocios.find(n => n.id === itemId)!, etapa: to.column }, outros = estado.negocios.filter(n => n.id !== itemId), coluna = outros.filter(n => n.etapa === to.column);
  coluna.splice(to.index, 0, item);
  mudar({ negocios: [...outros.filter(n => n.etapa !== to.column), ...coluna], sugestoes: estado.sugestoes.filter(s => s.itemId !== itemId) });
}
export const recusarSugestao = (s: KanbanSuggestion) => mudar({ sugestoes: estado.sugestoes.filter(o => o !== s) });
export async function salvarNegocios(mudancas: DataGridChange<Negocio>[]) {
  await espera(400);
  if (falharUmaVez("envio", "negocio")) throw new Error("503");
  const porLinha = new Map<string, Partial<Negocio>>();
  for (const { id, key, value } of mudancas) porLinha.set(id, { ...porLinha.get(id), [key]: value });
  // Quem mudou de etapa pela planilha não precisa mais da sugestão.
  mudar({ negocios: estado.negocios.map(n => (porLinha.has(n.id) ? { ...n, ...porLinha.get(n.id) } : n)), sugestoes: estado.sugestoes.filter(s => !porLinha.get(s.itemId)?.etapa) });
}
export const carregarPainel = () => espera(500);
