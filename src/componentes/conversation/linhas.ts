import type { ConversationLabels, ConversationMessage } from "./tipos";

// Na mão: criar um Intl.DateTimeFormat custava um quinto do tempo de abrir a conversa.
const meses = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const dois = (n: number) => String(n).padStart(2, "0");

export const textos: ConversationLabels = {
  user: "Você", assistant: "IA", operator: "Atendente", system: "Aviso",
  messages: "Mensagens", empty: "Nenhuma mensagem ainda", loading: "Carregando a conversa…", loadError: "Não foi possível carregar a conversa.",
  refreshError: "Não foi possível atualizar a conversa.", retry: "Tentar de novo",
  loadOlder: "Carregar anteriores", loadingOlder: "Carregando anteriores…", olderError: "Falha ao carregar.", start: "Começo da conversa",
  today: "Hoje", yesterday: "Ontem",
  day: (d, esteAno) => `${d.getDate() === 1 ? "1º" : d.getDate()} de ${meses[d.getMonth()]}${esteAno ? "" : ` de ${d.getFullYear()}`}`, time: d => `${dois(d.getHours())}:${dois(d.getMinutes())}`,
  newMessages: n => (n === 1 ? "1 nova mensagem" : `${n} novas mensagens`), arriving: "Resposta chegando", toEnd: "Ir para o fim",
  responding: "Respondendo", ready: "Resposta pronta.", failed: "A resposta falhou.", cancelled: "Você interrompeu a resposta.",
  interrupted: "A resposta parou no meio.", truncated: "A resposta chegou ao limite de tamanho.", continue: "Continuar",
  sending: "Enviando…", notSent: "Não foi enviada.", resend: "Enviar de novo",
  copy: "Copiar", copied: "Copiado", copyError: "Não copiou",
  edit: "Editar", editField: "Editar mensagem", save: "Salvar", saving: "Salvando…", cancel: "Cancelar", saveError: "Não foi possível salvar. Seu texto continua aqui.",
  regenerate: "Refazer resposta", good: "Boa resposta", bad: "Resposta ruim",
  version: (n, total) => `${n} de ${total}`, previousVersion: "Versão anterior", nextVersion: "Próxima versão",
  search: "Buscar na conversa", searchCount: (n, total) => `${n} de ${total}`, noResults: "Nada encontrado",
  previousResult: "Resultado anterior", nextResult: "Próximo resultado", closeSearch: "Fechar busca",
  moments: "Momentos da conversa", match: "Encontrado na busca", moreMoments: n => `mais ${n}`,
};

export const emAndamento = (m: ConversationMessage) => m.status === "pending" || m.status === "running";
export const diaDe = (m: ConversationMessage) => new Date(m.createdAt).setHours(0, 0, 0, 0);

export function nomeDoDia(dia: number, hoje: Date, t: ConversationLabels) {
  // Arredonda: com horário de verão, um dia pode ter 23 horas.
  const data = new Date(dia), distancia = Math.round((hoje.getTime() - dia) / 864e5);
  return distancia === 0 ? t.today : distancia === 1 ? t.yesterday : t.day(data, data.getFullYear() === hoje.getFullYear());
}
/** "Hoje, 14:32". Vazio se a data não vale. */
export const quando = (m: ConversationMessage, hoje: Date, t: ConversationLabels) => (Number.isNaN(diaDe(m)) ? "" : `${nomeDoDia(diaDe(m), hoje, t)}, ${t.time(new Date(m.createdAt))}`);

export interface Linhas {
  ids: string[];
  papeis: string[];
  /** A identidade de cada linha: não muda quando o id provisório vira o definitivo. */
  chaves: string[];
  /** Em que posição está a chave. O índice só é montado quando alguém pergunta. */
  lugar: (chave: string | undefined) => number | undefined;
  /** As que chegaram no fim nesta mudança. */
  novas: Set<string>;
}

const linhasDe = (ids: string[], papeis: string[], chaves: string[], novas: string[]): Linhas => {
  let indice: Map<string, number> | undefined;
  return { ids, papeis, chaves, novas: new Set(novas), lugar: chave => (chave === undefined ? undefined : (indice ??= new Map(chaves.map((c, i) => [c, i]))).get(chave)) };
};

export const mudou = (antes: Linhas, lista: readonly ConversationMessage[]) => antes.ids.length !== lista.length || lista.some((m, i) => m.id !== antes.ids[i]);

/** Um id que some e outro que aparece no mesmo lugar, com o mesmo papel, são a mesma linha: provisório trocado, ou outra versão da resposta. */
export function herdar(antes: Linhas | null, lista: readonly ConversationMessage[], calado: boolean): Linhas {
  const ids = lista.map(m => m.id), papeis = lista.map(m => m.role);
  if (!antes?.ids.length) return linhasDe(ids, papeis, ids, antes && !calado ? ids : []);
  const era = new Map(antes.ids.map((id, i) => [id, i])), agora = new Set(ids);
  // Mensagens antigas no começo empurram as outras: o "mesmo lugar" conta a partir da primeira que ficou.
  const ancora = ids.findIndex(id => era.has(id)), passo = ancora < 0 ? 0 : era.get(ids[ancora]!)! - ancora;
  const herdadas = ids.map((id, i) => {
    const j = era.get(id) ?? i + passo;
    return era.has(id) || (j >= 0 && j < antes.ids.length && !agora.has(antes.ids[j]!) && antes.papeis[j] === papeis[i]) ? antes.chaves[j]! : null;
  });
  const usadas = new Set(herdadas);
  const chaves = herdadas.map((herdada, i) => {
    if (herdada !== null) return herdada;
    let chave = ids[i]!;
    while (usadas.has(chave)) chave += "'";
    usadas.add(chave);
    return chave;
  });
  const ultima = herdadas.findLastIndex(h => h !== null);
  return linhasDe(ids, papeis, chaves, !calado && ultima >= 0 ? chaves.slice(ultima + 1) : []);
}

const LIMITE = 280;
/** O que o leitor de tela ouve de uma resposta: ela inteira, se for curta. */
export function falaDe(texto: string, pronta: string) {
  const limpo = texto.replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[*`~]|^\s*(?:#+|>|[-+])\s/gm, "").trim();
  if (limpo.length <= LIMITE) return limpo;
  const primeiro = limpo.split(/\n\s*\n/)[0]!;
  return `${primeiro.length <= LIMITE ? primeiro : `${primeiro.slice(0, LIMITE).replace(/\s+\S*$/, "")}…`} ${pronta}`;
}
