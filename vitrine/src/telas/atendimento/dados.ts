// Tudo aqui é inventado: empresas, pessoas, telefones e valores.
import type { Approval, Cohort, ConversationMessage, ForecastPoint, FunnelStage, HexColor, KanbanSuggestion, SankeyLink, SankeyNode, Source, TraceStep, WaterfallStep } from "pingaui";
import type { ComponentProps } from "react";

export const EU = "Lia Moraes";
export const equipe = [EU, "Theo Sales", "Renata Costa"];
/** Cor de cada pessoa da equipe, a mesma no quadro e na planilha. */
export const cores: Record<string, HexColor> = { [EU]: "#f0c98a", "Theo Sales": "#7fe3bd", "Renata Costa": "#b9ceff" };

/** `voce` e `fila` esperam uma pessoa; `colega` já tem quem cuide. */
export type Situacao = "ia" | "aprovacao" | "voce" | "fila" | "colega" | "resolvida";

export interface Cliente { empresa: string; contato: string; telefone: string; email: string; cidade: string; plano: string; desde: string | null; mensalidade: number; emAtraso?: string }

type PedidoDaPeca = ComponentProps<typeof Approval>;
export interface Pedido extends Pick<PedidoDaPeca, "status" | "title" | "description" | "changes" | "scope" | "risk" | "confirmLabel" | "decidedAt" | "decidedBy" | "decisionNote" | "undoUntil"> {
  id: string;
  venceEm?: number;
  /** Em poucas palavras, para a linha da fila: "10% de desconto". */
  curto: string;
  /** O que ainda dá para voltar atrás depois de decidir. */
  volta: string;
  /** O que a conversa registra quando a ação sai do sistema. */
  feito: string;
}

export interface Arquivo { nome: string; tamanho: string }
export interface Mensagem extends ConversationMessage {
  nota?: boolean;
  arquivos?: Arquivo[];
  passos?: TraceStep[];
  fontes?: Source[];
  pedido?: Pedido;
}

interface Passo { fazendo: string; feito: string; resultado?: string; ms: number; entrada?: Record<string, string>; saida?: Record<string, string> }
export interface Roteiro {
  /** O que o cliente escreve logo depois que a conversa abre. */
  pergunta?: string;
  passos: Passo[];
  texto: string;
  fontes: Source[];
  porSegundo?: number;
  pedido?: Omit<Pedido, "id" | "status">;
}

export interface Conversa {
  id: string;
  cliente: Cliente;
  situacao: Situacao;
  /** Desde quando está nesta situação. */
  desde: number;
  resumo: string;
  naoLidas: number;
  colega?: string;
  /** O que espera decisão, em poucas palavras. */
  pedido?: string;
}

const min = 60_000, agora = Date.now();
const ha = (minutos: number) => agora - minutos * min;

const soLetras = (texto: string) => texto.normalize("NFD").replace(/[^a-z]/gi, "").toLowerCase();
const cliente = (empresa: string, contato: string, fim: string, cidade: string, plano: string, desde: string | null, mensalidade: number, emAtraso?: string): Cliente => ({
  empresa, contato, cidade, plano, desde, mensalidade, emAtraso,
  telefone: `(11) 90000-${fim}`, email: `${soLetras(contato.split(" ")[0]!)}@${soLetras(empresa)}.example`,
});

