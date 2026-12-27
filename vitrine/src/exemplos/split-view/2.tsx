// O mesmo componente em três larguras: coluna, gaveta e tela cheia
import { Avatar, Button, Item, ItemGroup, SplitView, Textarea } from "pingaui";
import { useState, type CSSProperties } from "react";

const conversas = [
  { nome: "Ana Souza", texto: "Oi, meu pedido ainda não chegou", hora: "10:42", falas: ["Oi, meu pedido ainda não chegou.", "Era para ontem, e preciso dele na sexta.", "O número é 1042."] },
  { nome: "Bruno Lima", texto: "Pode mandar o boleto?", hora: "10:15", falas: ["Bom dia!", "Pode mandar o boleto deste mês?"] },
  { nome: "Carla Reis", texto: "Obrigada pela ajuda!", hora: "09:58", falas: ["Troquei a senha e funcionou.", "Obrigada pela ajuda!"] },
  { nome: "Davi Prado", texto: "Vocês entregam em Olinda?", hora: "09:31", falas: ["Vocês entregam em Olinda?", "São duas caixas, umas 12 kg no total."] },
  { nome: "Érica Nunes", texto: "A nota veio com o CNPJ antigo", hora: "09:12", falas: ["A nota veio com o CNPJ antigo.", "Dá para emitir outra?"] },
  { nome: "Fábio Telles", texto: "Consigo mudar o endereço?", hora: "08:47", falas: ["Consigo mudar o endereço?", "O pedido saiu hoje cedo."] },
  { nome: "Gabriela Motta", texto: "Fechado, pode seguir", hora: "ontem", falas: ["Fechado, pode seguir."] },
  { nome: "Hugo Paiva", texto: "Vou testar e te aviso", hora: "ontem", falas: ["Vou testar e te aviso."] },
];

function Conversas({ comeca }: { comeca: string }) {
  const [nome, setNome] = useState<string | null>(comeca), atual = conversas.find(c => c.nome === nome);
  return (
    <SplitView
      style={{ height: 460, "--g-split-view-drawer": "280px" } as CSSProperties} breakpoints={{ column: 640, drawer: 380 }} defaultWidth={320} labels={{ list: "Conversas" }}
      open={Boolean(atual)} onOpenChange={() => setNome(null)} inspectorLabel={atual?.nome ?? ""}
      inspector={atual && (
        <div key={atual.nome} style={{ display: "grid", gap: 8 }}>
          {atual.falas.map(f => <p key={f} style={{ justifySelf: "start", margin: 0, padding: "8px 12px", borderRadius: "var(--g-radius)", background: "var(--g-surface-2)" }}>{f}</p>)}
          <div style={{ marginTop: 8 }}><Textarea label="Resposta" rows={3} placeholder={`Escreva para ${atual.nome.split(" ")[0]}`} /></div>
        </div>
      )}
      footer={<Button size="sm">Enviar</Button>}
    >
      <ItemGroup label="Conversas" style={{ padding: 8 }}>
        {conversas.map(c => <Item key={c.nome} title={c.nome} description={c.texto} meta={c.hora} media={<Avatar name={c.nome} aria-hidden="true" />} selected={c.nome === nome} onSelect={() => setNome(c.nome)} />)}
      </ItemGroup>
    </SplitView>
  );
}

export default () => (
  <div style={{ display: "flex", flexWrap: "wrap", gap: 16, width: "100%" }}>
    <div style={{ flex: "1 1 100%", minWidth: 0 }}><Conversas comeca="Ana Souza" /></div>
    <div style={{ flex: "1 1 400px", minWidth: 0 }}><Conversas comeca="Érica Nunes" /></div>
    <div style={{ flex: "0 1 260px", minWidth: 0 }}><Conversas comeca="Davi Prado" /></div>
  </div>
);
