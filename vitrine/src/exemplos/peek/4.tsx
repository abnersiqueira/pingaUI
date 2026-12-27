// Outra marca e outra forma, numa tabela com seleção
import { DataTable, PingaTheme, Peek, type Column } from "pingaui";
import { useRef, useState, type CSSProperties } from "react";

interface Ordem { id: string; servico: string; local: string; quem: string }
const servicos = ["Troca de filtro", "Vazamento no cavalete", "Vistoria anual", "Bomba sem partida", "Quadro com ruído", "Lâmpadas da garagem"];
const passos = [["Isolar o registro", true], ["Fotografar o estado atual", true], ["Trocar a peça", false], ["Testar por 10 minutos", false]] as const;
const ordens: Ordem[] = servicos.map((servico, i) => ({ id: `OS-${310 + i}`, servico, local: ["Bloco A", "Bloco C", "Portaria"][i % 3]!, quem: ["Rita", "Jonas"][i % 2]! }));
const colunas: Column<Ordem>[] = [{ key: "id", header: "Ordem", width: 96 }, { key: "servico", header: "Serviço" }, { key: "local", header: "Local", width: 110 }];
const id = (o: Ordem) => o.id;

export default function Exemplo() {
  const caixa = useRef<HTMLDivElement>(null), [ids, setIds] = useState(["OS-311"]);
  return (
    <PingaTheme accent="coral" shape="square">
      <div style={{ width: "100%" }}>
        <div ref={caixa} style={{ "--g-peek-light": "color-mix(in oklab, var(--g-accent) 26%, transparent)" } as CSSProperties}><DataTable label="Ordens de serviço" columns={colunas} rows={ordens} getRowId={id} height={320} selectable selectedIds={ids} onSelectedIdsChange={setIds} /></div>
        <p style={{ margin: "12px 0 0", color: "var(--g-muted)", fontSize: 13 }}>Aqui o Espaço já marca a linha, e a prévia abre com a tecla P.</p>
      </div>
      <Peek
        container={caixa} shortcut="p" title={i => ordens.find(o => o.id === i)?.servico} onOpen={() => {}}
        labels={{ open: "Ver ordem", position: (n, total) => `${n}/${total}` }}
        style={{ "--g-peek-width": "340px", "--g-peek-height": "50dvh" } as CSSProperties}
        classNames={{ title: "titulo-da-ordem" }}
      >
        {i => (
          <ul style={{ display: "grid", gap: 10, margin: 0, padding: 0, listStyle: "none" }}>
            {passos.map(([passo, feito]) => <li key={passo} style={{ color: feito ? "var(--g-muted)" : undefined }}>{feito ? "Feito: " : "A fazer: "}{passo.toLowerCase()}</li>)}
            <li style={{ paddingTop: 10, borderTop: "1px solid var(--g-border)" }}>{ordens.find(o => o.id === i)?.quem} está com esta ordem.</li>
          </ul>
        )}
      </Peek>
    </PingaTheme>
  );
}
