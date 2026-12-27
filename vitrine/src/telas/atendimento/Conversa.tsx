import {
  Approval, Avatar, Button, Conversation, FileType, MessageInput, Sources, StreamingResponse, toast, Trace,
  type MessageDraft, type MessageInputHandle, type MessageTrigger, type Source,
} from "pingaui";
import { ArrowLeft, Check, NotebookPen, PanelRight, Undo2 } from "lucide-react";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { equipe, type Arquivo, type Mensagem, type Situacao } from "./dados";
import { irPara } from "./rota";
import { assumir, avaliar, decidir, desfazer, devolver, enviar, parar, proxima, proximaSozinha, refazer, resolver, sair, subir, useServidor } from "./servidor";
import s from "./tela.module.css";

const semFontes: Source[] = [];
/** De qual conversa é a mensagem: o servidor põe no começo do id. */
const dona = (m: Mensagem) => m.id.split("-")[0]!;

function Pedido({ m }: { m: Mensagem }) {
  const { id, venceEm, feito: _, curto: _c, volta, ...pedido } = m.pedido!, conversa = dona(m);
  return (
    <Approval
      {...pedido} requestId={id} requestedBy="Assistente" expiresAt={venceEm} className={s.pedido}
      reversible={volta} error={pedido.status === "failed" ? "O outro sistema não respondeu. Nada foi feito." : undefined}
      actions={pedido.status === "failed" ? <Button variant="secondary" onClick={() => { void sair(conversa, m.id); }}>Tentar de novo</Button> : undefined}
      onApprove={({ edits }) => decidir(conversa, m.id, "approved", undefined, edits)} onDeny={motivo => decidir(conversa, m.id, "denied", motivo)}
      onUndo={pedido.undoUntil ? () => desfazer(conversa, m.id) : undefined}
    />
  );
}

function Conteudo({ m }: { m: Mensagem }) {
  const arquivos = m.arquivos?.length ? <ul className={s.arquivos}>{m.arquivos.map(a => <li key={a.nome}><FileType name={a.nome} size="sm" label="" /><span>{a.nome}</span><small>{a.tamanho}</small></li>)}</ul> : null;
  if (m.nota) return <div className={s.nota}><b><NotebookPen size={13} aria-hidden="true" />Nota interna</b><p>{m.content}</p>{arquivos}</div>;
  if (m.role !== "assistant") return <>{m.content ? <p className={s.texto}>{m.content}</p> : null}{arquivos}</>;
  const chegando = m.status === "running";
  return (
    <div className={s.resposta}>
      {m.passos?.length ? <Trace label="O que a IA fez" steps={m.passos} running={chegando} /> : null}
      {/* A conversa já diz se a resposta parou ou falhou: aqui só interessa se o texto ainda chega. */}
      {m.content ? <Sources sources={m.fontes ?? semFontes} list={!chegando}><StreamingResponse content={m.content} status={chegando ? "running" : "success"} /></Sources> : null}
      {m.pedido ? <Pedido m={m} /> : null}
    </div>
  );
}
const conteudo = (m: Mensagem) => <Conteudo m={m} />;
/** O pedido vem primeiro: em resposta longa, o leitor de tela só ouve o começo. */
const lido = (m: Mensagem) => (m.nota ? `Nota interna: ${m.content}` : m.pedido?.status === "waiting" ? `Esperando sua aprovação: ${m.pedido.title}.\n\n${m.content}` : m.content);
/** Perto da altura de verdade na coluna de leitura: quanto mais perto, menos o texto anda ao pular para longe na conversa. */
const altura = (m: Mensagem) => (m.role === "assistant" ? 49 : 69) + m.content.split("\n\n").reduce((soma, paragrafo) => soma + 16 + Math.ceil(paragrafo.length / 84) * 24, 0) + (m.passos?.length ?? 0) * 40 + (m.pedido ? 320 : 0) + (m.fontes?.length ? 90 : 0);

const prontas: Record<string, string> = { ola: "Oi! Aqui é a Lia, da equipe. Já li a conversa e sigo com você.", horario: "Atendemos de segunda a sexta, das 8h às 18h.", prazo: "Vou conferir e te respondo ainda hoje." };
const comandos = [{ id: "ola", label: "Apresentação", description: prontas.ola }, { id: "horario", label: "Horário", description: prontas.horario }, { id: "prazo", label: "Prazo", description: prontas.prazo }];
const pessoas = equipe.map(nome => ({ id: nome, label: nome }));
const rascunhos = new Map<string, MessageDraft<Arquivo>>();
const motivos: Partial<Record<Situacao, [string, string]>> = {
  ia: ["O Assistente está atendendo.", "Assumir conversa"], aprovacao: ["O Assistente espera a sua decisão.", "Assumir conversa"], fila: ["O cliente espera uma pessoa.", "Assumir conversa"],
  colega: ["Outra pessoa da equipe está atendendo.", "Assumir conversa"], resolvida: ["Esta conversa foi resolvida.", "Reabrir conversa"],
};

