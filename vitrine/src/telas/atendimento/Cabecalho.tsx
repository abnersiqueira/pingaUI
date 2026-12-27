import { Button, SidebarTrigger, useSidebar } from "pingaui";
import { ArrowLeft } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { base } from "../../base";
import { Personalizar, Simular } from "./Ajustes";
import s from "./tela.module.css";

/** O que só existe na demonstração. Em tela larga, fica no pé do trilho. */
export function Ferramentas() {
  return (
    <div className={s.ferramentas}>
      <Simular />
      <Personalizar />
      <Button asChild iconOnly size="sm" variant="ghost" aria-label="Voltar à vitrine" title="Voltar à vitrine"><a href={`${base}/`}><ArrowLeft size={18} strokeWidth={1.75} aria-hidden="true" /></a></Button>
    </div>
  );
}

let primeira = true;
/** O título da área, que recebe o foco quando a pessoa muda de área: a leitura continua daqui. */
export function Cabecalho({ titulo, children }: { titulo: string; children?: ReactNode }) {
  const { mobile } = useSidebar(), h1 = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (primeira) primeira = false; else h1.current?.focus({ preventScroll: true }); }, []);
  return (
    <header className={s.topo}>
      {mobile ? <SidebarTrigger /> : null}
      <h1 ref={h1} tabIndex={-1}>{titulo}</h1>
      {children}
    </header>
  );
}
