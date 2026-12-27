# Spinner

Indicador de espera sem duração conhecida.

<!-- busca: carregando, loading, espera, girando -->
<!-- grupo: Retorno -->

## Quando usar
- Uma espera curta, de até uns 5 segundos, em um lugar pequeno: um campo, uma linha, um canto do painel.

## Quando não usar
- Em um botão: use `loading` do [Button](button.md) ou o [ActionButton](action-button.md).
- O formato do conteúdo já é conhecido: use [Skeleton](skeleton.md).
- Dá para dizer quanto falta: use [Progress](progress.md).

## Uso
```tsx
import { Spinner } from "pingaui";

<Spinner label="Carregando clientes" />
```

A cor é a do texto em volta. Se já há um texto visível dizendo o que acontece, deixe sem `label`, para não repetir.

## Propriedades
Aceita também os atributos de `<span>`, menos `children`.

| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | 14, 18 e 28 px |
| `label` | `string` | – | o que o leitor de tela ouve; sem ele, é só decoração |

## Estados
| Estado | O que acontece |
|---|---|
| com `label` | é uma região `role="status"`, com o texto oculto |
| sem `label` | `aria-hidden`: vários na tela não falam nada |
| movimento reduzido | gira bem mais devagar, porque ainda precisa dizer que há espera |

## Acessibilidade
- Uma região de situação só é anunciada com certeza se já estava na página. Quando o aviso importa, mantenha uma região da tela e troque o texto dela.
