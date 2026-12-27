# Avatar

Foto ou iniciais de uma pessoa, com presença.

<!-- busca: foto, pessoa, usuário, iniciais, presença -->
<!-- grupo: Dados -->

## Quando usar
- Pessoa em lista, conversa, cabeçalho ou comentário.

## Quando não usar
- Várias pessoas juntas: use [AvatarGroup](avatar-group.md).
- Logotipo de empresa: use uma imagem.

## Uso
```tsx
import { Avatar } from "pingaui";

<Avatar name="Maria da Silva" src={cliente.foto} status="online" />
```

As iniciais são do primeiro e do último nome, sem `da`, `de`, `do`, `das`, `dos` e `e`: "Maria da Silva" é MS. Um nome sem letras, como o telefone de um contato, mostra o ícone de pessoa.

## Estados
| Estado | O que acontece |
|---|---|
| foto carregando | as iniciais ficam até ela chegar |
| foto quebrada ou `src` nulo | iniciais; trocar `src` tenta de novo |
| `status="online"` | ponto cheio |
| `status="away"` | ponto pela metade |
| `status="offline"` | ponto vazado |

## Acessibilidade
- É lido como uma imagem: "Maria da Silva, online". Troque os textos da presença com `labels`.
- Ao lado do nome escrito, use `aria-hidden`, para o nome não ser lido duas vezes. Se houver `status`, prefira `aria-label="online"`.
- A forma do ponto muda com a presença, e não só a cor.

## Propriedades
### AvatarProps
Aceita também as de `HTMLAttributes<HTMLSpanElement>`.

| Propriedade | Tipo | Padrão |
|---|---|---|
| `name` | `string` | obrigatória |
| `src` | `string \| null` | – |
| `srcSet` | `string` | – |
| `size` | `"sm" \| "md" \| "lg" \| "xl"` | `"md"` |
| `status` | `AvatarStatus` | – |
| `labels` | `Partial<Record<AvatarStatus, string>>` | – |
