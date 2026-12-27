import { Button, Field, StickyBar, ThemeSwitch, Toaster, applyTheme } from "pingaui";
import "pingaui/estilos.css";
import { Code, Menu, MessagesSquare, Rows3 } from "lucide-react";
import { useEffect, useRef, useState, type MouseEvent, type ReactNode, type SyntheticEvent } from "react";
import { createRoot } from "react-dom/client";
import { base, pacote } from "./base";
import { componentes, contem, porGrupo } from "./catalogo";
import "./espaco.css";
import { carregar, guias, pronta, type Pagina } from "./rotas";
import { SeletorDestaque, trocarTema, useTema } from "./tema";

function App({ inicial }: { inicial: Pagina }) {
  const [{ path, titulo, Corpo }, setAtual] = useState({ path: location.pathname, ...inicial });
  const [lendo, setLendo] = useState(false);
  const [menu, setMenu] = useState(false);
  const [busca, setBusca] = useState("");
  const { theme, density } = useTema();
  const compacto = density === "compact";
  const campo = useRef<HTMLInputElement>(null);
  const botaoMenu = useRef<HTMLButtonElement>(null);

  const componente = componentes.find(c => path === c.href);
  const categoria = porGrupo(componentes).find(c => path === c.href);
  useEffect(() => { document.title = `${titulo} · pingaUI`; }, [titulo]);

  const primeira = useRef(true);
  useEffect(() => {
    if (primeira.current) { primeira.current = false; return; }
    document.querySelector<HTMLElement>("h1")?.focus({ preventScroll: true });
  }, [path]);

  const vez = useRef(0);
  /** Lê a página e só então troca. `mostrar` recebe a página pronta; na falha, o navegador abre o endereço do jeito comum. */
  const ir = (para: string, mostrar: (p: Pagina) => void) => {
    const minha = ++vez.current, ja = pronta(para);
    if (ja) { setLendo(false); mostrar(ja); return; }
    const espera = setTimeout(() => setLendo(true), 150);
    carregar(para).then(p => { if (minha === vez.current) mostrar(p); }, () => { if (minha === vez.current) location.assign(para); })
      .finally(() => { clearTimeout(espera); if (minha === vez.current) setLendo(false); });
  };

  useEffect(() => {
    const voltar = () => {
      const para = location.pathname, imediata = pronta(para) !== undefined, y = (history.state as { y?: number } | null)?.y;
      ir(para, p => {
        setAtual({ path: para, ...p });
        // O navegador já tentou voltar à posição, mas a página ainda não existia.
        if (!imediata && y) requestAnimationFrame(() => scrollTo({ top: y, behavior: "instant" }));
      });
    };
    const atalho = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== "k") return;
      // Em tela cheia o menu está escondido: não há busca para focar.
      if (document.querySelector("[data-tela-cheia]")) return;
      e.preventDefault();
      // No celular o campo só existe na tela depois que o menu abre.
      if (matchMedia("(max-width: 860px)").matches) setMenu(true);
      requestAnimationFrame(() => { campo.current?.focus(); campo.current?.select(); });
    };
    addEventListener("popstate", voltar);
    addEventListener("keydown", atalho);
    return () => { removeEventListener("popstate", voltar); removeEventListener("keydown", atalho); };
  }, []);

  const interno = (e: SyntheticEvent) => {
    const link = (e.target as HTMLElement).closest("a");
    return link && link.origin === location.origin && !link.hash && !link.pathname.startsWith(`${base}/telas/`) ? link.pathname : null;
  };
  // Links comuns; a troca acontece sem recarregar. Âncoras e abrir em nova aba seguem com o navegador.
  const navegar = (e: MouseEvent) => {
    const para = interno(e);
    if (!para || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    setMenu(false);
    ir(para, p => {
      // O histórico guarda a posição antes de a página voltar ao topo.
      if (para !== path) { history.replaceState({ y: scrollY }, ""); history.pushState(null, "", para); }
      // Sem deslizar: a lista passaria por todas as miniaturas no caminho. Na página atual, o clique só volta ao topo.
      scrollTo({ top: 0, behavior: "instant" });
      setAtual({ path: para, ...p });
    });
  };
  // O ponteiro ou o foco no link já começa a leitura: no clique, a página costuma estar pronta.
  const adiantar = (e: SyntheticEvent) => { const para = interno(e); if (para) carregar(para).catch(() => {}); };

  const achados = componentes.filter(c => contem([c.titulo, c.resumo, c.termos, c.grupo], busca));
  const guiasAchados = guias.filter(g => contem([g.titulo], busca));
  const total = achados.length + guiasAchados.length;
  const item = (href: string, texto: ReactNode) => <a key={href} href={href} aria-current={href === path ? "page" : undefined}>{texto}</a>;

  return (
    <div onClick={navegar} onPointerOver={adiantar} onFocus={adiantar} onKeyDown={e => {
      if (e.key !== "Escape" || !menu) return;
      setMenu(false);
      botaoMenu.current?.focus();
    }}>
      <a className="pular" href="#conteudo">Ir para o conteúdo</a>
      <StickyBar as="header" className="topo" status={lendo ? { tone: "busy", label: "Abrindo a página…" } : null} start={<>
        <Button ref={botaoMenu} className="so-estreito" size="sm" variant="ghost" aria-expanded={menu} aria-controls="menu" onClick={() => setMenu(!menu)}><Menu size={18} aria-hidden="true" />Menu</Button>
        <a className="marca" href={`${base}/`}>pingaUI</a>
      </>} end={<>
        <SeletorDestaque />
        <Button iconOnly size="sm" variant={compacto ? "secondary" : "ghost"} aria-pressed={compacto} aria-label="Densidade compacta" title="Densidade compacta" onClick={() => applyTheme({ density: compacto ? "comfortable" : "compact" })}><Rows3 size={16} aria-hidden="true" /></Button>
        <ThemeSwitch size="sm" theme={theme} onThemeChange={trocarTema} title={theme === "light" ? "Usar tema escuro" : "Usar tema claro"} />
      </>} />
      <div className="corpo">
        <aside id="menu" className="menu" data-aberto={menu || undefined}>
          <div className="busca">
            <Field ref={campo} type="search" label="Buscar componente" placeholder="Buscar componente" value={busca} onChange={e => setBusca(e.target.value)} />
            <kbd aria-hidden="true">{navigator.platform.startsWith("Mac") ? "⌘K" : "Ctrl K"}</kbd>
          </div>
          <nav aria-label="Telas"><a href={`${base}/telas/atendimento`}><MessagesSquare size={16} aria-hidden="true" />Tela de atendimento</a></nav>
          <nav aria-label="Projeto"><a href={pacote.codigo}><Code size={16} aria-hidden="true" />Código no GitHub</a></nav>
          <nav aria-label="Principal">
            {guiasAchados.map(g => item(g.path, <><g.Icone size={16} aria-hidden="true" />{g.titulo}{g.path === `${base}/` ? <> <span>{componentes.length}</span></> : null}</>))}
            {achados.length ? <h2>Categorias</h2> : null}
            {porGrupo(achados).map(({ grupo, href, itens }) => (
              <div key={grupo} className="menu-grupo" role="group" aria-label={grupo}>
                {item(href, <>{grupo} <span>{itens.length}</span></>)}
                {/* Só a categoria em uso abre; na busca, todas as que têm resultado. */}
                {busca.trim() || grupo === (categoria ?? componente)?.grupo ? <div className="menu-itens">{itens.map(c => item(c.href, c.titulo))}</div> : null}
              </div>
            ))}
            <p role="status">{!busca.trim() ? "" : !total ? `Nenhum resultado para “${busca}”.` : total === 1 ? "1 resultado" : `${total} resultados`}</p>
          </nav>
        </aside>
        <Corpo key={path} />
      </div>
      <Toaster />
    </div>
  );
}

// As telas prontas são um sistema à parte: abrem sem a moldura e sem o CSS da vitrine.
async function abrir() {
  if (location.pathname === `${base}/telas/atendimento`) { const { default: Tela } = await import("./telas/atendimento/Tela"); return <Tela />; }
  const [inicial] = await Promise.all([carregar(location.pathname), import("./vitrine.css")]);
  return <App inicial={inicial} />;
}
void abrir().then(pagina => createRoot(document.getElementById("root")!).render(pagina));
