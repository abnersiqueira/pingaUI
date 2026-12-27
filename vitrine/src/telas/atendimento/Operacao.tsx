import { Badge, BarChart, Button, DataTable, EmptyState, MetricCard, Sparkline, StatusGrid, type BadgeTone, type Column, type StatusGridItem, type StatusGridStatus } from "pingaui";
import { Pause, Play, X } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { esperaVoce, type Conversa } from "./dados";
import { avisarEquipe, tentarDeNovo, useOperacao, type Andamento, type Execucao, type Operacao as Dados } from "./aoVivo";
import { useServidor } from "./servidor";
import s from "./tela.module.css";

const situacoes: (StatusGridStatus & { id: Andamento; selo: BadgeTone })[] = [
  { id: "ia", label: "Com a IA", selo: "neutral" }, { id: "espera", label: "Espera uma pessoa", tone: "warning", selo: "warning" }, { id: "falhou", label: "Falhou", tone: "danger", selo: "danger" },
  { id: "equipe", label: "Com a equipe", tone: "info", selo: "info" }, { id: "fim", label: "Encerrando", tone: "muted", selo: "neutral" },
];
const de = Object.fromEntries(situacoes.map(x => [x.id, x])) as Record<Andamento, (typeof situacoes)[number]>;
const unidade = { one: "conversa em andamento", other: "conversas em andamento" };
const hora = (em: number) => new Date(em).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
const ha = (desde: number) => { const min = Math.floor((Date.now() - desde) / 60_000); return min < 1 ? "agora" : `há ${min} min`; };

/** A sua fila faz parte da operação: os números das duas telas batem. */
const daFila = (c: Conversa): Execucao => ({ id: `fila-${c.id}`, conversa: c.id, cliente: c.cliente.empresa, fluxo: c.pedido ? c.pedido[0]!.toUpperCase() + c.pedido.slice(1) : "Conversa livre", canal: "WhatsApp", equipe: "Você", desde: c.desde, situacao: esperaVoce(c) ? "espera" : c.situacao === "colega" ? "equipe" : "ia" });

/** Com o ponteiro ou o foco na tabela, nenhuma linha sai: o clique mirado em uma cairia em outra. Quem chega entra no fim. */
function useLinhas(todas: Execucao[], servem: Execucao[]) {
  const emUso = useRef(false), guardadas = useRef<Execucao[]>([]), [, refazer] = useState(0);
  const linhas = useMemo(() => {
    if (!emUso.current) return servem;
    const agora = new Map(todas.map(e => [e.id, e])), antes = new Set(guardadas.current.map(e => e.id));
    return [...guardadas.current.map(e => agora.get(e.id) ?? { ...e, situacao: "fim" as const }), ...servem.filter(e => !antes.has(e.id))];
  }, [todas, servem]);
  guardadas.current = linhas;
  const usar = (sim: boolean) => { if (emUso.current === sim) return; emUso.current = sim; if (!sim) { guardadas.current = []; refazer(n => n + 1); } };
  return { linhas, usar };
}

const chave = (e: Execucao) => e.id;
const colunas: Column<Execucao>[] = [
  { key: "cliente", header: "Cliente" }, { key: "fluxo", header: "Fluxo" }, { key: "canal", header: "Canal", width: 120 },
  { key: "situacao", header: "Situação", width: 180, value: e => de[e.situacao].label, cell: e => <Badge size="sm" tone={de[e.situacao].selo}>{de[e.situacao].label}</Badge> },
  { key: "desde", header: "Desde", width: 90, align: "end", cell: e => hora(e.desde) },
];
/** Só o que faz sentido para a situação. As conversas de outra equipe não são suas: dá para avisar, e não para assumir. */
const acoes = (e: Execucao) =>
  e.conversa ? <Button asChild size="sm" variant="ghost"><a href={`#atendimento/${e.conversa}`} aria-label={`Abrir conversa com ${e.cliente}`}>Abrir</a></Button>
  : e.situacao === "falhou" ? <Button size="sm" variant="ghost" aria-label={`Tentar de novo: ${e.cliente}`} onClick={() => tentarDeNovo(e.id)}>Tentar de novo</Button>
  : e.situacao === "espera" ? (e.avisada ? <span className={s.avisada}>Avisada</span> : <Button size="sm" variant="ghost" aria-label={`Avisar ${e.equipe} sobre ${e.cliente}`} onClick={() => avisarEquipe(e.id)}>Avisar {e.equipe}</Button>)
  : null;

