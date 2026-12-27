# Badge

Etiqueta de situação ou categoria.

<!-- busca: etiqueta, situação, status, tag -->
<!-- grupo: Dados -->

## Quando usar
- Situação de um registro: aberta, paga, em atraso.
- Categoria ou marcação em lista, tabela e cabeçalho.

## Quando não usar
- Ação: use [Button](button.md).
- Escolha entre opções: use [ChipGroup](chip-group.md).
- Aviso que a pessoa precisa ler: use [Alert](alert.md).

## Uso
```tsx
import { Badge } from "pingaui";

<Badge tone="success">Ativo</Badge>
<Badge tone="warning" dot>Pendente</Badge>
```

O tom (`tone`) diz a situação; a cor (`color`) separa categorias e vence o tom. O texto precisa bastar sozinho, porque a cor só reforça.

Com `dot`, cada tom tem uma forma, que se reconhece em cinza: `neutral` vazada, `info` cheia, `warning` meia, `success` visto e `danger` losango. Categorias usam a forma cheia. O canto acompanha a forma do tema; `pill` deixa as pontas redondas.

## Estados
| Estado | O que acontece |
|---|---|
| texto, ícone ou tom muda | um dá lugar ao outro, e a largura acompanha |
| texto maior que o espaço | quebra entre palavras |
| em linha de tabela | fica em uma linha, corta com reticências, mostra o texto inteiro sob o mouse, e a largura muda na hora |
| `onRemove` | botão de remover no fim |

## Acessibilidade
- A mudança não é anunciada sozinha. Se a pessoa precisa saber, avise com `toast` ou uma região `role="status"`.
- O botão de remover se chama "Remover" e o texto; se o conteúdo não é texto, passe `removeLabel`.
- Com "reduzir movimento", a troca é seca.

## Propriedades
### BadgeProps
Aceita também as de `HTMLAttributes<HTMLSpanElement>`.

| Propriedade | Tipo | Padrão |
|---|---|---|
| `tone` | `BadgeTone` | `"neutral"` |
| `size` | `BadgeSize` | `"md"` |
| `icon` | `ReactNode` | – |
| `dot` | `boolean` | `false` |
| `color` | `BadgeColor` | – |
| `variant` | `BadgeVariant` | – |
| `onRemove` | `() => void` | – |
| `removeLabel` | `string` | – |
| `outline` | `boolean` | `false` |
| `pill` | `boolean` | `false` |
