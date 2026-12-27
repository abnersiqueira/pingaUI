import { Avatar, Button, EmptyState, Item, ItemGroup, Peek, SearchField, SegmentedControl } from "pingaui";
import { Clock } from "lucide-react";
import { createContext, forwardRef, useContext, useEffect, useMemo, useReducer, useRef, useState, type AnchorHTMLAttributes, type KeyboardEvent, type RefObject } from "react";
import { contem } from "../../catalogo";
import { SeusAjustes } from "./Ajustes";
import { Cabecalho } from "./Cabecalho";
import { esperaVoce, porUrgencia, type Conversa, type Mensagem, type Situacao } from "./dados";
import { decidirAgora, irPara } from "./rota";
import { espiar, pausar, useServidor } from "./servidor";
import s from "./tela.module.css";

export const situacoes: Record<Situacao, string> = { ia: "Com a IA", aprovacao: "Espera aprovação", voce: "Com você", fila: "Sem ninguém", colega: "Com a equipe", resolvida: "Resolvida" };
const filtros = [
  { value: "abertas", label: "Abertas" }, { value: "voce", label: "Esperam você" }, { value: "resolvidas", label: "Resolvidas" },
];
const passa = (c: Conversa, filtro: string) => (filtro === "resolvidas" ? c.situacao === "resolvida" : filtro === "voce" ? esperaVoce(c) : c.situacao !== "resolvida");
/** Quem espera uma pessoa há mais que isto, em minutos, aparece com o relógio. */
const DEMORA = 10;

function useAgora() {
  const [agora, setAgora] = useState(Date.now);
  useEffect(() => { const relogio = setInterval(() => setAgora(Date.now()), 20_000); return () => clearInterval(relogio); }, []);
  return agora;
}
const tempo = (min: number) => (min < 1 ? "agora" : min < 60 ? `${min} min` : `${Math.floor(min / 60)} h`);

/**
 * Por urgência, mas nada sai do lugar com o ponteiro ou o foco na lista: o clique mirado em uma conversa cairia em outra.
 * `corte`: onde terminam as que esperam a pessoa.
 */
function useOrdem(vistas: Conversa[], filtro: string) {
  const emUso = useRef(false), guardada = useRef<{ filtro: string; ids: string[]; corte: number } | null>(null), [, refazer] = useReducer((n: number) => n + 1, 0);
  const usar = (sim: boolean) => { if (emUso.current === sim) return; emUso.current = sim; if (!sim) refazer(); };
  const fixa = emUso.current && guardada.current?.filtro === filtro ? guardada.current : null, lugar = (c: Conversa) => { const i = fixa!.ids.indexOf(c.id); return i < 0 ? Infinity : i; };
  const lista = [...vistas].sort(porUrgencia);
  if (fixa) lista.sort((a, b) => lugar(a) - lugar(b) || 0);
  else guardada.current = { filtro, ids: lista.map(c => c.id), corte: lista.filter(esperaVoce).length };
  const { ids, corte } = guardada.current!, antes = new Set(ids.slice(0, corte));
  return { urgentes: lista.filter(c => antes.has(c.id)), outras: lista.filter(c => !antes.has(c.id)), usar };
}

/** A lista é uma parada só do Tab: as setas andam por ela. */
const Parada = createContext("");
const Elo = forwardRef<HTMLAnchorElement, AnchorHTMLAttributes<HTMLAnchorElement>>(function Elo(props, ref) {
  return <a {...props} ref={ref} tabIndex={useContext(Parada) === props.href ? 0 : -1} />;
});

const quem: Record<Mensagem["role"], string> = { user: "", assistant: "Assistente: ", operator: "Equipe: ", system: "" };
/** Só o texto: marcas de fonte e de negrito não servem para conferir. */
const limpo = (texto: string) => texto.replace(/\s*\[\d+\]\([^)]*\)/g, "").replace(/\*\*/g, "");

