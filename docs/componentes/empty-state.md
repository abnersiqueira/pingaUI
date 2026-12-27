# EmptyState

Tela sem dados, com o próximo passo.

<!-- busca: vazio, sem dados, nenhum resultado -->
<!-- grupo: Retorno -->

## Quando usar
- Lista, tabela ou busca sem nada para mostrar.
- Primeiro uso de uma área, com a ação para começar.

## Quando não usar
- Falha: diga o que houve e ofereça "Tentar de novo".
- Espera: use [Skeleton](skeleton.md).

## Uso
```tsx
import { Button, EmptyState } from "pingaui";

<EmptyState
  title="Nenhum cliente ainda"
  description="Cadastre o primeiro ou importe uma planilha."
  action={<Button>Novo cliente</Button>}
/>
```

Funciona no `emptyMessage` da [DataTable](data-table.md). Diferencie "ainda não há nada" de "o filtro não achou": o próximo passo é outro.

## Estados
| Estado | O que acontece |
|---|---|
| título, descrição ou ícone muda | um dá lugar ao outro, e a altura acompanha. Uma `description` que não é só texto muda sem animar |
| a ação muda depois do clique | o segundo clique de um duplo clique não aciona a nova |

## Acessibilidade
- `headingLevel` (2 a 4) mantém a ordem dos títulos da página.
- `label` dá nome à região.
- Se a ação em foco some, o foco vai para a região.

## Propriedades
### EmptyStateProps
Aceita também as de `Omit<HTMLAttributes<HTMLElement>, "title">`.

| Propriedade | Tipo | Padrão |
|---|---|---|
| `title` | `string` | obrigatória |
| `description` | `ReactNode` | – |
| `action` | `ReactNode` | – |
| `icon` | `ReactNode` | – |
| `headingLevel` | `2 \| 3 \| 4` | `3` |
| `label` | `string` | – |
