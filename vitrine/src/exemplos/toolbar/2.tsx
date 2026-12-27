// Quadro: barra de vidro embaixo, que vira a ferramenta escolhida
import { Button, Toolbar, ToolbarButton, ToolbarGroup, ToolbarPanel, ToolbarSeparator } from "pingaui";
import { AlignCenter, AlignLeft, Check, Hand, MessageSquare, Minus, MousePointer2, Palette, Plus, Redo2, Square, StickyNote, Type, Undo2 } from "lucide-react";
import { useState, type CSSProperties } from "react";

const cores = [{ nome: "Azul", cor: "var(--pinga-tone-sky)" }, { nome: "Verde", cor: "var(--pinga-tone-teal)" }, { nome: "Âmbar", cor: "var(--pinga-tone-amber)" }, { nome: "Rosa", cor: "var(--pinga-tone-rose)" }];
const notas = [
  { titulo: "Pedido chega", texto: "Pelo site ou pelo balcão", x: "8%", y: 36 },
  { titulo: "Conferir estoque", texto: "Falta farinha às segundas", x: "46%", y: 104 },
  { titulo: "Separar entrega", texto: "Até as 10 h", x: "18%", y: 212 },
  { titulo: "Avisar cliente", texto: "Mensagem com o horário", x: "54%", y: 268 },
];
const caixa: CSSProperties = { position: "absolute", width: "min(38%, 210px)", boxSizing: "border-box", padding: 14, border: "1px solid var(--g-border)", borderRadius: "var(--g-radius)", background: "var(--g-surface)", lineHeight: 1.4 };

export default function Exemplo() {
  const [modo, setModo] = useState("selecionar"), [nota, setNota] = useState(1), [painel, setPainel] = useState<string | null>(null);
  const [estilo, setEstilo] = useState({ tamanho: 15, centro: false, cor: 0 });
  const [comentario, setComentario] = useState(""), [comentarios, setComentarios] = useState<string[]>([]);
  const ferramenta = (valor: string) => ({ pressed: modo === valor, onClick: () => setModo(valor) });

  return (
    <div style={{ position: "relative", width: "100%", maxWidth: 860, height: 420, overflow: "hidden", border: "1px solid var(--g-border)", borderRadius: "var(--g-radius-panel)", background: "var(--g-bg)", color: "var(--g-text)", font: "400 13px/1.4 var(--g-font)" }}>
      {notas.map((n, i) => (
        <button key={n.titulo} type="button" aria-pressed={i === nota} onClick={() => setNota(i)} style={{ ...caixa, left: n.x, top: n.y, textAlign: i === nota && estilo.centro ? "center" : "left", color: "inherit", font: "inherit", cursor: "pointer", outline: i === nota ? "2px solid var(--g-accent)" : undefined }}>
          <strong style={i === nota ? { fontSize: estilo.tamanho, color: cores[estilo.cor]!.cor } : { fontSize: 14 }}>{n.titulo}</strong>
          <br /><span style={{ color: "var(--g-muted)" }}>{i === nota && comentarios.length ? comentarios.at(-1) : n.texto}</span>
        </button>
      ))}
      <Toolbar label="Ferramentas do quadro" floating placement="bottom" activePanel={painel} onActivePanelChange={setPainel}>
        <ToolbarGroup label="Navegar" priority={3}>
          <ToolbarButton label="Selecionar" shortcut="V" icon={<MousePointer2 />} {...ferramenta("selecionar")} />
          <ToolbarButton label="Mover o quadro" shortcut="H" icon={<Hand />} {...ferramenta("mover")} />
        </ToolbarGroup>
        <ToolbarSeparator />
        <ToolbarGroup label="Criar" priority={1}>
          <ToolbarButton label="Nota" shortcut="N" icon={<StickyNote />} {...ferramenta("nota")} />
          <ToolbarButton label="Forma" shortcut="F" icon={<Square />} {...ferramenta("forma")} />
        </ToolbarGroup>
        <ToolbarSeparator />
        <ToolbarGroup label="Na nota escolhida" priority={4}>
          <ToolbarPanel value="texto" label="Texto" icon={<Type />}>
            <ToolbarSeparator />
            <ToolbarButton label="Menor" icon={<Minus />} disabled={estilo.tamanho <= 12} onClick={() => setEstilo({ ...estilo, tamanho: estilo.tamanho - 1 })} />
            <span style={{ minWidth: 28, textAlign: "center", fontVariantNumeric: "tabular-nums" }}>{estilo.tamanho}</span>
            <ToolbarButton label="Maior" icon={<Plus />} disabled={estilo.tamanho >= 22} onClick={() => setEstilo({ ...estilo, tamanho: estilo.tamanho + 1 })} />
            <ToolbarSeparator />
            <ToolbarButton label="À esquerda" icon={<AlignLeft />} pressed={!estilo.centro} onClick={() => setEstilo({ ...estilo, centro: false })} />
            <ToolbarButton label="Ao centro" icon={<AlignCenter />} pressed={estilo.centro} onClick={() => setEstilo({ ...estilo, centro: true })} />
            <ToolbarSeparator />
            <ToolbarPanel value="cor" label="Cor do texto" icon={<Palette />}>
              {cores.map((c, i) => (
                <ToolbarButton key={c.nome} label={c.nome} pressed={estilo.cor === i} onClick={() => setEstilo({ ...estilo, cor: i })}>
                  <span style={{ display: "grid", placeItems: "center", width: 20, height: 20, borderRadius: "50%", background: c.cor, color: "var(--g-bg)" }}>{estilo.cor === i ? <Check style={{ width: 14, height: 14 }} strokeWidth={3} /> : null}</span>
                </ToolbarButton>
              ))}
            </ToolbarPanel>
          </ToolbarPanel>
          <ToolbarPanel value="comentar" label="Comentar" shortcut="C" icon={<MessageSquare />}>
            <input type="text" aria-label={`Comentário em ${notas[nota]!.titulo}`} placeholder={`Comentar em ${notas[nota]!.titulo}`} value={comentario} onChange={e => setComentario(e.target.value)} />
            <Button size="sm" disabled={!comentario.trim()} onClick={() => { setComentarios([...comentarios, comentario]); setComentario(""); setPainel(null); }}>Comentar</Button>
          </ToolbarPanel>
        </ToolbarGroup>
        <ToolbarSeparator />
        <ToolbarGroup label="Histórico">
          <ToolbarButton label="Desfazer" shortcut="Ctrl+Z" icon={<Undo2 />} disabled={!comentarios.length} onClick={() => setComentarios(comentarios.slice(0, -1))} />
          <ToolbarButton label="Refazer" shortcut="Ctrl+Y" icon={<Redo2 />} disabled />
        </ToolbarGroup>
      </Toolbar>
    </div>
  );
}
