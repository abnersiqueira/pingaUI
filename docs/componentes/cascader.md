# Cascader

Escolha em níveis: estado e cidade, categoria e subcategoria.

<!-- busca: níveis, cascata, árvore, categoria, subcategoria, estado, cidade, departamento, hierarquia -->
<!-- grupo: Escolhas -->

## Quando usar
- A opção só faz sentido dentro de outra, em dois níveis ou mais.

## Quando não usar
- Um nível só: use [Combobox](combobox.md) ou [Select](select.md).
- Ver e editar a árvore inteira: use [TreeView](tree-view.md).

## Uso
```tsx
import { Cascader } from "pingaui";

<Cascader
  label="Assunto"
  options={[{ value: "entrega", label: "Entrega", options: [{ value: "atraso", label: "Atraso" }] }]}
  onValueChange={caminho => salvar(caminho)}
/>
```

O valor é o caminho inteiro: `["entrega", "atraso"]`. Só a última opção de cada caminho pode ser escolhida.

A busca procura em todos os níveis e mostra o caminho de cada resultado. Ela mostra até 100 por vez e diz quantos são. Todas as opções vão de uma vez: para carregar cada nível do servidor, use dois campos.

## Propriedades
### Cascader
| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `label` | `ReactNode` | obrigatória | nome do campo |
| `options` | `CascaderOption[]` | obrigatória | o primeiro nível |
| `value` | `string[]` | – | o `value` de cada nível |
| `defaultValue` | `string[]` | – | valor inicial, sem controle do sistema |
| `onValueChange` | `(path: string[], options: CascaderOption[]) => void` | – | o caminho e as opções dele |
| `placeholder` | `string` | `"Selecione"` | sem valor |
| `help` | `ReactNode` | – | ajuda abaixo do campo |
| `error` | `ReactNode` | – | erro no lugar da ajuda |
| `disabled` | `boolean` | – | não abre |
| `labels` | `Partial<CascaderLabels>` | português | textos e anúncios |

### CascaderOption
| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `value` | `string` | obrigatória | único entre as irmãs |
| `label` | `string` | obrigatória | texto |
| `options` | `CascaderOption[]` | – | o nível seguinte |
| `disabled` | `boolean` | – | nem ela nem o que está dentro pode ser escolhido |

## Estados
| Estado | O que acontece |
|---|---|
| com valor | o campo mostra o caminho inteiro, em mais linhas se preciso; ao abrir, começa no nível dele |
| sem resultado | diz, e o texto continua na busca |
| `error` | borda e texto de erro, que descrevem o campo |

## Teclado
| Tecla | O que faz |
|---|---|
| Enter, Espaço ou seta para baixo | abre |
| Setas para cima e para baixo | andam na lista |
| Enter | escolhe, ou entra no nível |
| Seta para a direita | entra no nível, com a busca vazia |
| Seta para a esquerda ou Backspace | volta um nível, com a busca vazia |
| Esc | limpa a busca; vazia, fecha |

## Acessibilidade
- O foco fica na busca, e o leitor de tela ouve a opção em destaque e, ao mudar de nível, o nome e a quantidade.
- Em toque, abrir não chama o teclado.
