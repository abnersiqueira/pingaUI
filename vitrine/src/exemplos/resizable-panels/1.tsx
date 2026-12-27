// Painéis com divisória arrastável
import { ResizablePanel, ResizablePanels } from "pingaui";

export default () => (
  <div style={{ height: 200, width: "100%" }}>
    <ResizablePanels label="Atendimento">
      <ResizablePanel id="lista" label="Conversas" defaultSize={35} minSize={20} collapsible>Conversas</ResizablePanel>
      <ResizablePanel id="conversa" label="Mensagens" defaultSize={65} minSize={40}>Mensagens</ResizablePanel>
    </ResizablePanels>
  </div>
);
