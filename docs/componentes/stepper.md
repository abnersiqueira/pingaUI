# Stepper

Etapas de um processo e onde a pessoa está.

<!-- busca: etapas, passos -->
<!-- grupo: Retorno -->

## Uso
```tsx
import { Stepper } from "pingaui";

export default () => <Stepper current={1} steps={[{ id: "1", label: "Dados" }, { id: "2", label: "Canais" }, { id: "3", label: "Equipe" }]} />;
```

## Propriedades
### StepperStep
| Propriedade | Tipo | Padrão |
|---|---|---|
| `id` | `string` | obrigatória |
| `label` | `string` | obrigatória |
| `description` | `string` | – |
| `error` | `string` | – |

### StepperProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `steps` | `StepperStep[]` | obrigatória |
| `current` | `number` | obrigatória |
| `orientation` | `StepperOrientation` | `"horizontal"` |
| `onStepSelect` | `(index: number) => void` | – |
| `details` | `"all" \| "current"` | `"all"` |
| `compact` | `boolean` | `false` |
| `label` | `string` | `"Progresso"` |
| `completeLabel` | `string` | `"Todas as etapas concluídas"` |
| `className` | `string` | – |
