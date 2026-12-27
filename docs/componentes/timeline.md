# Timeline

Acontecimentos por dia, do mais novo ao mais antigo.

<!-- busca: histórico, eventos -->
<!-- grupo: Dados -->

## Uso
```tsx
import { Timeline } from "pingaui";

const agora = Date.UTC(2026, 11, 23, 15);
export default () => <Timeline label="Histórico" now={agora} timeZone="America/Sao_Paulo" events={[{ id: "1", at: agora - 300_000, actor: "Ana", title: "respondeu ao cliente" }, { id: "2", at: agora - 90_000_000, actor: "Bruno", title: "abriu o chamado", detail: "Cobrança em dobro." }]} />;
```

## Propriedades
### TimelineEvent
| Propriedade | Tipo | Padrão |
|---|---|---|
| `id` | `string` | obrigatória |
| `at` | `string \| number` | obrigatória |
| `actor` | `string` | – |
| `title` | `string` | obrigatória |
| `meta` | `string` | – |
| `detail` | `ReactNode` | – |
| `avatar` | `string` | – |
| `icon` | `ReactNode` | – |
| `tone` | `"neutral" \| "success" \| "danger"` | – |

### TimelineProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `events` | `TimelineEvent[]` | obrigatória |
| `now` | `number` | obrigatória |
| `label` | `string` | obrigatória |
| `timeZone` | `string` | `"UTC"` |
| `locale` | `string` | `"pt-BR"` |
| `maxHeight` | `number \| string` | – |
| `scrollToNew` | `boolean` | `true` |
| `defaultExpanded` | `string[]` | `[]` |
| `headingLevel` | `2 \| 3 \| 4 \| 5 \| 6` | `3` |
| `className` | `string` | – |
