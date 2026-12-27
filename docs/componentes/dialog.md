# Dialog

Janela para uma decisão ou tarefa curta que interrompe.

<!-- busca: modal, janela, popup, confirmação, destacar origem -->
<!-- grupo: Camadas -->

## Quando usar
- Confirmar algo que não tem volta. Ponha `autoFocus` no botão de cancelar, para um Enter repetido não confirmar.
- Preencher poucos campos sem sair da tela.

## Quando não usar
- Aviso passageiro: use [toast](toast.md).

## Uso
```tsx
import { Button, Dialog, DialogClose } from "pingaui";

<Dialog trigger={<Button>Abrir</Button>} title="Encerrar conversa">
  <DialogClose asChild><Button variant="ghost">Cancelar</Button></DialogClose>
</Dialog>
```

`DialogClose` fecha a janela e não tem visual próprio: use `asChild` com um `Button`. No Next, em página de servidor, use `DialogClose` (o atalho `Dialog.Close` só existe em componente de cliente).

## Manter a origem acesa
Em "Excluir este pedido?", `spotlight` deixa a linha certa acesa através do véu.

```tsx
<Dialog spotlight="[role=row]" title="Excluir este pedido?" …>
```

- `true`: o elemento que abriu a janela.
- Um seletor: o mais próximo em volta dele, como a linha da tabela.
- Uma ref: qualquer outro. Use quando a janela é aberta por um item de menu, que some ao ser escolhido.

A peça só acende se estiver inteira à vista, e a janela sai de cima dela. Sem lugar para as duas, ou com a peça escondida, o véu é o de sempre. Acesa, ela continua sem resposta a clique, e tocar nela não fecha a janela.

## Propriedades
| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `title` | `ReactNode` | obrigatória | título, lido ao abrir |
| `description` | `ReactNode` | – | explicação abaixo do título |
| `trigger` | `ReactElement` | – | elemento que abre a janela |
| `open` | `boolean` | – | controla a janela de fora |
| `defaultOpen` | `boolean` | `false` | começa aberta |
| `onOpenChange` | `(open: boolean) => void` | – | avisa ao abrir e ao fechar |
| `children` | `ReactNode` | – | conteúdo da janela |
| `closeLabel` | `string` | `"Fechar"` | nome do botão de fechar |
| `spotlight` | `boolean \| string \| RefObject<Element \| null>` | – | mantém acesa a peça de que a janela fala |

## Estados
`open` e `closed`, em `data-state`. A janela é de vidro espesso sobre um véu e nasce do ponto de onde foi chamada: o do clique ou, pelo teclado, o elemento em foco. Aberta sem nenhum dos dois, nasce do centro.

A janela só sai da página quando a animação de saída termina. Durante a saída, a página já responde: o clique e o teclado valem para ela, e reabrir no meio continua de onde a janela está. O foco sai da janela ao começar a saída, então o campo em uso recebe `onBlur` também ao fechar com Esc.

Se o título depende do registro escolhido, guarde o registro ao fechar, como no exemplo da tabela: a janela ainda mostra o título enquanto sai.

## Teclado
| Tecla | O que faz |
|---|---|
| Tab | anda dentro da janela, sem sair dela |
| Escape | fecha e devolve o foco |

## Acessibilidade
- O foco entra na janela ao abrir e volta a quem abriu ao fechar, com ou sem `trigger`. Se esse elemento já saiu da tela, o foco vai para o contêiner mais próximo que o aceita, como a tabela. Sem nenhum, o sistema decide.
- O botão de fechar continua à vista ao rolar uma janela longa.
- Com "reduzir movimento", a janela só esmaece.
- Com `spotlight`, a luz é só visual: ponha no título ou na descrição de que registro se trata. Em alto contraste, o véu é o comum.

## Personalizar
- O fundo é de vidro. `data-material="solid"` no `<html>` deixa todas as camadas sólidas.
- `--g-scrim`: a cor do véu, também em volta da peça acesa por `spotlight`. O recorte segue o arredondamento da própria peça.
