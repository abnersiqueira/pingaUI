# Skeleton

Forma do conteúdo enquanto ele carrega.

<!-- busca: carregando, espera, placeholder -->
<!-- grupo: Retorno -->

## Quando usar
- Primeira carga de um cartão, lista ou texto.
- Troca de registro, quando o conteúdo antigo não vale mais.

## Quando não usar
- Atualizar os mesmos dados: deixe os antigos na tela.
- Tabela ou indicador: [DataTable](data-table.md) e [MetricCard](metric-card.md) já têm a própria espera.
- Ação em um botão: use `loading` no [Button](button.md).

## Uso
```tsx
import { Skeleton } from "pingaui";

<Skeleton loading={carregando} avatar lines={2}>
  <Cliente dados={cliente} />
</Skeleton>
```

Com `loading`, o conteúdo não fica na página. Sem `children`, mostra só a espera.

## Estados
| Estado | O que acontece |
|---|---|
| `loading` | o espaço é reservado na hora; o desenho só aparece depois de 150 ms, para uma resposta rápida não piscar |
| fim da carga | o conteúdo entra, e a altura vai de uma à outra |

## Acessibilidade
- O contêiner leva `aria-busy`, e `label` fica em texto oculto. Ele não é anunciado: dez de uma vez falariam dez vezes. Quem anuncia é a tela, com uma só região `role="status"`, como no exemplo da lista.
- Se o foco estava no conteúdo que saiu, vai para o contêiner.
- Com "reduzir movimento", as linhas ficam paradas.

## Propriedades
### SkeletonProps
| Propriedade | Tipo | Padrão |
|---|---|---|
| `label` | `string` | `"Carregando…"` |
| `lines` | `number` | `3` |
| `avatar` | `boolean` | `false` |
| `className` | `string` | – |
| `children` | `ReactNode` | – |
| `loading` | `boolean` | `true` |