export function Operacao() {
  const vivo = useOperacao(), fila = useServidor(e => e.fila);
  const [parado, setParado] = useState<{ dados: Dados; em: number } | null>(null), [filtro, setFiltro] = useState<string | null>(null), [escolhida, setEscolhida] = useState<string | null>(null);
  const { lista, minutos, pico } = parado?.dados ?? vivo;
  // Parada, a tela só muda no que a pessoa faz por aqui.
  const todas = useMemo(() => {
    const agora = parado ? new Map(vivo.lista.filter(e => vivo.mexidas.has(e.id)).map(e => [e.id, e])) : null;
    return [...fila.filter(c => c.situacao !== "resolvida").map(daFila), ...(agora ? lista.map(e => agora.get(e.id) ?? e) : lista)];
  }, [fila, lista, parado, parado ? vivo : null]);
  const itens = useMemo(() => todas.map((e): StatusGridItem => ({ id: e.id, label: e.cliente, status: e.situacao })), [todas]);
  const porId = useMemo(() => new Map(todas.map(e => [e.id, e])), [todas]);
  const servem = useMemo(() => {
    if (escolhida) return todas.filter(e => e.id === escolhida);
    return todas.filter(e => (filtro ? e.situacao === filtro : e.situacao === "espera" || e.situacao === "falhou")).sort((a, b) => a.desde - b.desde);
  }, [todas, filtro, escolhida]);
  const { linhas, usar } = useLinhas(todas, servem);

  const conta = (a: Andamento) => todas.filter(e => e.situacao === a), esperam = conta("espera"), falhas = conta("falhou"), suas = esperam.filter(e => e.conversa).length;
  const antiga = (l: Execucao[]) => ha(Math.min(...l.map(e => e.desde)));
  const cheios = minutos.slice(0, -1), media = Math.round(cheios.reduce((n, m) => n + m.novas, 0) / cheios.length);
  const barras = useMemo(() => minutos.slice(0, -1).map(m => ({ key: String(m.em), label: hora(m.em), value: m.novas })), [minutos.at(-1)!.em]);
  const quem = escolhida ? porId.get(escolhida) : undefined;
  const titulo = escolhida ? quem?.cliente ?? "Conversa encerrada" : filtro ? de[filtro as Andamento].label : "Pedem atenção";

  return (
    <div className={s.operacao}>
      <div className={s.barra}>
        <p role="status" className={s.vivo} data-parado={parado ? "" : undefined}><i aria-hidden="true" />{parado ? `Parada às ${hora(parado.em)}` : "Ao vivo"}</p>
        <Button size="sm" variant="secondary" onClick={() => setParado(parado ? null : { dados: vivo, em: Date.now() })}>{parado ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}{parado ? "Continuar" : "Pausar"}</Button>
      </div>
      <div className={s.numeros}>
        <MetricCard className={s.numero} label="Conversas agora" value={todas.length} context={`pico de ${Math.max(pico.total, todas.length)} às ${hora(pico.em)}`} chart={<Sparkline label="Conversas na última meia hora" data={minutos.map(m => m.total)} caption={false} interactive={false} height={62} />} />
        <MetricCard className={s.numero} label="Esperam uma pessoa" value={esperam.length} context={esperam.length ? `a mais antiga ${antiga(esperam)}, ${suas} na sua fila` : "ninguém esperando"} />
        <MetricCard className={s.numero} label="Novas por minuto" value={cheios.at(-1)!.novas} context={`média de ${media} na meia hora`} chart={<Sparkline label="Novas por minuto na última meia hora" data={cheios.map(m => m.novas)} caption={false} interactive={false} height={62} />} />
        <MetricCard className={s.numero} label="Falharam" value={falhas.length} context={falhas.length ? `a mais antiga ${antiga(falhas)}` : "nenhuma falha aberta"} />
      </div>
      <StatusGrid
        className={s.mosaico} label="Conversas" unit={unidade} statuses={situacoes} items={itens} describe={i => { const e = porId.get(i.id)!; return `${e.fluxo}, ${ha(e.desde)}`; }}
        filter={filtro} onFilterChange={f => { setFiltro(f); setEscolhida(null); }} selected={escolhida} onItemSelect={i => setEscolhida(i.id === escolhida ? null : i.id)}
      />
      <section className={s.ritmo} aria-label="Novas por minuto"><BarChart label="Novas por minuto" period={`${barras[0]!.label} às ${barras.at(-1)!.label}`} categoryLabel="Minuto" averageLabel="Média por minuto" data={barras} height={262} /></section>
      <section className={s.atencao} onPointerEnter={() => usar(true)} onPointerLeave={e => { if (!e.currentTarget.contains(document.activeElement)) usar(false); }} onFocus={() => usar(true)} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget) && !e.currentTarget.matches(":hover")) usar(false); }}>
        <div className={s.barra}>
          <h2>{titulo} <span>{escolhida ? "" : linhas.length}</span></h2>
          {escolhida || filtro ? <Button size="sm" variant="ghost" onClick={() => { setEscolhida(null); setFiltro(null); }}><X size={14} aria-hidden="true" />Ver o que pede atenção</Button> : null}
        </div>
        <DataTable label={titulo} columns={colunas} rows={linhas} getRowId={chave} rowActions={acoes} actionsWidth={170} height={Math.min(420, 48 + Math.max(3, linhas.length) * 44)} emptyMessage={<EmptyState title={escolhida ? "Esta conversa já terminou" : filtro ? "Nenhuma conversa aqui" : "Nada pede atenção agora"} />} />
      </section>
    </div>
  );
}
