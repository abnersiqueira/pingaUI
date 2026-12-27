# ExpandableText

Texto cortado em algumas linhas, com ler mais.

<!-- busca: ler mais, cortar -->
<!-- grupo: Estrutura -->

## Uso
```tsx
import { ExpandableText } from "pingaui";

export default () => <ExpandableText lines={2} style={{ maxWidth: 360 }}>O cliente pediu a troca do plano no início do mês. A equipe conferiu o contrato, ajustou o valor e enviou a nova proposta. Falta só a confirmação por escrito para concluir a mudança.</ExpandableText>;
```

## Propriedades
### ExpandableTextProps
Aceita também as de `Omit<HTMLAttributes<HTMLDivElement>, "children">`.

| Propriedade | Tipo | Padrão |
|---|---|---|
| `children` | `ReactNode` | obrigatória |
| `lines` | `number` | `3` |
| `expanded` | `boolean` | – |
| `defaultExpanded` | `boolean` | `false` |
| `onExpandedChange` | `(expanded: boolean) => void` | – |
| `moreLabel` | `string` | `"Ler mais"` |
| `lessLabel` | `string` | `"Mostrar menos"` |