/** Não redesenha a cada pedaço da resposta: só recebe o que muda de uma situação para a outra. */
const Entrada = memo(function Entrada({ id, situacao, respondendo }: { id: string; situacao: Situacao; respondendo: boolean }) {
  const [nota, setNota] = useState(false), campo = useRef<MessageInputHandle>(null), motivo = motivos[situacao];
  const gatilhos = useMemo<MessageTrigger[]>(() => [
    { char: "/", label: "Respostas prontas", items: comandos, onSelect: c => campo.current?.insertText(prontas[c.id]!, "append") }, { char: "@", label: "Equipe", items: pessoas },
  ], []);
  const encerrada = useMemo(() => motivo && { reason: motivo[0], actionLabel: motivo[1], onAction: () => assumir(id) }, [motivo, id]);
  const guardar = useCallback((r: MessageDraft<Arquivo>) => { rascunhos.set(id, r); }, [id]), mandar = useCallback((r: MessageDraft<Arquivo>) => enviar(id, r, nota), [id, nota]);
  const interromper = useCallback(() => parar(id), [id]), trocarModo = useCallback((m: "reply" | "note") => setNota(m === "note"), []);
  return (
    <MessageInput<Arquivo>
      actionRef={campo} defaultValue={rascunhos.get(id)} onDraftChange={guardar} onSend={mandar} responding={respondendo} onStop={interromper}
      mode={nota ? "note" : "reply"} onModeChange={trocarModo} closed={encerrada} triggers={gatilhos} onUpload={subir} maxSize={10e6}
      placeholder={nota ? undefined : "Escreva, ou / para atalhos"}
    />
  );
});

/** Tira a conversa da frente e leva à próxima que espera. Resolver por engano tem volta. */
function concluir(id: string, empresa: string) {
  const reabrir = resolver(id), depois = proximaSozinha() ? proxima(id) : undefined;
  toast({ title: `${empresa}: conversa resolvida`, durationMs: 6000, action: { label: "Desfazer", onAction: () => { reabrir(); irPara(id); } } });
  if (depois) irPara(depois);
}

const avatar = (m: Mensagem) => (m.role === "assistant" ? <span>IA</span> : <Avatar name={m.author?.name ?? ""} size="sm" />);
const partes = { avatar: s.avatar };

export function Conversa({ id, ficha, aoMudarFicha }: { id: string; /** A ficha do cliente está à vista. */ ficha: boolean; aoMudarFicha: (abre: boolean) => void }) {
  const c = useServidor(e => e.fila.find(c => c.id === id)!), mensagens = useServidor(e => e.mensagens[id]), titulo = useRef<HTMLHeadingElement>(null);
  const respondendo = mensagens?.findLast(m => m.role === "assistant")?.status === "running", { situacao, cliente } = c, daIa = situacao === "ia" || situacao === "aprovacao";
  // Escolher na fila leva o foco à conversa: a leitura continua daqui, sem passar pelo resto da fila.
  const primeira = useRef(true);
  useEffect(() => {
    if (!(primeira.current && document.activeElement === document.body)) titulo.current?.focus({ preventScroll: true });
    primeira.current = false;
  }, [id]);
  // Guardados: o cabeçalho não redesenha a cada pedaço da resposta.
  const cabeca = useMemo(() => (
    <div className={s.titulo}>
      <a className={s.volta} href="#atendimento" aria-label="Voltar à fila"><ArrowLeft size={18} aria-hidden="true" /></a>
      <div><h2 ref={titulo} tabIndex={-1}>{cliente.contato}</h2><p>{cliente.empresa}</p></div>
    </div>
  ), [cliente]);
  const acoes = useMemo(() => <>
    {situacao === "voce" ? <Button size="sm" variant="ghost" onClick={() => devolver(id)}><Undo2 size={15} aria-hidden="true" /><span className={s.nomeDoMenu}>Devolver à IA</span></Button> : null}
    {situacao === "resolvida" ? null : <Button size="sm" variant="secondary" onClick={() => concluir(id, cliente.empresa)}><Check size={15} aria-hidden="true" />Resolver</Button>}
    <Button iconOnly size="sm" variant="ghost" aria-expanded={ficha} aria-label="Dados do cliente" title="Dados do cliente" onClick={() => aoMudarFicha(!ficha)}><PanelRight size={18} strokeWidth={1.75} aria-hidden="true" /></Button>
  </>, [id, situacao, cliente.empresa, ficha, aoMudarFicha]);
  return (
    <Conversation<Mensagem>
      conversationId={id} label={`Conversa com ${cliente.empresa}`} className={s.conversa} data-situacao={situacao} appearance="flat" ownRole="operator" avatars
      messages={mensagens ?? []} loading={!mensagens} renderMessage={conteudo} getText={lido} estimateHeight={altura}
      onRegenerate={daIa ? m => refazer(id, m) : undefined} onFeedback={(m, valor) => avaliar(id, m, valor)}
      renderAvatar={avatar} classNames={partes} title={cabeca} actions={acoes}
      composer={<Entrada key={id} id={id} situacao={situacao} respondendo={respondendo} />}
    />
  );
}
