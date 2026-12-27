import { Avatar, Button, EmptyState, SplitView } from "pingaui";
import { Clock } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Conversa } from "./Conversa";
import { etapas } from "./dados";
import { Decisao } from "./Decisao";
import { Fila } from "./Fila";
import { reais } from "./Negocios";
import { conversaAgora, decidirAgora, focoDeAntes, irPara, sairDaDecisao, useRota } from "./rota";
import { abrir, fechar, proxima, useServidor } from "./servidor";
import s from "./tela.module.css";

function Cliente({ id }: { id: string }) {
  const c = useServidor(e => e.fila.find(c => c.id === id)!).cliente, negocio = useServidor(e => e.negocios.find(n => n.conversa === id)), titulo = useRef<HTMLHeadingElement>(null), { cliente } = useRota();
  useEffect(() => { if (cliente) titulo.current?.focus({ preventScroll: true }); }, [cliente]);
  const dados = [["Plano", c.plano], ...(c.mensalidade ? [["Mensalidade", reais(c.mensalidade)]] : []), ...(c.desde ? [["Cliente desde", c.desde]] : []), ["Telefone", c.telefone], ["E-mail", c.email], ["Cidade", c.cidade]];
  return (
    <div className={s.cliente}>
      <div className={s.quem}><Avatar name={c.contato} aria-hidden="true" /><div><h3 ref={titulo} tabIndex={-1}>{c.contato}</h3><p>{c.empresa}</p></div></div>
      {c.emAtraso ? <p className={s.atraso}><Clock size={14} aria-hidden="true" /><span>Mensalidade: {c.emAtraso.toLowerCase()}</span></p> : null}
      <dl>{dados.map(([nome, valor]) => <div key={nome}><dt>{nome}</dt><dd>{valor}</dd></div>)}</dl>
      <h4>Negócio atual</h4>
      {negocio ? (
        <a className={s.negocio} href="#negocios"><b>{reais(negocio.valor)}</b><span>{etapas.find(e => e.id === negocio.etapa)?.title}</span><small>{negocio.proximo}, com {negocio.dono}</small></a>
      ) : <p className={s.nada}>Nenhum negócio aberto.</p>}
    </div>
  );
}

const useMidia = (busca: string) => useSyncExternalStore(f => { const m = matchMedia(busca); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, () => matchMedia(busca).matches);
/** Fila e conversa lado a lado. */
export const lado = "(min-width: 701px)";
/** Cabe também a ficha, sem apertar a conversa. */
const comFicha = "(min-width: 1264px)", fronteiras = { column: 880, drawer: 460 };
const cabecaDaFicha = { header: s.fichaTopo };
const textosDaFicha = { list: "Conversa", inspector: "Cliente", back: "Voltar à conversa", resize: "Largura da ficha do cliente" };

export function Atendimento() {
  const { conversa, cliente, decidindo } = useRota(), cabeFicha = useMidia(comFicha), [ficha, setFicha] = useState(true), [emDecisao, setEmDecisao] = useState<string | null>(null), lista = useRef<HTMLDivElement>(null);
  // Em tela larga, já entra em uma conversa. No celular, começa pela fila.
  useEffect(() => { if (!conversa && !location.hash && matchMedia(lado).matches) location.replace("#atendimento/aurora"); }, [conversa]);
  // Decidir por cima de uma conversa não é abrir a conversa.
  useEffect(() => { if (conversa) void abrir(conversa); return fechar; }, [conversa]);

  useEffect(() => {
    const teclar = (e: KeyboardEvent) => {
      if (!e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.defaultPrevented || document.querySelector("[role=dialog]")) return;
      if (e.code === "KeyA") { e.preventDefault(); if (decidindo) sairDaDecisao(); else decidirAgora(); return; }
      const passo = { ArrowDown: 1, ArrowUp: -1 }[e.key];
      if (!passo || decidindo) return;
      e.preventDefault();
      // A ordem que está na tela, com a busca e o filtro de agora.
      const ids = [...lista.current!.querySelectorAll<HTMLElement>("[data-row-id]")].map(l => l.dataset.rowId!), i = ids.indexOf(conversaAgora()), nova = i < 0 ? ids[0] : ids[i + passo];
      if (nova) irPara(nova);
    };
    addEventListener("keydown", teclar);
    return () => removeEventListener("keydown", teclar);
  }, [decidindo]);

  const antes = useRef({ decidindo, conversa });
  useEffect(() => {
    const a = antes.current;
    antes.current = { decidindo, conversa };
    if (!a.decidindo || decidindo || a.conversa !== conversa) return;
    // De volta ao mesmo campo, com o cursor onde estava. Se ele não existe mais, à conversa.
    const alvo = focoDeAntes();
    alvo?.focus({ preventScroll: true });
    if (!alvo || document.activeElement !== alvo) (document.querySelector<HTMLElement>(`.${s.titulo} h2`) ?? lista.current?.querySelector<HTMLElement>("a[tabindex='0']"))?.focus({ preventScroll: true });
  }, [decidindo, conversa]);

  const abrirFicha = cabeFicha ? ficha : cliente;
  const mudarFicha = (abre: boolean) => { if (cabeFicha) setFicha(abre); else location.hash = `#atendimento/${conversa}${abre ? "/cliente" : ""}`; };
  return (
    <div className={s.atendimento} data-parte={conversa || decidindo ? "conversa" : "fila"}>
      <Fila ativa={decidindo ? emDecisao : conversa} decidindo={decidindo} lista={lista} />
      <div className={s.palco}>
        {conversa ? (
          <SplitView
            // A conversa continua montada embaixo do modo decisão: rascunho, rolagem e resposta em andamento não se perdem.
            inert={decidindo} className={s.dividida} classNames={cabecaDaFicha} data-coberta={decidindo || undefined} appearance="none" labels={textosDaFicha} breakpoints={fronteiras} defaultWidth={288} maxWidth={400}
            open={abrirFicha} onOpenChange={() => mudarFicha(false)} inspectorLabel="Cliente" inspector={<Cliente key={conversa} id={conversa} />}
          >
            <Conversa id={conversa} ficha={abrirFicha} aoMudarFicha={mudarFicha} />
          </SplitView>
        ) : decidindo ? null : (
          <div className={s.nenhuma}><EmptyState title="Escolha uma conversa" description="As que esperam você estão no topo da fila." action={<Button variant="secondary" onClick={() => { const id = proxima(""); if (id) irPara(id); }}>Abrir a primeira</Button>} /></div>
        )}
        {decidindo ? <Decisao aoMudar={setEmDecisao} /> : null}
      </div>
    </div>
  );
}
