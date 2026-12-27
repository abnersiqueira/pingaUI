// No cabeçalho: mudar em dois toques, sem sair da conversa
import { Avatar, Badge, Button, ControlChoice, ControlPanel, ControlRange, ControlSection, ControlToggle, PingaTheme, type Theme } from "pingaui";
import { AtSign, BellRing, Headset, Moon, Rows3, SlidersHorizontal, SunMoon, Volume2 } from "lucide-react";
import { useState } from "react";

const conversas = [
  ["Marina Duarte", "Consegue adiantar a entrega para sexta?", "09:42", 2], ["Oficina Boa Rota", "Nota recebida, obrigado.", "09:31", 0], ["Joel Prates", "O cupom não entrou no carrinho.", "09:18", 1],
  ["Padaria Aurora", "Pode ser às 14h, então.", "08:57", 0], ["Lívia Sampaio", "Quero trocar o tamanho do pedido 1042.", "08:40", 3], ["Studio Vertente", "Mandei as fotos por e-mail.", "ontem", 0], ["Caio Menezes", "Qual o prazo para o interior?", "ontem", 0],
] as const;
const contas = [{ value: "suporte", label: "Suporte", description: "(11) 4000-0001" }, { value: "vendas", label: "Vendas", description: "(11) 4000-0002" }, { value: "cobranca", label: "Cobrança", description: "cobranca@loja.example" }];
/** No lugar do servidor da empresa. */
const salvar = (ms = 700) => new Promise<void>(ok => { setTimeout(ok, ms); });

export default function Exemplo() {
  const [disponivel, setDisponivel] = useState(true), [som, setSom] = useState(true), [volume, setVolume] = useState(60);
  const [linhas, setLinhas] = useState("folgadas"), [tema, setTema] = useState("dark"), [conta, setConta] = useState("suporte"), [noite, setNoite] = useState(false), [horario, setHorario] = useState("22");
  return (
    <PingaTheme theme={tema as Theme}>
      <div style={{ width: "100%", maxWidth: 760, height: 520, overflow: "hidden", border: "1px solid var(--g-border)", borderRadius: "var(--g-radius-panel)", background: "var(--g-surface)", color: "var(--g-text)", font: "400 14px/1.45 var(--g-font)" }}>
        <header style={{ display: "flex", alignItems: "center", gap: 10, height: 56, padding: "0 12px 0 16px", borderBottom: "1px solid var(--g-border)" }}>
          <strong style={{ fontWeight: 600 }}>Conversas</strong>
          <Badge tone={disponivel ? "success" : "neutral"}>{disponivel ? "Disponível" : "Em pausa"}</Badge>
          <span style={{ flex: 1 }} />
          <ControlPanel label="Ajustes rápidos" trigger={<Button variant="ghost" iconOnly aria-label="Ajustes rápidos"><SlidersHorizontal size={18} aria-hidden="true" /></Button>}>
            <ControlToggle icon={<Headset />} label="Disponível para atender" checked={disponivel} valueText={disponivel ? "Recebendo conversas novas" : "Nenhuma conversa nova"} onCheckedChange={async v => { await salvar(); setDisponivel(v); }} />
            <ControlToggle icon={<BellRing />} label="Som de aviso" checked={som} onCheckedChange={setSom} />
            <ControlRange icon={<Volume2 />} label="Volume" value={volume} step={5} format={v => `${v}%`} onValueCommit={setVolume} />
            <ControlChoice icon={<Rows3 />} label="Linhas" value={linhas} onValueChange={setLinhas} options={[{ value: "folgadas", label: "Folgadas" }, { value: "juntas", label: "Juntas" }]} />
            <ControlChoice icon={<SunMoon />} label="Tema" value={tema} onValueChange={setTema} options={[{ value: "light", label: "Claro" }, { value: "dark", label: "Escuro" }]} />
            <ControlSection value="conta" icon={<AtSign />} label="Conta de envio" valueText={contas.find(c => c.value === conta)!.label}>
              <ControlChoice list label="Conta de envio" options={contas} value={conta} onValueChange={async v => { await salvar(); setConta(v); }} />
            </ControlSection>
            <ControlSection value="noite" icon={<Moon />} label="Modo noturno" valueText={noite ? `Das ${horario}:00 às 7:00` : "Desligado"} checked={noite} onCheckedChange={setNoite}>
              <ControlChoice label="Começa às" value={horario} onValueChange={setHorario} options={[{ value: "20", label: "20:00" }, { value: "22", label: "22:00" }]} />
              <ControlToggle label="Silenciar avisos" checked={!som} onCheckedChange={v => setSom(!v)} />
            </ControlSection>
          </ControlPanel>
        </header>
        <ul style={{ margin: 0, padding: 0, listStyle: "none" }}>
          {conversas.map(([nome, texto, hora, novas]) => (
            <li key={nome} style={{ display: "flex", alignItems: "center", gap: 12, height: linhas === "juntas" ? 48 : 66, padding: "0 16px", borderBottom: "1px solid var(--g-border)" }}>
              <Avatar name={nome} size="sm" />
              <span style={{ flex: 1, minWidth: 0 }}><strong style={{ display: "block", fontWeight: 600 }}>{nome}</strong><span style={{ display: "block", overflow: "hidden", color: "var(--g-muted)", fontSize: 13, textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{texto}</span></span>
              <span style={{ color: "var(--g-muted)", fontSize: 12, textAlign: "end", fontVariantNumeric: "tabular-nums" }}>{hora}<span style={{ display: "block", color: "var(--g-accent)", fontWeight: 600 }}>{novas ? `${novas} ${novas > 1 ? "novas" : "nova"}` : ""}</span></span>
            </li>
          ))}
        </ul>
      </div>
    </PingaTheme>
  );
}
