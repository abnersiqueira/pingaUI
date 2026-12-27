# ConfirmMorph

Pede confirmação no lugar do botão, com desfazer.

<!-- busca: confirmar, excluir, desfazer -->
<!-- grupo: Ações -->

## Uso
```tsx
import { ConfirmMorph } from "pingaui";

export default () => <ConfirmMorph label="Excluir cliente" prompt="Excluir mesmo?" onConfirm={() => new Promise(r => setTimeout(r, 900))} onUndo={() => new Promise(r => setTimeout(r, 600))} />;
```

## Propriedades
### ConfirmMorphProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `label` | `ReactNode` | obrigatória |
| `icon` | `ReactNode` | – |
| `prompt` | `ReactNode` | `"Tem certeza?"` |
| `confirmLabel` | `string` | `"Excluir"` |
| `cancelLabel` | `string` | `"Cancelar"` |
| `pendingLabel` | `string` | `"Excluindo"` |
| `doneLabel` | `string` | `"Excluído"` |
| `errorLabel` | `string` | `"Não foi possível concluir"` |
| `retryLabel` | `string` | `"Tentar de novo"` |
| `undoLabel` | `string` | `"Desfazer"` |
| `undoingLabel` | `string` | `"Restaurando"` |
| `tone` | `"danger" \| "neutral"` | `"danger"` |
| `confirmMode` | `ConfirmMorphMode` | `"press"` |
| `holdDuration` | `number` | `1000` |
| `countdown` | `number` | `3` |
| `countdownLabel` | `string` | – |
| `onConfirm` | `() => void \| Promise<unknown>` | – |
| `onUndo` | `() => void \| Promise<unknown>` | – |
| `onCancel` | `() => void` | – |
| `state` | `ConfirmMorphState` | – |
| `defaultState` | `ConfirmMorphState` | `"idle"` |
| `onStateChange` | `(state: ConfirmMorphState) => void` | – |
| `confirmTimeout` | `number` | `6000` |
| `resultTimeout` | `number` | `5000` |
| `cancelOnOutsidePress` | `boolean` | `true` |
| `disabled` | `boolean` | `false` |
| `className` | `string` | – |
| `ref` | `Ref<HTMLDivElement>` | – |