export function Fila({ ativa, decidindo, lista }: { ativa: string | null; decidindo: boolean; lista: RefObject<HTMLDivElement | null> }) {
  const fila = useServidor(e => e.fila), pausada = useServidor(e => e.pausada), agora = useAgora(), [busca, setBusca] = useState(""), [filtro, setFiltro] = useState("abertas"), [foco, setFoco] = useState<string | null>(null);
  // Ao voltar da conversa, no celular, a fila continua de onde a pessoa saiu.
  const antes = useRef<string | null>(null);
  useEffect(() => { if (decidindo) return; if (!ativa && antes.current) lista.current?.querySelector<HTMLElement>(`a[href$="/${antes.current}"]`)?.focus(); antes.current = ativa; }, [ativa, decidindo, lista]);
  const acha = (c: Conversa) => contem([c.cliente.empresa, c.cliente.contato, c.resumo, c.pedido ?? ""], busca);
  const vistas = useMemo(() => fila.filter(c => passa(c, filtro) && acha(c)), [fila, filtro, busca]);
  const outros = busca.trim() ? fila.filter(c => !passa(c, filtro) && acha(c)).length : 0, pedidos = fila.filter(c => c.situacao === "aprovacao").length;
  const { urgentes, outras, usar } = useOrdem(vistas, filtro + busca), todas = [...urgentes, ...outras];
  const parada = [foco, ativa].find(id => todas.some(c => c.id === id)) ?? todas[0]?.id;
  const porId = (id: string) => fila.find(c => c.id === id);

  const andar = (e: KeyboardEvent<HTMLDivElement>) => {
    const elos = [...e.currentTarget.querySelectorAll<HTMLElement>("[data-row-id] a")], i = elos.indexOf(document.activeElement as HTMLElement);
    const para = i < 0 || e.altKey || e.ctrlKey || e.metaKey ? undefined : { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: elos.length - 1 }[e.key];
    if (para === undefined) return;
    e.preventDefault();
    elos[Math.min(elos.length - 1, Math.max(0, para))]!.focus();
  };

  const linha = (c: Conversa) => {
    const espera = Math.floor((agora - c.desde) / 60_000), demora = (c.situacao === "fila" || c.situacao === "aprovacao" || c.situacao === "voce") && espera >= DEMORA;
    const novas = c.naoLidas === 1 ? "1 mensagem nova" : `${c.naoLidas} mensagens novas`;
    return (
      <Item
        key={c.id} data-row-id={c.id} data-situacao={c.situacao} href={`#atendimento/${c.id}`} linkAs={Elo} selected={c.id === ativa} className={s.linha} title={c.cliente.empresa}
        media={<i className={s.sinal} aria-hidden="true" />}
        description={<><span className={s.porque} data-nova={c.naoLidas > 0 || undefined}><b>{situacoes[c.situacao]}</b>{" "}{c.pedido ?? c.resumo}</span><span className={s.soLeitor}>, {espera < 1 ? "agora" : `há ${tempo(espera)}`}{c.naoLidas ? `, ${novas}` : ""}</span></>}
        meta={<span className={s.espera} data-demora={demora || undefined} aria-hidden="true">{c.naoLidas ? <b>{c.naoLidas}</b> : null}<span>{demora ? <Clock size={12} strokeWidth={2.25} /> : null}{tempo(espera)}</span></span>}
      />
    );
  };
  return (
    <section className={s.fila} aria-label="Fila de conversas">
      <Cabecalho titulo="Atendimento">
        {/* Com uma conversa aberta, a ação principal é a dela. */}
        {pedidos ? <Button size="sm" variant={ativa || decidindo ? "secondary" : "primary"} aria-pressed={decidindo} className={s.decidir} title="Alt+A" onClick={decidirAgora}>{pedidos === 1 ? "Decidir 1 pedido" : <span>Decidir {pedidos}<i> pedidos</i></span>}</Button> : null}
        <SeusAjustes soNoCelular />
      </Cabecalho>
      <div className={s.filtros}>
        <SearchField label="Buscar conversa" placeholder="Buscar" value={busca} onValueChange={setBusca} />
        <SegmentedControl fullWidth label="Situação" options={filtros} value={filtro} onValueChange={setFiltro} />
      </div>
      {pausada ? <p className={s.pausa}><span>Você não recebe conversas novas.</span><Button size="sm" variant="ghost" onClick={() => { void pausar(false); }}>Voltar a receber</Button></p> : null}
      <div
        ref={lista} className={s.lista} onKeyDown={andar} onPointerEnter={() => usar(true)} onPointerLeave={() => usar(false)}
        onFocus={e => { usar(true); setFoco((e.target as Element).closest<HTMLElement>("[data-row-id]")?.dataset.rowId ?? null); }} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) usar(false); }}
      >
        <Parada.Provider value={`#atendimento/${parada}`}>
          {urgentes.length ? <ItemGroup label="Esperam você">{urgentes.map(linha)}</ItemGroup> : null}
          {urgentes.length && outras.length ? <h2 className={s.grupo} aria-hidden="true">Sem você, por enquanto</h2> : null}
          {outras.length ? <ItemGroup label={filtro === "resolvidas" ? "Resolvidas" : "Sem você, por enquanto"}>{outras.map(linha)}</ItemGroup> : null}
        </Parada.Provider>
        {todas.length ? null : <EmptyState title={busca.trim() ? "Nada com essa busca" : filtro === "voce" ? "Ninguém espera você" : "Nenhuma conversa aqui"} description={outros ? `Há ${outros} em outra situação.` : busca.trim() ? "Tente outra palavra." : "Quando chegar uma, ela aparece nesta lista."} />}
        <p role="status" className={s.soLeitor}>{busca.trim() ? (todas.length === 1 ? "1 conversa" : `${todas.length} conversas`) : ""}</p>
      </div>
      {/* Conferir sem abrir: abrir marca como lida, e o cliente vê. */}
      <Peek<Mensagem[]> container={lista} title={id => porId(id)?.cliente.empresa} getItem={espiar} onOpen={irPara} side="right">
        {(mensagens, id) => (
          <div className={s.espiada}>
            <p>{porId(id)?.cliente.contato}. Últimas mensagens:</p>
            <ul>{mensagens.map(m => <li key={m.id} data-de={m.role}><Avatar name={m.author?.name ?? "Sistema"} size="sm" aria-hidden="true" /><span>{quem[m.role]}{limpo(m.content)}</span></li>)}</ul>
          </div>
        )}
      </Peek>
    </section>
  );
}
