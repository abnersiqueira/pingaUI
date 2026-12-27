import { Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarHeader, SidebarItem, SidebarProvider, Toaster, useSidebar } from "pingaui";
import { Activity, ChartNoAxesCombined, Handshake, MessagesSquare } from "lucide-react";
import { useEffect, useRef, type RefObject } from "react";
import { Personalizar, SeusAjustes, Simular } from "./Ajustes";
import { Atendimento } from "./Atendimento";
import { Atividade } from "./Atividade";
import { Cabecalho, Ferramentas } from "./Cabecalho";
import { esperaVoce } from "./dados";
import { Negocios } from "./Negocios";
import { Operacao } from "./Operacao";
import { Painel } from "./Painel";
import { areas, useRota, type Area } from "./rota";
import { useServidor } from "./servidor";
import s from "./tela.module.css";

const icones = { atendimento: MessagesSquare, negocios: Handshake, operacao: Activity, painel: ChartNoAxesCombined };

/** Com o teclado do celular aberto, a tela inteira passa a caber no que sobra, em vez de ficar metade embaixo dele. */
function useAlturaVisivel(raiz: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const v = window.visualViewport, el = raiz.current;
    if (!v || !el) return;
    const ajustar = () => {
      // Zoom com os dedos também encolhe a área visível.
      const aberto = innerHeight - v.height > 120 && v.scale < 1.05;
      el.style.height = aberto ? `${v.height}px` : "";
      el.style.top = aberto ? `${v.offsetTop}px` : "";
      el.toggleAttribute("data-teclado", aberto);
    };
    ajustar();
    v.addEventListener("resize", ajustar);
    v.addEventListener("scroll", ajustar);
    return () => { v.removeEventListener("resize", ajustar); v.removeEventListener("scroll", ajustar); };
  }, [raiz]);
}

/** Trilho de 64 px: quatro áreas cabem em ícones, e a largura fica para a conversa. No celular, vira gaveta. */
function Trilho({ area, conversa }: { area: Area; conversa: string | null }) {
  const { mobile } = useSidebar(), esperando = useServidor(e => e.fila.filter(esperaVoce).length), ultima = useRef(conversa);
  useEffect(() => { if (conversa) ultima.current = conversa; }, [conversa]);
  return (
    <Sidebar label="Áreas" className={s.trilho}>
      <SidebarHeader><div className={s.marca} title={mobile ? undefined : "Central"}><span aria-hidden="true">C</span>{mobile ? <b>Central</b> : null}</div></SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          {(Object.keys(areas) as Area[]).map(a => {
            const Icone = icones[a], naConversa = a === "atendimento";
            // Quem foi ver o painel volta para a conversa em que estava. No celular, para a fila.
            return <SidebarItem key={a} href={naConversa && !mobile && ultima.current ? `#atendimento/${ultima.current}` : `#${a}`} active={a === area} badge={naConversa ? esperando : undefined} icon={<Icone size={18} strokeWidth={1.75} />}>{areas[a]}</SidebarItem>;
          })}
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className={s.pe}><Ferramentas /><SeusAjustes /></SidebarFooter>
    </Sidebar>
  );
}

function Miolo() {
  const { area, conversa, decidindo } = useRota(), raiz = useRef<HTMLDivElement>(null), { mobile } = useSidebar();
  useAlturaVisivel(raiz);
  useEffect(() => { document.title = `${areas[area]} · Central`; }, [area]);
  return (
    <div ref={raiz} className={s.tela} data-conversa={(area === "atendimento" && conversa) || undefined}>
      <Trilho area={area} conversa={conversa} />
      <main className={s.area}>
        {area === "atendimento" ? <Atendimento /> : (
          <>
            <Cabecalho key={area} titulo={areas[area]}>{mobile ? <><Simular /><Personalizar /></> : null}</Cabecalho>
            {area === "negocios" ? <Negocios /> : area === "operacao" ? <Operacao /> : <Painel />}
          </>
        )}
      </main>
      <Atividade conversa={area === "atendimento" ? conversa : null} decidindo={decidindo} />
    </div>
  );
}

export default function Tela() {
  return <SidebarProvider open={false} shortcut={false}><Miolo /><Toaster /></SidebarProvider>;
}
