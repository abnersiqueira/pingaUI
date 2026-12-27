# SplitView

Lista com um inspetor ao lado, para abrir e editar um registro sem perder o lugar na lista. Conforme a largura do contêiner, o inspetor é coluna, gaveta ou tela cheia, sem três versões da tela.

<!-- busca: inspetor, lista e detalhe, master detail, painel lateral, coluna, gaveta, dividir, registro ao lado, vidro -->
<!-- peso: SplitView 10 -->
<!-- grupo: Estrutura -->

## Quando usar
- A pessoa passa por vários registros de uma lista, vendo ou editando um de cada vez: pedidos, conversas, chamados.
- A mesma tela precisa servir no computador e no celular.

## Quando não usar
| Precisa de | Use |
|---|---|
| Uma tarefa avulsa, que para o resto da página até terminar: filtros, um cadastro novo | [Drawer](drawer.md) |
| Áreas sempre à vista, cada uma com vida própria, que a pessoa redimensiona: pastas, editor, saída | [ResizablePanels](resizable-panels.md) |
| Um registro aberto a partir de uma lista, que continua em uso | SplitView |

## Uso
```tsx
import { SplitView } from "pingaui";

<SplitView
  style={{ height: "calc(100dvh - 56px)" }}
  open={pedido !== null} onOpenChange={() => setPedido(null)}
  inspectorLabel={`Pedido ${pedido?.id}`}
  inspector={pedido && <FormularioDoPedido key={pedido.id} pedido={pedido} />}
  footer={<Button onClick={salvar}>Salvar</Button>}
>
  <ListaDePedidos onOpen={setPedido} />
</SplitView>
```

**Dê uma `key` por registro** ao conteúdo de `inspector`: o rascunho de um não passa para o outro, e a rolagem volta ao alto.

Diga a altura. Sem ela, a peça tem a do conteúdo, até a da janela.

### Os três modos
Vale a largura do **contêiner**, não a da janela.

| Contêiner | Inspetor |
|---|---|
| 960 px ou mais | coluna sólida de 360 px, com divisor de 280 a 480 px |
| de 600 a 959 px | gaveta de vidro de 360 px por cima da lista, sem véu; a lista continua em uso |
| menos de 600 px | no lugar da lista, com Voltar |

Mudar de modo nunca remonta o conteúdo: texto digitado, rolagem e foco ficam. Para outras fronteiras, `breakpoints={{ column: 760, drawer: 480 }}`.

### Alterações não salvas
Com `unsaved`, fechar por qualquer caminho pergunta antes de descartar. Para trocar de registro, quem decide é o sistema: pergunte com `confirmLeave`.

```tsx
const controles = useRef<SplitViewControls>(null);
const abrir = async (p: Pedido) => { if (await controles.current!.confirmLeave()) setPedido(p); };

<SplitView controls={controles} unsaved={mudou} … />
```

A resposta é `true` na hora quando não há o que perder. Se a pessoa tentar outro registro antes de responder, a primeira tentativa recebe `false`. Salvar com a pergunta aberta responde `true`: a pessoa segue para onde ia.

## Propriedades
Aceita também os atributos de `<div>`.

| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `children` | `ReactNode` | obrigatória | a lista |
| `inspector` | `ReactNode` | obrigatória | o registro; ao fechar, o último fica até a saída terminar |
| `inspectorLabel` | `string` | obrigatória | título e nome para o leitor de tela |
| `open` | `boolean` | obrigatória | há um registro aberto |
| `onOpenChange` | `(open: boolean) => void` | obrigatória | fechar, Voltar, Esc e arrastar a gaveta |
| `placeholder` | `ReactNode` | – | nada escolhido: guarda o lugar da coluna; nos outros modos, não aparece |
| `unsaved` | `boolean` | `false` | sair pergunta antes |
| `actions` | `ReactNode` | – | botões ao lado do título |
| `footer` | `ReactNode` | – | preso ao pé do inspetor |
| `width` | `number` | – | largura da coluna controlada de fora |
| `defaultWidth` | `number` | `360` | largura inicial, e a do clique duplo no divisor |
| `onWidthChange` | `(width: number) => void` | – | ao soltar o divisor e a cada tecla; guarde a escolha aqui |
| `minWidth`, `maxWidth` | `number` | `280`, `480` | limites do divisor; a coluna nunca passa de 60% do contêiner |
| `breakpoints` | `{ column?: number; drawer?: number }` | `960`, `600` | a partir de que largura vale cada modo |
| `appearance` | `"flat" \| "panel" \| "none"` | `"flat"` | |
| `labels` | `Partial<SplitViewLabels>` | português | `list`, `inspector`, `back`, `close`, `resize`, `opened(nome)`, `question`, `keep` e `discard` |
| `classNames` | `Partial<Record<SplitViewPart, string>>` | – | uma classe por parte |
| `controls` | `Ref<SplitViewControls>` | – | `focus("list" \| "inspector")` e `confirmLeave()` |

## Estados
| Estado | Como mostrar |
|---|---|
| nada escolhido | `placeholder` com um [EmptyState](empty-state.md); abrir não muda a largura da lista |
| carregando | [Skeleton](skeleton.md) em `inspector`, com o título já certo |
| erro | [Alert](alert.md) e "Tentar de novo" em `inspector` |
| não salvo | `unsaved`; a pergunta aparece ao sair |

O modo fica em `data-mode`: `column`, `drawer` ou `full`.

## Teclado
| Tecla | O que faz |
|---|---|
| F6 | alterna entre a lista e o inspetor, no último controle usado de cada um |
| Esc | fecha a gaveta e a tela cheia; a coluna, não. Em um campo da lista, a tecla é do campo |
| ← → no divisor | 16 px; com Shift, 64 px |
| Home, End no divisor | menor e maior largura |

## Acessibilidade
- Na coluna e na gaveta, o foco fica na linha, para seguir pela lista, e o leitor de tela ouve o que abriu. Na tela cheia, o foco entra no inspetor.
- Ao fechar com o foco no inspetor, ele volta à linha de origem; se ela não existe mais, à lista.
- O inspetor é uma região com nome, e a gaveta não prende o foco.
- No toque, fechar tem 44 px, e o divisor, 44 px em volta do pegador.

## Limites
- Dentro de um [Dialog](dialog.md), Esc fecha a janela inteira.
- Abrir a coluna estreita a lista. Uma `<table>` comum com mil linhas refaz todas de uma vez; use [DataTable](data-table.md), que só desenha as visíveis.
- Ao arrastar o divisor, só o inspetor acompanha o ponteiro: a lista se ajeita ao soltar.

## Personalizar
Partes de `classNames`: `list`, `inspector`, `divider`, `header`, `title`, `body`, `question` e `footer`.

| Variável | Padrão | O que muda |
|---|---|---|
| `--g-split-view-drawer` | `360px` | largura da gaveta |
| `--g-split-view-bg` | a da aparência | fundo da coluna e da tela cheia |
| `--g-split-view-header` | `52px` | altura do cabeçalho |
| `--g-split-view-title` | `15px` | tamanho do título |
| `--g-split-view-padding` | `16px` | espaço interno; `0px` para conteúdo de ponta a ponta |
| `--g-split-view-min-height` | `320px` | menor altura |
