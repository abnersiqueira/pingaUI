import { Button } from "pingaui";
import { Maximize2, Minimize2, Scan, Smartphone } from "lucide-react";
import { Suspense, useEffect, useId, useRef, useState, type KeyboardEvent as TeclaReact } from "react";
import type { Exemplo } from "./catalogo";
import { Codigo } from "./Codigo";

const abas = ["Exemplo", "Código"];
const larguras = [{ nome: "Largura total", celular: false, Icone: Scan }, { nome: "Largura de celular", celular: true, Icone: Smartphone }];

export function Previa({ exemplo: { titulo, Demo }, codigo, grupo }: { exemplo: Exemplo; codigo: string; grupo: string }) {
  const [aba, setAba] = useState(0);
  const [celular, setCelular] = useState(false);
  const [telaCheia, setTelaCheia] = useState(false);
  const raiz = useRef<HTMLDivElement>(null);
  const id = useId();

  useEffect(() => {
    if (!telaCheia) return;
    // Uma janela ou um aviso aberto pelo exemplo fica com o próprio Esc.
    const sair = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented && (e.target === document.body || raiz.current?.contains(e.target as Node))) setTelaCheia(false);
    };
    document.addEventListener("keydown", sair);
    return () => document.removeEventListener("keydown", sair);
  }, [telaCheia]);

  // São duas abas: qualquer seta leva à outra.
  const teclar = (e: TeclaReact<HTMLDivElement>) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const nova = e.key === "Home" ? 0 : e.key === "End" ? 1 : ["ArrowLeft", "ArrowRight"].includes(e.key) ? 1 - aba : -1;
    if (nova < 0) return;
    e.preventDefault();
    setAba(nova);
    e.currentTarget.querySelectorAll<HTMLElement>("[role=tab]")[nova]?.focus();
  };

  return (
    <div ref={raiz} className="previa" data-tela-cheia={telaCheia || undefined}>
      <div className="previa-barra">
        <div className="abas" role="tablist" aria-label={`Ver ${titulo}`} data-aba={aba} onKeyDown={teclar}>
          {abas.map((nome, i) => (
            <button key={nome} type="button" role="tab" id={`${id}-${i}`} aria-controls={`${id}-painel`} aria-selected={i === aba} tabIndex={i === aba ? 0 : -1} onClick={() => setAba(i)}>{nome}</button>
          ))}
          <i aria-hidden="true" />
        </div>
        <div className="previa-acoes">
          {aba ? null : (
            <div className="previa-larguras" role="group" aria-label="Largura do exemplo">
              {larguras.map(({ nome, celular: valor, Icone }) => (
                <Button key={nome} iconOnly size="sm" variant={celular === valor ? "secondary" : "ghost"} aria-pressed={celular === valor} aria-label={nome} title={nome} onClick={() => setCelular(valor)}><Icone size={15} aria-hidden="true" /></Button>
              ))}
            </div>
          )}
          <Button iconOnly size="sm" variant="ghost" aria-label={telaCheia ? "Sair da tela cheia" : "Tela cheia"} title={telaCheia ? "Sair da tela cheia (Esc)" : "Tela cheia"} onClick={() => setTelaCheia(!telaCheia)}>
            {telaCheia ? <Minimize2 size={15} aria-hidden="true" /> : <Maximize2 size={15} aria-hidden="true" />}
          </Button>
        </div>
      </div>
      <div className="previa-painel" role="tabpanel" id={`${id}-painel`} aria-labelledby={`${id}-${aba}`}>
        {aba ? <Codigo codigo={codigo} /> : <div className="palco" data-grupo={grupo}><div className="palco-area" data-celular={celular || undefined}><Suspense><Demo /></Suspense></div></div>}
      </div>
    </div>
  );
}
