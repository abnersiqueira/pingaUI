# TaskActivity

Pílula que acompanha as tarefas longas enquanto a pessoa continua trabalhando, e abre em uma lista para cancelar, repetir ou ver o que falhou.

<!-- busca: atividade, tarefas, segundo plano, importar, exportar, envio em massa, relatório, publicar, progresso, porcentagem, fila, pílula, cancelar, tentar de novo, falha -->
<!-- peso: TaskActivity 10 -->
<!-- grupo: Camadas -->

## Quando usar
- Algo leva mais de 3 segundos e não impede a pessoa de fazer outra coisa: importar uma planilha, enviar em massa, gerar um relatório, publicar.
- A tarefa pode ser cancelada, pode falhar, ou deixa um arquivo pronto no fim.

## Quando não usar
- Confirmar algo que já aconteceu: use [Toaster](toast.md). Não avise nos dois a mesma coisa.
- A pessoa só pode seguir depois: mostre a espera no próprio botão, com [ActionButton](action-button.md), ou um [Progress](progress.md) na tela.
- Guardar o histórico: use [NotificationCenter](notification-center.md).

## Uso
```tsx
import { TaskActivity } from "pingaui";

export default () => (
  <TaskActivity
    tasks={[{ id: "1", title: "Importar clientes", detail: "1.240 de 3.000", status: "running", progress: 41 }]}
    onCancel={id => {}} onRetry={id => {}} onDismiss={id => {}}
  />
);
```

A peça não executa nada. Ela mostra as tarefas que o sistema passa e devolve os pedidos da pessoa: em `onCancel`, mude a tarefa para `cancelling` e, quando ela parar, tire-a de `tasks`; em `onRetry`, volte para `running`.

Deixe a peça **sempre na página, uma vez, na raiz do sistema**, mesmo com `tasks` vazio. Assim o leitor de tela ouve a primeira tarefa. Guarde as tarefas em um componente só dela: se elas moram no alto da página, cada porcentagem nova desenha a página toda.

### Sem ficar em cima de nada
Presa à janela, a peça sobe quando aparece uma [SelectionBar](selection-bar.md) ou uma [StickyBar](sticky-bar.md) embaixo, e os avisos do [Toaster](toast.md) sobem acima dela. Com uma [Toolbar](toolbar.md) que flutua embaixo, ponha a peça no mesmo elemento que ela.

Quanto ela ocupa do pé da janela fica em `--g-bottom-activity`, na página, sem contar a folga de 16 px. Ela não abre espaço sozinha: se a página tem controles até o canto de baixo, abra esse espaço no fim da rolagem:

```css
main { padding-bottom: calc(16px + var(--g-bottom-activity, 0px)); }
html { scroll-padding-bottom: calc(16px + var(--g-bottom-activity, 0px)); }
```

### Dentro de um elemento ou de uma barra
`position="absolute"` prende a peça ao canto do elemento em volta, que precisa de `position: relative`. `placement="inline"` tira o vidro, para encaixar em uma barra:

```tsx
<StickyBar side="bottom" title="Campanha" end={<><TaskActivity placement="inline" tasks={tarefas} /><Button size="sm">Publicar</Button></>} />
```

## Propriedades
### TaskActivity
Aceita também os atributos do elemento de fora.

| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `tasks` | `TaskActivityItem[]` | obrigatória | |
| `onCancel`, `onRetry` | `(id: string) => void` | – | sem elas, o botão não aparece |
| `onDismiss` | `(id: string) => void` | – | a tarefa saiu da lista: dispensada pela pessoa, ou conclusão já vista |
| `open`, `defaultOpen` | `boolean` | `false` | lista aberta |
| `onOpenChange` | `(open: boolean) => void` | – | |
| `placement` | `"bottom-end" \| "bottom-start" \| "inline"` | `"bottom-end"` | canto, ou encaixada em uma barra |
| `position` | `"fixed" \| "absolute"` | `"fixed"` | presa à janela ou ao elemento em volta |
| `labels` | `Partial<TaskActivityLabels>` | português | textos, com `summary` e `announce` |
| `classNames` | `Partial<Record<TaskActivityPart, string>>` | – | uma classe por parte |

### TaskActivityItem
| Propriedade | Tipo | Descrição |
|---|---|---|
| `id`, `title` | `string` | obrigatórias |
| `status` | ver Estados | obrigatória |
| `detail` | `string` | quanto já foi, ou por que falhou |
| `progress` | `number` | de 0 a 100; sem ele, a tarefa anda sem dizer quanto falta |
| `actions` | `{ label, onAction }[]` | "Baixar", "Ver"; uma ou duas palavras |
| `canCancel`, `canRetry` | `boolean` | `false` tira o botão daquela tarefa |

## Estados
| `status` | Desenho | O que dá para fazer |
|---|---|---|
| `queued` | círculo tracejado | cancelar |
| `running` | anel que enche, com a porcentagem; sem `progress`, arco que gira | cancelar |
| `cancelling` | quadrado | esperar |
| `offline` | nuvem cortada | cancelar |
| `failed` | X | tentar de novo, dispensar |
| `partial` | triângulo | tentar de novo, dispensar |
| `done` | visto | nada: sai em 4 s |

- Falha nunca some sozinha. Dispensada, volta se falhar outra vez.
- A conclusão espera enquanto o ponteiro ou o foco do teclado está na peça, ou a página não está à vista. Com `actions`, fica até ser dispensada.
- Com uma tarefa, a pílula mostra o nome e a porcentagem. Com várias, quantas são e quantas falharam, nunca uma média.
- A tarefa mais nova entra em cima, e nenhuma troca de lugar. A porcentagem não anda para trás: só recomeça depois que a tarefa para.

## Teclado
| Tecla | O que faz |
|---|---|
| Enter ou Espaço | na pílula, abre e recolhe |
| Tab | da pílula para os botões da lista |
| Esc | com o foco na peça, recolhe e volta para a pílula |

## Acessibilidade
- O leitor de tela ouve quando tarefas começam, falham, terminam, são canceladas ou perdem a conexão. A porcentagem não é anunciada; dá para ler na lista.
- Se um botão troca ou uma linha anda debaixo de quem ia clicar, aquele clique não faz nada.
- Com movimento reduzido, a lista abre na hora e o arco fica parado.

## Personalizar
Partes de `classNames`: `bar` (a caixa), `pill`, `list`, `row` e `action`.

| Variável | Padrão | O que muda |
|---|---|---|
| `--g-task-activity-height` | `40px`; em toque, `48px` | altura da pílula |
| `--g-task-activity-pill` | `280px` | largura máxima da pílula |
| `--g-task-activity-width` | `360px` | largura da lista |
| `--g-task-activity-row` | `56px` | altura mínima da linha; a lista mostra cinco |
| `--g-task-activity-radius` | `var(--g-radius-panel)` | canto |
| `--g-task-activity-gap` | `16px` | distância das bordas |

Encaixada, defina `--g-task-activity-width` na página ou em `classNames.bar`: a lista abre fora da barra.
