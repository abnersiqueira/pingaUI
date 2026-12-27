# Separator

Linha fina que separa conteúdos, com ou sem texto no meio.

<!-- busca: divisória, divisor, linha, divider, hr -->
<!-- grupo: Estrutura -->

## Quando usar
- Dois blocos vizinhos que só o espaço não separa bem.
- Duas saídas para a mesma coisa, com um "ou" no meio.

## Quando não usar
- Entre todos os itens de uma lista: use `divided` do [ItemGroup](item.md).
- O espaço ou um título já separa.

## Uso
```tsx
import { Separator } from "pingaui";

<Separator />
<Separator>ou</Separator>
<Separator orientation="vertical" />
```

Na vertical, a linha acompanha a altura da fileira flex em que está.

## Propriedades
Aceita também os atributos de `<div>`.

| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `orientation` | `"horizontal" \| "vertical"` | `"horizontal"` | direção da linha |
| `decorative` | `boolean` | `true` | `false` quando a divisão importa para quem ouve a página |
| `children` | `ReactNode` | – | texto no meio, só na horizontal |

## Acessibilidade
- Por padrão é decoração, com `aria-hidden`. Com `decorative={false}`, usa `role="separator"`.
- O texto do meio é sempre lido, e aí a linha não tem papel próprio.
