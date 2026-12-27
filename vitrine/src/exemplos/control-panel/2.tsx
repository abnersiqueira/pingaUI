// Todos os estados
import { Button, ControlChoice, ControlPanel, ControlRange, ControlSection, ControlToggle } from "pingaui";
import { useEffect, useRef, useState, type ReactNode } from "react";

const nada = () => {}, temas = [{ value: "claro", label: "Claro" }, { value: "escuro", label: "Escuro" }];
const nunca = () => new Promise<void>(nada), recusa = (motivo: string) => () => Promise.reject(new Error(motivo));
const Caso = ({ nome, children }: { nome: string; children: ReactNode }) => <div style={{ display: "grid", alignContent: "start", gap: 8, minWidth: 0 }}><span style={{ color: "var(--g-muted)", font: "400 13px/1.4 var(--g-font)" }}>{nome}</span>{children}</div>;

/** Aciona os controles sozinho, para o estado ficar à vista. */
function Acionado({ children }: { children: ReactNode }) {
  const no = useRef<HTMLDivElement>(null);
  useEffect(() => { no.current!.querySelectorAll<HTMLElement>("[role=switch], [aria-pressed=false]").forEach(b => b.click()); }, []);
  return <div ref={no}>{children}</div>;
}

export default function Exemplo() {
  const [falhar, setFalhar] = useState(true), [avisos, setAvisos] = useState(false);
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 300px), 1fr))", gap: 28, width: "100%", maxWidth: 720 }}>
      <Caso nome="Ligado, desligado, faixa, escolha e seção">
        <ControlPanel label="Comuns">
          <ControlToggle label="Som de aviso" checked onCheckedChange={nada} />
          <ControlToggle label="Vibrar" checked={false} onCheckedChange={nada} />
          <ControlRange label="Volume" value={60} format={v => `${v}%`} />
          <ControlChoice label="Tema" value="claro" options={temas} onValueChange={nada} />
          <ControlSection value="conta" label="Conta de envio" valueText="Suporte">Conteúdo</ControlSection>
          <ControlSection value="noite" label="Modo noturno" valueText="Das 22:00 às 7:00" checked onCheckedChange={nada}>Conteúdo</ControlSection>
        </ControlPanel>
      </Caso>
      <Caso nome="Bloqueado por política">
        <ControlPanel label="Bloqueados">
          <ControlToggle label="Gravar chamadas" checked lockedReason="Definido pela empresa" onCheckedChange={nada} />
          <ControlRange label="Volume" value={40} lockedReason="Definido pela central" />
          <ControlChoice label="Tema" value="escuro" options={temas} lockedReason="Definido pela marca" onValueChange={nada} />
          <ControlSection value="noite" label="Modo noturno" lockedReason="Só o administrador muda" checked={false} onCheckedChange={nada}>Conteúdo</ControlSection>
        </ControlPanel>
      </Caso>
      <Caso nome="Aplicando">
        <Acionado>
          <ControlPanel label="Aplicando">
            <ControlToggle label="Disponível para atender" checked={false} onCheckedChange={nunca} />
            <ControlChoice label="Tema" value="claro" options={temas} onValueChange={nunca} />
          </ControlPanel>
        </Acionado>
      </Caso>
      <Caso nome="Falhou e voltou ao valor">
        <Acionado>
          <ControlPanel label="Falhas">
            <ControlToggle label="Disponível para atender" checked={false} onCheckedChange={recusa("Seu turno começa às 8:00.")} />
            <ControlChoice label="Tema" value="claro" options={temas} onValueChange={recusa("Sem conexão.")} />
          </ControlPanel>
        </Acionado>
      </Caso>
      <Caso nome="Misto">
        <ControlPanel label="Mistos">
          <ControlToggle label="Avisos das filas" checked={avisos} mixed={!avisos} valueText={avisos ? undefined : "Misto: 2 de 5 filas"} onCheckedChange={setAvisos} />
          <ControlRange label="Volume" value={50} mixed />
          <ControlChoice label="Tema" value="claro" mixed options={temas} onValueChange={nada} />
        </ControlPanel>
      </Caso>
      <Caso nome="Seção aberta">
        <ControlPanel label="Com seção" defaultSection="conta">
          <ControlSection value="conta" label="Conta de envio">
            <ControlChoice list label="Conta de envio" value="vendas" onValueChange={nada} options={[{ value: "suporte", label: "Suporte", description: "(11) 4000-0001" }, { value: "vendas", label: "Vendas", description: "(11) 4000-0002" }]} />
          </ControlSection>
        </ControlPanel>
      </Caso>
      <Caso nome="Sua vez: o servidor aceita ou recusa">
        <Tentar falhar={falhar} />
        <div><Button size="sm" variant="secondary" onClick={() => setFalhar(!falhar)}>{falhar ? "Fazer o servidor aceitar" : "Fazer o servidor recusar"}</Button></div>
      </Caso>
    </div>
  );
}
function Tentar({ falhar }: { falhar: boolean }) {
  const [ligado, setLigado] = useState(false), [limite, setLimite] = useState(4);
  const servidor = () => new Promise<void>((ok, erro) => { setTimeout(() => (falhar ? erro(new Error("O servidor recusou.")) : ok()), 900); });
  return (
    <ControlPanel label="Experimente">
      <ControlToggle label="Encaixar urgentes" checked={ligado} onCheckedChange={async v => { await servidor(); setLigado(v); }} />
      <ControlRange label="Conversas por vez" value={limite} min={1} max={10} onValueCommit={async v => { await servidor(); setLimite(v); }} />
    </ControlPanel>
  );
}