export const conversas: Conversa[] = [
  { id: "aurora", situacao: "ia", desde: ha(1), naoLidas: 0, resumo: "Bom dia! Tudo certo por aí?", cliente: cliente("Padaria Aurora", "Ana Souza", "1042", "Santos, SP", "Essencial, 2 lojas", "março de 2024", 2480, "Venceu há 12 dias") },
  { id: "vertice", situacao: "aprovacao", pedido: "10% de desconto", desde: ha(6), naoLidas: 1, resumo: "Se tiver um desconto, renovo hoje.", cliente: cliente("Clínica Vértice", "Carlos Prado", "2310", "Campinas, SP", "Completo, 1 unidade", "janeiro de 2023", 1950) },
  { id: "praca", situacao: "aprovacao", pedido: "estorno de R$ 1.560", desde: ha(14), naoLidas: 1, resumo: "Cobraram duas vezes este mês.", cliente: cliente("Mercado Boa Praça", "Rita Campos", "6034", "Osasco, SP", "Essencial, 2 lojas", "abril de 2023", 1560) },
  { id: "ventosul", situacao: "aprovacao", pedido: "visita na quinta, 14h", desde: ha(9), naoLidas: 0, resumo: "Dá para vir na quinta à tarde?", cliente: cliente("Academia Vento Sul", "Diego Martins", "2875", "Santos, SP", "Completo, 1 unidade", "dezembro de 2026", 1340) },
  { id: "horizonte", situacao: "fila", desde: ha(18), naoLidas: 2, resumo: "A nota saiu com o CNPJ errado.", cliente: cliente("Colégio Horizonte", "Paula Reis", "7781", "São Paulo, SP", "Completo, 3 unidades", "agosto de 2022", 5400) },
  { id: "norte", situacao: "voce", desde: ha(3), naoLidas: 1, resumo: "Consegue me ligar depois das 16h?", cliente: cliente("Autopeças Norte", "Marcos Lima", "4456", "Guarulhos, SP", "Essencial, 1 loja", "junho de 2025", 890) },
  { id: "bompao", situacao: "ia", desde: ha(0), naoLidas: 0, resumo: "Estamos crescendo e quero levar o sistema para todas as lojas.", cliente: cliente("Rede Bom Pão", "Júlia Neri", "9034", "Sorocaba, SP", "Ainda não é cliente", null, 0) },
  { id: "serra", situacao: "ia", desde: ha(2), naoLidas: 0, resumo: "Pode mandar o resumo do ano?", cliente: cliente("Grupo Serra Azul", "Otávio Braga", "6620", "Jundiaí, SP", "Rede, 28 lojas", "fevereiro de 2021", 14200) },
  { id: "mare", situacao: "colega", colega: "Theo Sales", desde: ha(9), naoLidas: 0, resumo: "O jurídico pediu dois dias para ler o contrato.", cliente: cliente("Hotel Maré Alta", "Bruno Teles", "3108", "Guarujá, SP", "Ainda não é cliente", null, 0) },
  { id: "oticas", situacao: "resolvida", desde: ha(95), naoLidas: 0, resumo: "Era isso, obrigada!", cliente: cliente("Óticas Visão", "Sílvia Ramos", "5517", "Osasco, SP", "Essencial, 4 lojas", "maio de 2024", 3100) },
  { id: "lotus", situacao: "resolvida", desde: ha(140), naoLidas: 0, resumo: "Funcionou, valeu.", cliente: cliente("Studio Lótus", "Nina Prata", "8290", "São Paulo, SP", "Essencial, 1 loja", "outubro de 2025", 620) },
];

const base = (id: string, title: string, excerpt: string, origin = "Base de ajuda", status: Source["status"] = "ready"): Source => ({ id, title, excerpt, origin, status, url: origin === "Base de ajuda" ? `https://ajuda.exemplo.com/${id}` : undefined });

const relatorio = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"].map((mes, i) => {
  const vendas = 412 + i * 23, novas = i % 4 === 0 ? 2 : i % 4 === 2 ? 1 : 0;
  return `### ${mes}

As ${16 + i} lojas venderam **R$ ${vendas} mil**, ${i % 3 ? `${3 + i}% acima do mês anterior` : "no mesmo ritmo do mês anterior"}. ${novas ? `Entraram ${novas === 1 ? "uma loja nova" : `${novas} lojas novas`} no período, e a maior parte do aumento veio delas.` : "Nenhuma loja entrou no período, então o aumento veio das que já existiam."}

- Ticket médio de **R$ ${38 + i}**, com pico às sextas-feiras.
- ${120 + i * 9} chamados abertos, dos quais ${90 + (i % 5)}% resolvidos no mesmo dia.
- O caixa que mais parou foi o da loja ${1 + ((i * 5) % 16)}, por queda da internet.

| Região | Vendas | Lojas |
|---|---:|---:|
| Interior | R$ ${Math.round(vendas * 0.52)} mil | ${9 + (i >> 1)} |
| Capital | R$ ${Math.round(vendas * 0.31)} mil | ${4 + (i >> 2)} |
| Litoral | R$ ${Math.round(vendas * 0.17)} mil | 3 |`;
}).join("\n\n");

