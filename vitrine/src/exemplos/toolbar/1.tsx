// Editor de texto: a barra vira a busca e o link
import { Button, DropdownMenu, ToggleGroup, ToggleGroupItem, Toolbar, ToolbarButton, ToolbarGroup, ToolbarPanel, ToolbarSeparator } from "pingaui";
import { AArrowUp, ALargeSmall, Bold, ChevronDown, ChevronUp, Code, Italic, Link, List, ListOrdered, Quote, Redo2, Search, Undo2 } from "lucide-react";
import { useRef, useState } from "react";

const inicial = `## Visita à Padaria Aurora

A dona quer trocar o forno em janeiro. **Prazo:** duas semanas.

- medir a porta dos fundos
- pedir o forno em duas partes
- avisar os vizinhos do barulho`;
const marcas: Record<string, string> = { negrito: "**", italico: "_", codigo: "`" };

export default function Exemplo() {
  const campo = useRef<HTMLTextAreaElement>(null);
  const [passos, setPassos] = useState([inicial]), [em, setEm] = useState(0);
  const [termo, setTermo] = useState("forno"), [vez, setVez] = useState(0), [link, setLink] = useState(""), [letra, setLetra] = useState("15");
  const texto = passos[em]!;
  const achados = termo ? [...texto.toLowerCase().matchAll(new RegExp(termo.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g"))].map(a => a.index) : [];

  const escrever = (novo: string) => { setPassos([...passos.slice(0, em + 1), novo].slice(-50)); setEm(Math.min(em + 1, 49)); };
  const trecho = () => { const c = campo.current!; return [c.selectionStart, c.selectionEnd] as const; };
  const cercar = (antes: string, depois = antes) => { const [a, b] = trecho(); escrever(texto.slice(0, a) + antes + (texto.slice(a, b) || "texto") + depois + texto.slice(b)); };
  const linha = (inicio: string) => { const a = texto.lastIndexOf("\n", trecho()[0] - 1) + 1; escrever(texto.slice(0, a) + inicio + texto.slice(a).replace(/^(#+ |- |1\. |> )/, "")); };
  const irPara = (n: number) => {
    if (!achados.length) return;
    const i = (n + achados.length) % achados.length;
    setVez(i);
    campo.current!.setSelectionRange(achados[i]!, achados[i]! + termo.length);
  };

  return (
    <div style={{ width: "100%", maxWidth: 720, border: "1px solid var(--g-border)", borderRadius: "var(--g-radius-panel)", background: "var(--g-surface)" }}>
      <Toolbar label="Formatação" style={{ borderBottom: "1px solid var(--g-border)" }}>
        <ToolbarGroup label="Histórico" priority={2}>
          <ToolbarButton label="Desfazer" shortcut="Ctrl+Z" icon={<Undo2 />} disabled={!em} onClick={() => setEm(em - 1)} />
          <ToolbarButton label="Refazer" shortcut="Ctrl+Y" icon={<Redo2 />} disabled={em === passos.length - 1} onClick={() => setEm(em + 1)} />
        </ToolbarGroup>
        <ToolbarSeparator />
        <DropdownMenu label="Título" items={[{ label: "Título 1", onSelect: () => linha("# ") }, { label: "Título 2", onSelect: () => linha("## ") }, { label: "Parágrafo", onSelect: () => linha("") }]} />
        <ToolbarSeparator />
        <ToolbarGroup label="Estilo" priority={4}>
          <ToolbarButton label="Negrito" shortcut="Ctrl+B" icon={<Bold />} onClick={() => cercar(marcas.negrito!)} />
          <ToolbarButton label="Itálico" shortcut="Ctrl+I" icon={<Italic />} onClick={() => cercar(marcas.italico!)} />
          <ToolbarButton label="Código" icon={<Code />} onClick={() => cercar(marcas.codigo!)} />
        </ToolbarGroup>
        <ToolbarSeparator />
        <ToolbarGroup label="Blocos" priority={1}>
          <ToolbarButton label="Lista" icon={<List />} onClick={() => linha("- ")} />
          <ToolbarButton label="Lista numerada" icon={<ListOrdered />} onClick={() => linha("1. ")} />
          <ToolbarButton label="Citação" icon={<Quote />} onClick={() => linha("> ")} />
        </ToolbarGroup>
        <ToolbarSeparator />
        <ToolbarGroup label="Inserir e buscar" priority={3}>
          <ToolbarPanel value="link" label="Link" icon={<Link />}>
            <input type="text" inputMode="url" aria-label="Endereço do link" placeholder="exemplo.com.br" value={link} onChange={e => setLink(e.target.value)} />
            <Button size="sm" disabled={!link} onClick={() => { cercar("[", `](https://${link.replace(/^https?:\/\//, "")})`); setLink(""); }}>Aplicar</Button>
          </ToolbarPanel>
          <ToolbarPanel value="buscar" label="Buscar" shortcut="Ctrl+F" icon={<Search />}>
            <input type="text" aria-label="Buscar no texto" placeholder="Buscar" value={termo} onChange={e => { setTermo(e.target.value); setVez(0); }} onKeyDown={e => { if (e.key === "Enter") irPara(vez + (e.shiftKey ? -1 : 1)); }} />
            <span role="status" style={{ minWidth: 52, textAlign: "center", color: "var(--g-muted)", fontVariantNumeric: "tabular-nums" }}>{achados.length ? `${vez + 1} de ${achados.length}` : "nenhum"}</span>
            <ToolbarButton label="Anterior" icon={<ChevronUp />} disabled={!achados.length} onClick={() => irPara(vez - 1)} />
            <ToolbarButton label="Próximo" icon={<ChevronDown />} disabled={!achados.length} onClick={() => irPara(vez + 1)} />
          </ToolbarPanel>
        </ToolbarGroup>
        <ToolbarSeparator />
        <ToolbarGroup label="Leitura">
          <ToggleGroup label="Tamanho da letra" value={letra} onValueChange={setLetra}>
            <ToggleGroupItem value="15" label="Letra normal"><ALargeSmall /></ToggleGroupItem>
            <ToggleGroupItem value="18" label="Letra grande"><AArrowUp /></ToggleGroupItem>
          </ToggleGroup>
        </ToolbarGroup>
      </Toolbar>
      <textarea
        ref={campo} aria-label="Texto da visita" value={texto} onChange={e => escrever(e.target.value)}
        style={{ display: "block", boxSizing: "border-box", width: "100%", height: 250, padding: 20, border: 0, outline: "none", resize: "none", background: "none", color: "var(--g-text)", font: `400 ${letra}px/1.6 var(--g-font)` }}
      />
    </div>
  );
}
