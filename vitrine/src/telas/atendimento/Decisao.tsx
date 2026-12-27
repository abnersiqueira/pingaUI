import { Approval, Button, EmptyState, Kbd, Skeleton } from "pingaui";
import { ArrowLeft, Check, CircleDashed, Clock, SkipForward, TriangleAlert, X } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { esperaVoce, porUrgencia, type Pedido } from "./dados";
import { reais } from "./Negocios";
import { sairDaDecisao } from "./rota";
import { decidir, pedidoDe, reabrir, sair, trazerPedidos, useServidor, type Endereco } from "./servidor";
import s from "./decisao.module.css";

/** Por quanto tempo a última decisão pode voltar atrás. Mais que na conversa: aqui a pessoa já está lendo a próxima. */
const JANELA = 10_000;
/** Tecla logo depois da troca ainda era para o pedido anterior. */
const LEITURA = 500;
const escreve = "input:not([type=checkbox]), textarea, [contenteditable]";

const usePedido = ({ conversa, mensagem }: Endereco) => useServidor(e => e.mensagens[conversa]!.find(m => m.id === mensagem)!.pedido!);
/** Segundos até o fim do prazo, ou zero. */
function useFalta(prazo: Pedido["undoUntil"]) {
  const ate = prazo ? +new Date(prazo) : 0;
  const [agora, setAgora] = useState(Date.now);
  useEffect(() => {
    if (!ate) return;
    setAgora(Date.now());
    const relogio = setInterval(() => { setAgora(Date.now()); if (Date.now() >= ate) clearInterval(relogio); }, 250);
    return () => clearInterval(relogio);
  }, [ate]);
  return ate ? Math.max(0, Math.ceil((ate - agora) / 1000)) : 0;
}

const resultados: Record<Pedido["status"], [texto: string, icone: ReactNode]> = {
  waiting: ["Ficou para depois", <CircleDashed key="i" size={16} />], approved: ["Aprovado", <Check key="i" size={16} />], denied: ["Recusado", <X key="i" size={16} />], failed: ["Aprovado, mas não saiu", <TriangleAlert key="i" size={16} />],
  expired: ["O prazo venceu", <Clock key="i" size={16} />], undone: ["Desfeito", <X key="i" size={16} />], superseded: ["Substituído", <X key="i" size={16} />],
};

/** O mínimo para decidir sem abrir a conversa: o que o cliente escreveu, a regra que a IA consultou e quem é o cliente. */
function Contexto({ em }: { em: Endereco }) {
  const c = useServidor(e => e.fila.find(c => c.id === em.conversa)!).cliente, mensagens = useServidor(e => e.mensagens[em.conversa]!);
  const i = mensagens.findIndex(m => m.id === em.mensagem), fonte = mensagens[i]!.fontes?.at(-1), escreveu = mensagens.slice(0, i).findLast(m => m.role === "user");
  const dados = [["Plano", c.plano], ...(c.desde ? [["Desde", c.desde]] : []), ...(c.mensalidade ? [["Mensalidade", reais(c.mensalidade)]] : []), ...(c.emAtraso ? [["Em aberto", c.emAtraso]] : [])];
  return (
    <div className={s.contexto}>
      {escreveu ? <section><h4>{c.contato} escreveu</h4><blockquote>{escreveu.content}</blockquote></section> : null}
      {fonte ? <section><h4>{fonte.title}</h4><p>{fonte.excerpt}</p></section> : null}
      <section><h4>Cliente</h4><dl>{dados.map(([nome, valor]) => <div key={nome}><dt>{nome}</dt><dd>{valor}</dd></div>)}</dl></section>
      <a href={`#atendimento/${em.conversa}`}>Ler a conversa inteira</a>
    </div>
  );
}

/** A última decisão, com a volta a um clique: é o que permite decidir rápido sem medo. */
function Ultima({ em, desfazer }: { em: Endereco; desfazer: () => void }) {
  const p = usePedido(em), falta = useFalta(p.undoUntil);
  return (
    <div className={s.ultima} data-status={p.status}>
      {resultados[p.status][1]}
      <p title={p.title}><b>{resultados[p.status][0]}:</b> {p.title}</p>
      {falta ? <Button size="sm" variant="secondary" onClick={desfazer} aria-label={`Desfazer: ${p.title}`}>Desfazer<span className={s.segundos} aria-hidden="true">{falta} s</span></Button> : null}
      {p.status === "failed" ? <Button size="sm" variant="secondary" onClick={() => { void sair(em.conversa, em.mensagem); }}>Tentar de novo</Button> : null}
    </div>
  );
}