export const roteiros: Record<string, Roteiro> = {
  aurora: {
    pergunta: "Acho que a mensalidade de dezembro ficou para trás. Se eu pagar na segunda, perco o desconto?",
    passos: [
      { fazendo: "Consultando cobranças", feito: "Consultou cobranças", resultado: "1 em aberto", ms: 900, entrada: { Cliente: "Padaria Aurora", Situação: "Em aberto" }, saida: { Fatura: "Dezembro", Valor: "R$ 2.480,00", Vencimento: "Há 12 dias" } },
      { fazendo: "Conferindo a política de desconto", feito: "Conferiu a política de desconto", resultado: "vale até 15 dias", ms: 600, entrada: { Busca: "desconto após o vencimento" }, saida: { Documento: "Política de cobrança", Trecho: "O desconto de 5% vale até 15 dias depois do vencimento." } },
    ],
    texto: `Oi, Ana! A mensalidade de dezembro, de **R$ 2.480**, venceu há 12 dias e continua em aberto. [1](#fonte-fatura)

Pagando até segunda-feira, você **não perde o desconto** de 5%: ele vale até 15 dias depois do vencimento. [2](#fonte-politica)

| Item | Valor |
|---|---:|
| Mensalidade | R$ 2.480,00 |
| Desconto de 5% | − R$ 124,00 |
| **Total até segunda** | **R$ 2.356,00** |

Já pedi para a equipe te mandar um lembrete com o boleto atualizado.`,
    fontes: [base("fatura", "Fatura de dezembro", "Mensalidade de R$ 2.480,00, em aberto. Nenhum pagamento recebido até hoje.", "Financeiro"), base("politica", "Política de cobrança", "O desconto de 5% por pontualidade vale até 15 dias depois do vencimento.")],
    pedido: {
      title: "Enviar lembrete para Ana Souza", description: "Nada foi enviado ainda. O boleto atualizado vai junto.", scope: "1 contato, pelo WhatsApp", confirmLabel: "Enviar lembrete", curto: "lembrete de cobrança", volta: "Dá para desfazer por alguns segundos depois de aprovar.", feito: "Lembrete enviado para Ana Souza, com o boleto de R$ 2.356.",
      changes: [{ id: "texto", label: "Mensagem", after: "Oi, Ana! Segue o boleto de R$ 2.356, com o desconto. Ele vale até segunda-feira.", editable: true }],
    },
  },
  bompao: {
    pergunta: "Qual é o preço para 12 lojas, e em quanto tempo tudo fica no ar?",
    passos: [
      { fazendo: "Consultando a tabela de preços", feito: "Consultou a tabela de preços", resultado: "Plano Rede", ms: 700, entrada: { Lojas: "12" }, saida: { Plano: "Rede", "Por loja": "R$ 390,00" } },
      { fazendo: "Consultando prazos de implantação", feito: "Consultou prazos de implantação", resultado: "3 semanas", ms: 700, entrada: { Lojas: "12", Região: "Sorocaba" }, saida: { Prazo: "3 semanas", Turmas: "2" } },
    ],
    texto: `Que notícia boa, Júlia! Para 12 lojas, o plano indicado é o **Rede**, por **R$ 390 por loja** ao mês. [1](#fonte-precos)

| Plano Rede | Valor |
|---|---:|
| Mensalidade | R$ 4.680,00 |
| Implantação, uma vez só | R$ 3.600,00 |

A implantação leva **3 semanas**: [2](#fonte-prazos)

1. Na primeira, importamos produtos, preços e funcionários.
2. Na segunda, 4 lojas começam, com alguém da equipe por perto.
3. Na terceira, entram as outras 8.

Se quiser começar por menos lojas, o preço por loja não muda enquanto a rede toda estiver no contrato.`,
    fontes: [base("precos", "Tabela de preços", "Plano Rede: R$ 390,00 por loja ao mês, a partir de 10 lojas."), base("prazos", "Prazos de implantação", "De 10 a 20 lojas: três semanas, em duas turmas.", "Base de ajuda", "outdated")],
  },
  serra: {
    pergunta: "Agora sim: manda o ano inteiro, mês a mês, por favor.",
    passos: [{ fazendo: "Somando as vendas do ano", feito: "Somou as vendas do ano", resultado: "28 lojas", ms: 600, entrada: { Período: "12 meses" }, saida: { Lojas: "28", Registros: "184.220" } }],
    texto: `Aqui está o ano do Grupo Serra Azul, mês a mês. [1](#fonte-vendas)\n\n${relatorio}`,
    fontes: [base("vendas", "Vendas por loja", "184.220 registros, de janeiro a dezembro.", "Relatórios")],
    porSegundo: 100,
  },
  geral: {
    passos: [{ fazendo: "Lendo a conversa", feito: "Leu a conversa", ms: 500 }],
    texto: "Voltei por aqui. Já li a conversa e sigo com você. Se preferir falar com uma pessoa, é só pedir que eu chamo a equipe.",
    fontes: [],
  },
};

