# ResizablePanels

Painéis com divisória arrastável.

<!-- busca: painel, dividir, redimensionar -->
<!-- grupo: Estrutura -->

## Uso
```tsx
import { ResizablePanel, ResizablePanels } from "pingaui";

export default () => (
  <div style={{ height: 200, width: "100%" }}>
    <ResizablePanels label="Atendimento">
      <ResizablePanel id="lista" label="Conversas" defaultSize={35} minSize={120} collapsible>Conversas</ResizablePanel>
      <ResizablePanel id="conversa" label="Mensagens" defaultSize={65} minSize={160}>Mensagens</ResizablePanel>
    </ResizablePanels>
  </div>
);
```

## Propriedades
### ResizablePanelProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `id` | `string` | obrigatória |
| `label` | `string` | obrigatória |
| `defaultSize` | `number` | obrigatória |
| `minSize` | `number` | – |
| `maxSize` | `number` | – |
| `collapsible` | `boolean` | – |
| `defaultCollapsed` | `boolean` | – |
| `className` | `string` | – |
| `children` | `ReactNode` | – |

### ResizablePanelsProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `label` | `string` | – |
| `children` | `ReactNode` | obrigatória |
| `onLayoutChange` | `(sizes: number[]) => void` | – |
| `className` | `string` | – |
