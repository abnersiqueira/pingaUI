# OnboardingChecklist

Lista de primeiros passos, com progresso.

<!-- busca: primeiros passos, configuração -->
<!-- grupo: Retorno -->

## Uso
```tsx
import { OnboardingChecklist } from "pingaui";

export default () => <OnboardingChecklist title="Primeiros passos" defaultCompleted={["conta"]} steps={[{ id: "conta", title: "Criar a conta" }, { id: "canal", title: "Conectar o WhatsApp", description: "Leva cerca de 2 minutos.", actionLabel: "Conectar" }, { id: "equipe", title: "Convidar a equipe", actionLabel: "Convidar" }]} />;
```

## Propriedades
### OnboardingStep
| Propriedade | Tipo | Padrão |
|---|---|---|
| `id` | `string` | obrigatória |
| `title` | `string` | obrigatória |
| `description` | `string` | – |
| `actionLabel` | `string` | – |
| `onAction` | `() => void \| Promise<void>` | – |

### OnboardingChecklistProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `title` | `string` | obrigatória |
| `doneTitle` | `string` | `"Tudo pronto"` |
| `steps` | `OnboardingStep[]` | obrigatória |
| `defaultCompleted` | `string[]` | `[]` |
| `onCompletedChange` | `(completed: string[]) => void` | – |
| `defaultHidden` | `boolean` | `false` |
| `onHiddenChange` | `(hidden: boolean) => void` | – |
| `className` | `string` | – |