let n = 0;
export const novoId = (conversa: string) => `${conversa}-${++n}`;
const fala = (conversa: string, minutos: number, role: Mensagem["role"], content: string, mais: Partial<Mensagem> = {}): Mensagem => {
  const c = conversas.find(c => c.id === conversa)!;
  const author = role === "user" ? { name: c.cliente.contato } : role === "assistant" ? { name: "Assistente" } : role === "operator" ? { name: c.colega ?? EU } : undefined;
  return { id: novoId(conversa), role, content, createdAt: ha(minutos), author, ...mais };
};

/** Cinco mil mensagens, sempre as mesmas. */
const longa = () => {
  const cliente = ["Qual loja vendeu mais ontem?", "O caixa 2 da loja do centro parou de novo.", "Obrigado!", "Dá para incluir a loja nova no relatório de amanhã? Ela abre na quinta, e o gerente pediu acesso ainda hoje.", "E o estoque de farinha?"];
  const nossa = ["A loja do centro, com R$ 18.420. A de Itu veio logo atrás.", "Já reiniciei o caixa por aqui, e ele voltou. Se parar outra vez, a conexão da loja precisa de uma visita técnica: posso abrir o chamado.", "De nada, Otávio!", "Incluí a loja nova.\n\nO gerente recebeu um convite por e-mail, que vale por 24 horas. Se ele não achar, vale olhar a caixa de spam.", "Dá para 6 dias no ritmo atual. O pedido automático sai amanhã às 7h."];
  return Array.from({ length: 5000 }, (_, i) => fala("serra", 3 + (4999 - i) * 11, i % 2 ? "assistant" : "user", (i % 2 ? nossa : cliente)[(i >> 1) % 5]!));
};

