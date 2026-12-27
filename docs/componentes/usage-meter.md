# UsageMeter

Uso de um limite, dividido por categoria.

<!-- busca: limite, consumo, plano -->
<!-- grupo: Retorno -->

## Uso
```tsx
import { UsageMeter } from "pingaui";

export default () => <UsageMeter label="Armazenamento" unit="GB" limit={50} segments={[{ id: "midia", label: "Mídia", value: 21.4 }, { id: "docs", label: "Documentos", value: 9.2 }]} />;
```

O resumo muda de texto e de desenho conforme o uso: o que falta, "Quase cheio" a partir de `warnAt`, e quanto passou do limite, com a parte de cima riscada.

## Propriedades
### UsageMeterSegment
| Propriedade | Tipo | Padrão |
|---|---|---|
| `id` | `string` | obrigatória |
| `label` | `string` | obrigatória |
| `value` | `number` | obrigatória |

### UsageMeterProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `label` | `string` | obrigatória |
| `segments` | `UsageMeterSegment[]` | obrigatória |
| `limit` | `number` | obrigatória |
| `unit` | `string` | `""` |
| `decimals` | `number` | `1` |
| `freeLabel` | `string` | `"Livre"` |
| `overLabel` | `string` | `"Acima do limite"` |
| `warnAt` | `number` | `0.9` |
