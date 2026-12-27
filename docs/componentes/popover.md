# Popover

Painel pequeno preso a um botão.

<!-- busca: balão, painel, fixar, painel flutuante, soltar -->
<!-- grupo: Camadas -->

## Uso
```tsx
import { Button, Popover, PopoverContent, PopoverTrigger } from "pingaui";

export default () => (
  <Popover>
    <PopoverTrigger asChild><Button variant="secondary">Ver detalhes</Button></PopoverTrigger>
    <PopoverContent>Atualizado hoje às 14h.</PopoverContent>
  </Popover>
);
```

## Fixar na página
Para o que se usa enquanto se olha o resto: uma calculadora, um roteiro, uma nota. `pinnable` dá ao painel um cabeçalho com título, "Fixar" e fechar.

```tsx
const area = useRef<HTMLDivElement>(null);

<div ref={area}>
  <Popover>
    <PopoverTrigger asChild><Button>Calcular desconto</Button></PopoverTrigger>
    <PopoverContent pinnable pinContainer={area} heading="Desconto">…</PopoverContent>
  </Popover>
  <DataTable … />
</div>
```

Ao fixar, o painel deixa o vidro, fica sólido e parte de onde está. O conteúdo não é remontado: rascunho e rolagem ficam. Ele não sai do contêiner, foge das barras presas e fica à vista enquanto o contêiner couber na tela. Um por vez: fixar outro no mesmo contêiner fecha o anterior.

No toque e em tela de até 640 px, vai para o pé da tela, na largura dela, e não se arrasta.

## Propriedades
`Popover`, `PopoverTrigger` e `PopoverClose` aceitam as do Radix. `PopoverContent` aceita as do Radix e estas:

| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `pinnable` | `boolean` | `false` | mostra o cabeçalho com "Fixar" |
| `pinned` | `boolean` | – | controla de fora se está fixado |
| `onPinnedChange` | `(pinned: boolean) => void` | – | avisa ao fixar e, com `false`, ao fechar |
| `pinContainer` | `RefObject<HTMLElement \| null>` | a página | de onde o painel fixado não sai |
| `heading` | `ReactNode` | o `aria-label` | título do cabeçalho |
| `labels` | `Partial<PopoverLabels>` | em português | `pin`, `pinHint`, `move` e `close` |
| `classNames` | `Partial<Record<PopoverPart, string>>` | – | `header`, `heading` e `body` |

Todas, menos `pinnable`, só valem com `pinnable`.

## Teclado
| Tecla | O que faz |
|---|---|
| Escape | fecha. Fixado, só com o foco dentro dele; no meio de um arraste, desiste do arraste |
| Tab | dá a volta no painel. Fixado, sai dele e segue a partir do botão que o abriu |
| Setas, na alça | movem 8 px. Com Shift, 32 px |

Fixado, o botão que o abriu leva o foco ao painel em vez de fechá-lo.

## Cuidados
- `Select` e menus abertos de dentro do painel saem sólidos e um tom à frente dele.
- Dê `heading` ou `aria-label` a todo painel com `pinnable`: é o nome dele.
- Se o contêiner sai da tela ao rolar, o painel sai com ele.
- `pinnable` não combina com `modal` no `Popover`: a página ficaria sem resposta com o painel fixado.
- Fixado de dentro de uma gaveta, o painel pode ficar com o Esc apertado fora dele.
- A parte de fixar é baixada só quando existe um `pinnable` na tela.

## Personalizar
O fundo é de vidro. `data-material="solid"` no `<html>` deixa todas as camadas sólidas, e quem pede mais contraste ou menos transparência no aparelho já as recebe assim.

Com `pinnable`:
- `--g-popover-pinned-width`, no `style` do painel ou no tema: a largura, antes e depois de fixar. Padrão de 320 px.
- `classNames` alcança o cabeçalho, o título e o corpo.
- `--g-pin-bottom`, no `<html>`: quanto o painel ocupa do pé da tela, para afastar o que é seu. Só existe com ele no pé.