export const historico: Record<string, () => Mensagem[]> = {
  aurora: () => [fala("aurora", 4, "user", "Bom dia! Tudo certo por aí?"), fala("aurora", 4, "assistant", "Bom dia, Ana! Tudo certo. Como posso ajudar a Padaria Aurora hoje?")],
  vertice: () => [
    fala("vertice", 9, "user", "Meu contrato vence este mês. Se tiver um desconto, renovo hoje."),
    fala("vertice", 6, "assistant", "Obrigado por continuar com a gente, Carlos! Clientes com mais de dois anos podem ter até 10% na renovação. [1](#fonte-renovacao) Pedi a aprovação da equipe e te respondo já.", {
      passos: [{ id: "v1", title: "Consultou o contrato", status: "success", result: "vence em 5 dias", duration: 820, input: { Cliente: "Clínica Vértice" }, output: { Plano: "Completo", Mensalidade: "R$ 1.950,00" } }],
      fontes: [base("renovacao", "Regras de renovação", "Clientes com mais de 24 meses podem receber até 10% de desconto, com aprovação de uma pessoa.")],
      pedido: {
        id: "pedido-vertice", status: "waiting", title: "Dar 10% de desconto na renovação", description: "Carlos disse que renova hoje se houver desconto.", scope: "Clínica Vértice, 12 meses", risk: "medium", confirmLabel: "Aprovar desconto", venceEm: agora + 25 * min,
        curto: "10% de desconto", volta: "O contrato pode ser refeito até a assinatura.", feito: "Desconto de 10% aplicado na renovação da Clínica Vértice.", changes: [{ label: "Mensalidade", before: "R$ 1.950", after: "R$ 1.755" }, { label: "Contrato", before: "Vence em 5 dias", after: "Mais 12 meses" }],
      },
    }),
  ],
  praca: () => [
    fala("praca", 17, "user", "Oi, cobraram duas vezes este mês. Dá para devolver uma?"),
    fala("praca", 14, "assistant", "Você tem razão, Rita: a mensalidade de dezembro foi paga nos dias 5 e 6. [1](#fonte-pagamentos) Pedi à equipe o estorno da segunda e te aviso assim que sair.", {
      passos: [{ id: "p1", title: "Comparou os pagamentos do mês", status: "success", result: "2 iguais", duration: 640, input: { Cliente: "Mercado Boa Praça", Mês: "Dezembro" }, output: { "Dia 5": "R$ 1.560,00", "Dia 6": "R$ 1.560,00" } }],
      fontes: [base("pagamentos", "Pagamentos de dezembro", "Dois pagamentos de R$ 1.560,00 para a mesma fatura, nos dias 5 e 6.", "Financeiro")],
      pedido: {
        id: "pedido-praca", status: "waiting", title: "Estornar R$ 1.560 para Rita Campos", description: "A mensalidade de dezembro foi paga duas vezes.", scope: "1 pagamento, no cartão", risk: "high", confirmLabel: "Estornar R$ 1.560", venceEm: agora + 40 * min,
        curto: "estorno de R$ 1.560", volta: "O dinheiro sai logo depois. Para cobrar de novo, só com a autorização da cliente.", feito: "Estorno de R$ 1.560 enviado ao cartão de Rita Campos.",
        changes: [{ label: "Pagamento do dia 6", before: "Recebido", after: "Estornado" }, { label: "Total de dezembro", before: "R$ 3.120", after: "R$ 1.560" }],
      },
    }),
  ],
  ventosul: () => [
    fala("ventosul", 12, "user", "Na terça não vou estar. Dá para vir na quinta à tarde?"),
    fala("ventosul", 9, "assistant", "Dá sim, Diego: há um horário livre na quinta, às 14h. [1](#fonte-agenda) Pedi a confirmação da equipe e te respondo já.", {
      passos: [{ id: "s1", title: "Consultou a agenda dos técnicos", status: "success", result: "quinta, 14h", duration: 510, input: { Cidade: "Santos", Dia: "Quinta" }, output: { Livre: "14h às 17h", Técnica: "Marina Leal" } }],
      fontes: [base("agenda", "Agenda dos técnicos", "Quinta, das 14h às 17h: Marina Leal está livre em Santos.", "Agenda")],
      pedido: {
        id: "pedido-ventosul", status: "waiting", title: "Remarcar a instalação para quinta, 14h", description: "Diego não vai estar na terça.", scope: "1 visita, em Santos", risk: "low", confirmLabel: "Remarcar", venceEm: agora + 55 * min,
        curto: "visita na quinta, 14h", volta: "Dá para remarcar de novo até a véspera.", feito: "Instalação da Academia Vento Sul remarcada para quinta, 14h.",
        changes: [{ label: "Visita", before: "Terça, 9h", after: "Quinta, 14h" }, { label: "Quem vai", before: "Caio Dutra", after: "Marina Leal" }],
      },
    }),
  ],
  horizonte: () => [
    fala("horizonte", 21, "user", "A nota de novembro saiu com o CNPJ errado."), fala("horizonte", 21, "assistant", "Sinto muito por isso, Paula. Corrigir uma nota já emitida depende do financeiro, então chamei uma pessoa da equipe."),
    fala("horizonte", 18, "system", "O Assistente passou a conversa para a equipe"), fala("horizonte", 16, "user", "Preciso dela até o fim do dia, por favor."),
  ],
  norte: () => [
    fala("norte", 32, "user", "O leitor de código de barras não funciona mais no balcão."), fala("norte", 31, "assistant", "Vamos resolver, Marcos. Desconecte o leitor, espere dez segundos e conecte de novo. A luz ficou azul?"),
    fala("norte", 27, "user", "Ficou vermelha."), fala("norte", 25, "system", `${EU} assumiu a conversa`), fala("norte", 24, "operator", "Oi, Marcos, aqui é a Lia. Luz vermelha é cabo com defeito. Separei um novo para você."),
    fala("norte", 23, "operator", "O cabo sai amanhã cedo. Se não chegar até quinta, ligar para a transportadora.", { nota: true }), fala("norte", 3, "user", "Ótimo! Consegue me ligar depois das 16h?"),
  ],
  bompao: () => [fala("bompao", 1, "user", "Oi! Estamos crescendo e quero levar o sistema para todas as lojas."), fala("bompao", 1, "assistant", "Oi, Júlia! Vai ser um prazer ajudar. Quantas lojas a rede tem hoje?")],
  serra: longa,
  mare: () => [fala("mare", 40, "operator", "Bruno, mandei a versão final do contrato por e-mail."), fala("mare", 9, "user", "O jurídico pediu dois dias para ler o contrato.")],
  oticas: () => [fala("oticas", 98, "user", "Como troco a senha de um vendedor?"), fala("oticas", 98, "assistant", "Em **Equipe**, abra o nome dele e escolha “Nova senha”."), fala("oticas", 95, "user", "Era isso, obrigada!"), fala("oticas", 95, "system", "Conversa resolvida")],
  lotus: () => [fala("lotus", 144, "user", "A agenda não abre no celular."), fala("lotus", 143, "assistant", "Nina, atualize a página e entre de novo. A versão nova pede outro acesso."), fala("lotus", 140, "user", "Funcionou, valeu."), fala("lotus", 140, "system", "Conversa resolvida")],
};

