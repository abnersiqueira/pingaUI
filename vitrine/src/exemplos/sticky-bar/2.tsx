// Rodapé que diz se o que foi digitado está salvo
import { Button, Input, StickyBar, Textarea, type StickyBarStatus } from "pingaui";
import { useEffect, useState } from "react";

const campos = ["Nome da empresa", "Site", "Telefone", "Rua", "Bairro", "Cidade"];

export default function Exemplo() {
  const [status, setStatus] = useState<StickyBarStatus | null>(null);
  const salvando = status?.tone === "busy";
  useEffect(() => {
    if (!salvando) return;
    const id = setTimeout(() => setStatus({ tone: "success" }), 1800);
    return () => clearTimeout(id);
  }, [salvando]);
  const mudou = () => setStatus({ tone: "warning" });
  return (
    <form onSubmit={e => { e.preventDefault(); setStatus({ tone: "busy" }); }} style={{ width: "100%", maxWidth: 560, height: 420, overflow: "auto", border: "1px solid var(--g-border)", borderRadius: "var(--g-radius-panel)", background: "var(--g-surface)" }}>
      <div style={{ display: "grid", gap: 16, padding: 20 }}>
        {campos.map(nome => <Input key={nome} label={nome} onChange={mudou} />)}
        <Textarea label="Observações" onChange={mudou} />
      </div>
      <StickyBar as="footer" side="bottom" status={status} title="Dados da empresa" end={<Button size="sm" type="submit" loading={salvando} disabled={!status || status.tone === "success"}>Salvar</Button>} />
    </form>
  );
}