function NoFim({ em, desfazer, voltar }: { em: Endereco; desfazer: () => void; voltar: () => void }) {
  const p = usePedido(em), empresa = useServidor(e => e.fila.find(c => c.id === em.conversa)!).cliente.empresa, falta = useFalta(p.undoUntil);
  return (
    <li data-status={p.status}>
      {resultados[p.status][1]}
      <div><b>{p.title}</b><p>{resultados[p.status][0]}, {empresa}</p></div>
      {p.status === "waiting" ? <Button size="sm" variant="secondary" onClick={voltar} aria-label={`Decidir agora: ${p.title}`}>Decidir agora</Button>
        : p.status === "failed" ? <Button size="sm" variant="secondary" onClick={() => { void sair(em.conversa, em.mensagem); }} aria-label={`Tentar de novo: ${p.title}`}>Tentar de novo</Button>
          : falta ? <Button size="sm" variant="ghost" onClick={desfazer} aria-label={`Desfazer: ${p.title}`}>Desfazer<span className={s.segundos} aria-hidden="true">{falta} s</span></Button> : null}
    </li>
  );
}

function Um({ em, enviar, pular, seguir }: { em: Endereco; enviar: (como: "approved" | "denied", nota?: string, ajustes?: Record<string, string>) => Promise<void>; pular: () => void; seguir: () => void }) {
  const { id, venceEm, volta, feito: _, curto: _c, status, ...p } = usePedido(em), c = useServidor(e => e.fila.find(c => c.id === em.conversa)!).cliente, espera = status === "waiting";
  return (
    <>
      <p className={s.quem}><b>{c.empresa}</b> {c.contato}</p>
      <Approval
        {...p} status={status} requestId={id} requestedBy="Assistente" expiresAt={venceEm} reversible={volta} undoUntil={undefined} appearance="none"
        className={s.pedido} classNames={{ approve: s.aprovar, deny: s.recusar, reason: s.motivo, actions: s.acoes, body: s.lado, facts: s.fatos }}
        onApprove={({ edits }) => enviar("approved", undefined, edits)} onDeny={nota => enviar("denied", nota)}
        actions={espera ? <Button variant="ghost" className={s.pular} onClick={pular}>Pular</Button> : <Button onClick={seguir}>Ver o próximo</Button>}
      >
        <Contexto em={em} />
      </Approval>
    </>
  );
}