export const esperaVoce = (c: Conversa) => c.situacao === "aprovacao" || c.situacao === "fila" || c.situacao === "voce";
/** Primeiro quem espera uma pessoa, seja uma aprovação ou uma resposta, com a maior espera no topo. Assim, a coluna do tempo explica a ordem. */
export const porUrgencia = (a: Conversa, b: Conversa) => Number(esperaVoce(b)) - Number(esperaVoce(a)) || (esperaVoce(a) ? a.desde - b.desde : b.desde - a.desde);

/** O que o cliente responde a uma pessoa, em ordem. */
export const respostas = ["Perfeito, muito obrigado!", "Combinado. Fico no aguardo.", "Certo, qualquer coisa eu chamo."];

export const etapas = [{ id: "qualificacao", title: "Qualificação" }, { id: "proposta", title: "Proposta" }, { id: "negociacao", title: "Negociação" }, { id: "fechado", title: "Fechado" }];
export interface Negocio { id: string; /** A conversa do cliente, quando há uma. */ conversa?: string; empresa: string; valor: number; etapa: string; dono: string; proximo: string; parado?: boolean }
export const negocios: Negocio[] = [
  { id: "n1", conversa: "bompao", empresa: "Rede Bom Pão", valor: 18400, etapa: "qualificacao", dono: EU, proximo: "Chegou hoje" },
  { id: "n2", conversa: "lotus", empresa: "Studio Lótus", valor: 4200, etapa: "qualificacao", dono: "Renata Costa", proximo: "Ligar amanhã" },
  { id: "n3", empresa: "Farmácia Central", valor: 9600, etapa: "qualificacao", dono: EU, proximo: "Reunião na terça" },
  { id: "n4", conversa: "horizonte", empresa: "Colégio Horizonte", valor: 32000, etapa: "proposta", dono: "Theo Sales", proximo: "Parado há 9 dias", parado: true },
  { id: "n5", empresa: "Transportes Lima", valor: 14700, etapa: "proposta", dono: "Renata Costa", proximo: "Abriu a proposta" },
  { id: "n6", conversa: "aurora", empresa: "Padaria Aurora", valor: 6200, etapa: "proposta", dono: EU, proximo: "Terceira loja" },
  { id: "n7", conversa: "mare", empresa: "Hotel Maré Alta", valor: 27500, etapa: "negociacao", dono: "Theo Sales", proximo: "Contrato em revisão" },
  { id: "n8", conversa: "oticas", empresa: "Óticas Visão", valor: 11300, etapa: "negociacao", dono: EU, proximo: "Pediu desconto" },
  { id: "n9", conversa: "vertice", empresa: "Clínica Vértice", valor: 21060, etapa: "negociacao", dono: EU, proximo: "Renova este mês" },
  { id: "n10", conversa: "serra", empresa: "Grupo Serra Azul", valor: 46000, etapa: "fechado", dono: "Theo Sales", proximo: "Assinou na sexta" },
];
export const sugestoes: KanbanSuggestion[] = [{ itemId: "n1", to: "proposta", reason: "Pediu preço para 12 lojas hoje." }];

