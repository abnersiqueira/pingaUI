# Item

Linha de lista com mídia, texto, detalhe e ações.

<!-- busca: linha, lista, list item, linha de lista, conversa, configuração -->
<!-- grupo: Dados -->

## Quando usar
- Listas de conversas, pessoas, arquivos ou configurações, em que cada linha tem título e talvez uma ação.

## Quando não usar
- Várias colunas para comparar, ou centenas de registros: use [DataTable](data-table.md).
- Uma escolha dentro de um formulário: use [RadioCards](radio-cards.md) ou [Checkbox](checkbox.md).

## Uso
```tsx
import { Item, ItemGroup } from "pingaui";

<ItemGroup label="Conversas">
  <Item title="Ana Souza" description="Oi, tudo bem?" meta="10:42" onSelect={abrir} />
</ItemGroup>
```

Com `href`, a linha inteira é um link. Com `onSelect`, um botão. Sem os dois, é só texto. Os botões de `actions` ficam por cima da linha e têm o próprio clique.

No Next.js, passe o link do roteador: `<Item href="/equipe" linkAs={Link} title="Equipe" />`.

## Propriedades
### Item
Aceita também os atributos de `<div>`, menos `children`. `title` é o título da linha, e não a dica do navegador.

| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `title` | `ReactNode` | obrigatória | título, que também dá nome ao link ou ao botão |
| `description` | `ReactNode` | – | texto de apoio |
| `media` | `ReactNode` | – | antes do texto: Avatar, ícone ou [FileType](file-type.md) |
| `meta` | `ReactNode` | – | depois do texto: hora, contagem ou situação |
| `actions` | `ReactNode` | – | botões da linha |
| `href` | `string` | – | a linha leva a este endereço |
| `linkAs` | `ElementType` | `"a"` | componente de link do roteador |
| `onSelect` | `() => void` | – | a linha vira um botão; não vale com `href` |
| `selected` | `boolean` | – | linha atual |
| `disabled` | `boolean` | `false` | esmaecida; não leva a lugar nenhum nem chama `onSelect` |
| `size` | `"sm" \| "md"` | `"md"` | espaço e tamanho do texto |

### ItemGroup
Aceita também os atributos de `<ul>`.

| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `label` | `string` | – | nome da lista para o leitor de tela |
| `divided` | `boolean` | `false` | linha fina entre os itens |

## Estados
| Estado | O que acontece |
|---|---|
| `selected` | fundo neutro mais forte; `aria-current` no link, `aria-pressed` no botão |
| `disabled` | mídia e texto esmaecidos; as ações continuam valendo |
| texto comprido | quebra em mais linhas; sem lugar, as ações descem |

## Teclado
| Tecla | O que faz |
|---|---|
| Tab | passa pela linha e depois por cada ação dela |
| Enter | abre a linha |
| Espaço | aciona a linha com `onSelect` |

## Acessibilidade
- O nome do link ou do botão é só o título; a descrição vem como descrição.
- Dê às ações um nome que inclua o item: "Baixar contrato.pdf".
- Se a mídia repete o título, como a foto da pessoa, use `aria-hidden` nela.