/** Os pedidos que esperam decisão, um por vez, por cima da conversa aberta. */
export function Decisao({ aoMudar }: { aoMudar: (conversa: string | null) => void }) {
  const raiz = useRef<HTMLElement>(null), corpo = useRef<HTMLDivElement>(null), fila = useServidor(e => e.fila), pedidos = useServidor(e => e.pedidos);
  // Um texto só: esta parte não redesenha a cada pedaço de uma resposta que chega.
  useServidor(e => e.pedidos.map(p => e.mensagens[p.conversa]!.find(m => m.id === p.mensagem)!.pedido!.status).join());
  const [pronto, setPronto] = useState(false);
  useEffect(() => { let vivo = true; void trazerPedidos().then(() => { if (vivo) setPronto(true); }); return () => { vivo = false; }; }, []);

  const conversaDe = (p: Endereco) => fila.find(c => c.id === p.conversa)!;
  const esperando = (p: Endereco) => pedidoDe(p.conversa, p.mensagem).status === "waiting" && conversaDe(p).situacao === "aprovacao";
  const [sessao, setSessao] = useState<Endereco[]>([]), [onde, setOnde] = useState<string | null>(null), [puladas, setPuladas] = useState<string[]>([]), [decididas, setDecididas] = useState<string[]>([]);
  // Um pedido que chega no meio entra no fim: o que está na tela não sai do lugar.
  const novos = pronto ? pedidos.filter(p => !sessao.includes(p) && esperando(p)).sort((a, b) => porUrgencia(conversaDe(a), conversaDe(b))) : [];
  if (novos.length) setSessao([...sessao, ...novos]);
  const achar = (m: string) => sessao.find(p => p.mensagem === m)!;
  const seguinte = (menos: string[]) => sessao.find(p => esperando(p) && !menos.includes(p.mensagem))?.mensagem ?? "fim";
  if (pronto && !novos.length && (onde === null || (decididas.includes(onde) && !esperando(achar(onde))))) setOnde(seguinte(puladas));

  const atual = onde && onde !== "fim" ? sessao.find(p => p.mensagem === onde) : undefined, ultima = decididas.at(-1), i = atual ? sessao.indexOf(atual) : sessao.length;
  const conversaAtual = atual?.conversa ?? null;
  useEffect(() => { aoMudar(conversaAtual); return () => aoMudar(null); }, [conversaAtual, aoMudar]);

  useEffect(() => { raiz.current!.focus({ preventScroll: true }); }, []);
  const chegou = useRef(0), primeira = useRef(true);
  useLayoutEffect(() => {
    chegou.current = performance.now();
    corpo.current?.scrollTo(0, 0);
    if (primeira.current) { primeira.current = !onde; return; }
    // Quem usou um botão que saiu da tela continua no modo decisão, e as teclas continuam valendo.
    if (!raiz.current!.contains(document.activeElement) || onde === "fim") raiz.current!.focus({ preventScroll: true });
  }, [onde]);

  const enviar = async (p: Endereco, como: "approved" | "denied", nota?: string, ajustes?: Record<string, string>) => {
    setDecididas(d => [...d.filter(m => m !== p.mensagem), p.mensagem]);
    try { await decidir(p.conversa, p.mensagem, como, nota, ajustes, JANELA); } catch (erro) { setDecididas(d => d.filter(m => m !== p.mensagem)); throw erro; }
  };
  const pular = () => { if (!atual) return; const menos = [...puladas, atual.mensagem]; setPuladas(menos); setOnde(seguinte(menos)); };
  const voltarA = (m: string) => { setPuladas(l => l.filter(x => x !== m)); setOnde(m); };
  const desfazer = async (m: string) => {
    const p = achar(m);
    if (!pedidoDe(p.conversa, m).undoUntil) return;
    await reabrir(p.conversa, m);
    setDecididas(d => d.filter(x => x !== m));
    voltarA(m);
    raiz.current?.focus({ preventScroll: true });
  };

  const teclar = (e: KeyboardEvent<HTMLElement>) => {
    const alvo = e.target as HTMLElement, botao = (classe: string) => raiz.current!.querySelector<HTMLElement>(`.${classe}`), recusando = botao(s.motivo!);
    if (e.defaultPrevented || e.repeat || e.nativeEvent.isComposing) return;
    // Só as letras do próprio modo, e só com o foco nele. Em um campo, são texto.
    const tecla = e.key.toLowerCase(), comando = e.ctrlKey || e.metaKey;
    const fazer = (f: () => void) => { e.preventDefault(); f(); };
    if (alvo.matches(escreve)) {
      if (e.key === "Enter" && comando && recusando) fazer(() => botao(s.recusar!)?.click());
      else if (e.key === "Escape" && !recusando) fazer(() => raiz.current!.focus({ preventScroll: true }));
      return;
    }
    if (tecla === "z" && !e.altKey) { if (ultima) fazer(() => { void desfazer(ultima); }); return; }
    if (comando || e.altKey) return;
    if (e.key === "Escape") { fazer(sairDaDecisao); return; }
    if (!atual || recusando || !["a", "r", "p"].includes(tecla)) return;
    e.preventDefault();
    if (performance.now() - chegou.current < LEITURA) return;
    if (tecla === "p") pular();
    else if (tecla === "r") botao(s.recusar!)?.click();
    // Risco alto não sai com uma tecla: ela só leva ao botão, e o Enter confirma.
    else if (pedidoDe(atual.conversa, atual.mensagem).risk === "high") botao(s.aprovar!)?.focus();
    else botao(s.aprovar!)?.click();
  };

  const titulo = (m: string) => pedidoDe(achar(m).conversa, m);
  const depois = sessao.filter(p => esperando(p)).length, resolvidas = decididas.length, outras = fila.filter(c => esperaVoce(c) && c.situacao !== "aprovacao").length;
  const altoRisco = atual && pedidoDe(atual.conversa, atual.mensagem).risk === "high";
  return (
    <section ref={raiz} tabIndex={-1} aria-label="Modo decisão" aria-busy={!onde || undefined} className={s.decisao} onKeyDown={teclar}>
      <header className={s.topo}>
        <Button iconOnly size="sm" variant="ghost" aria-label="Sair do modo decisão" title="Sair (Esc)" onClick={sairDaDecisao}><ArrowLeft size={18} aria-hidden="true" /></Button>
        <h2>Modo decisão</h2>
        {atual ? <p className={s.posicao}>{i + 1} de {sessao.length}</p> : null}
        <ol className={s.passos} aria-hidden="true">{sessao.map(p => { const { status } = pedidoDe(p.conversa, p.mensagem); return <li key={p.mensagem} data-atual={p === atual || undefined} data-status={status}>{p === atual ? null : status === "waiting" ? (puladas.includes(p.mensagem) ? <SkipForward size={12} /> : null) : resultados[status][1]}</li>; })}</ol>
      </header>
      {/* Com as teclas, o foco não sai do lugar: quem ouve a tela precisa saber o que saiu e o que chegou. */}
      <p role="status" className={s.soLeitor}>{[ultima ? `${resultados[titulo(ultima).status][0]}: ${titulo(ultima).title}.` : "", atual ? `Agora, ${i + 1} de ${sessao.length}: ${titulo(atual.mensagem).title}.` : ""].join(" ")}</p>
      <div ref={corpo} className={s.corpo}>
        {!onde ? <div className={s.miolo}><Skeleton lines={5} /></div>
          : atual ? (
            // Duas animações iguais, uma de cada vez: a troca recomeça sem remontar, e o foco vai sozinho para o título do novo.
            <div className={s.miolo} data-vez={i % 2}>
              <Um em={atual} enviar={(...a) => enviar(atual, ...a)} pular={pular} seguir={() => setOnde(seguinte([...puladas, atual.mensagem]))} />
            </div>
          ) : sessao.length ? (
            <div className={s.miolo} data-vez="fim">
              <h3>{depois ? (depois === 1 ? "1 pedido ainda espera" : `${depois} pedidos ainda esperam`) : "Nada mais espera decisão"}</h3>
              <p className={s.quem}>{resolvidas === 1 ? "Você decidiu 1 pedido." : resolvidas ? `Você decidiu ${resolvidas} pedidos.` : "Você não decidiu nenhum."} {outras ? `${outras === 1 ? "1 pessoa espera" : `${outras} pessoas esperam`} sua resposta na fila.` : ""}</p>
              <ul className={s.lista}>{sessao.map(p => <NoFim key={p.mensagem} em={p} desfazer={() => { void desfazer(p.mensagem); }} voltar={() => voltarA(p.mensagem)} />)}</ul>
              <Button onClick={sairDaDecisao}>Voltar para onde parei</Button>
            </div>
          ) : <EmptyState title="Nada espera decisão" description="Quando a IA pedir uma aprovação, ela aparece aqui e no topo da fila." action={<Button onClick={sairDaDecisao}>Voltar para onde parei</Button>} />}
      </div>
      {atual ? (
        <footer className={s.rodape}>
          {ultima && ultima !== atual.mensagem ? <Ultima key={ultima} em={achar(ultima)} desfazer={() => { void desfazer(ultima); }} /> : <span />}
          <p className={s.teclas}>
            <span><Kbd size="sm" keys="a" /> {altoRisco ? "vai ao botão, por ser risco alto" : "aprova"}</span><span><Kbd size="sm" keys="r" /> recusa</span><span><Kbd size="sm" keys="p" /> pula</span>{ultima ? <span><Kbd size="sm" keys="z" /> desfaz</span> : null}<span><Kbd size="sm" keys="esc" /> sai</span>
          </p>
        </footer>
      ) : null}
    </section>
  );
}