// O painel conta uma história só: a cascata termina no realizado de dezembro da previsão.
export const receita: ForecastPoint[] = [
  { date: "2026-06", value: 38.2 }, { date: "2026-07", value: 40.1 }, { date: "2026-08", value: 41.9 }, { date: "2026-09", value: 41.2 }, { date: "2026-10", value: 45 }, { date: "2026-11", value: 48 }, { date: "2026-12", value: 56.1 },
  { date: "2027-01", forecast: 57.9, ranges: [[56.2, 59.6]] }, { date: "2027-02", forecast: 60.4, ranges: [[57.1, 63.8]] }, { date: "2027-03", forecast: 63.8, ranges: [[58.9, 69]] }, { date: "2027-04", forecast: 66.5, ranges: [[59.6, 73.9]] },
];
export const cascata: WaterfallStep[] = [
  { id: "nov", label: "Novembro", value: 48, total: true }, { id: "novas", label: "Novas", value: 9.4 }, { id: "ampliacoes", label: "Ampliações", value: 3.6 },
  { id: "reducoes", label: "Reduções", value: -1.8 }, { id: "saidas", label: "Saídas", value: -3.1 }, { id: "dez", label: "Dezembro", total: true },
];
export const funil: FunnelStage[] = [
  { label: "Contatos", value: 2460, previous: 2210 }, { label: "Qualificados", value: 1180, previous: 990 }, { label: "Propostas", value: 412, previous: 385 }, { label: "Fechados", value: 137, previous: 104 },
];
export const nos: SankeyNode[] = [
  { id: "whatsapp", label: "WhatsApp" }, { id: "site", label: "Site" }, { id: "telefone", label: "Telefone" }, { id: "ia", label: "Assistente" }, { id: "pessoas", label: "Equipe" }, { id: "resolvidas", label: "Resolvidas" }, { id: "abertas", label: "Em aberto" },
];
export const ligacoes: SankeyLink[] = [
  { source: "whatsapp", target: "ia", value: 1310 }, { source: "whatsapp", target: "pessoas", value: 240 }, { source: "site", target: "ia", value: 560 }, { source: "telefone", target: "pessoas", value: 350 },
  { source: "ia", target: "resolvidas", value: 1490 }, { source: "ia", target: "pessoas", value: 290 }, { source: "ia", target: "abertas", value: 90 }, { source: "pessoas", target: "resolvidas", value: 760 }, { source: "pessoas", target: "abertas", value: 120 },
];
const entraram = [84, 91, 76, 104, 118, 131, 127, 137];
export const turmas: Cohort[] = ["mai", "jun", "jul", "ago", "set", "out", "nov", "dez"].map((label, i) => ({
  label, size: entraram[i]!, partial: true,
  values: Array.from({ length: 8 - i }, (_, j) => Math.round(entraram[i]! * (j ? (i > 3 ? 0.68 : 0.55) + 0.3 * Math.exp(-j / 2.2) : 1))),
}));
