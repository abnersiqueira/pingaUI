# Button

Dispara uma ação imediata, como abrir, salvar ou excluir.

<!-- busca: botão, link -->
<!-- grupo: Ações -->

## Quando usar
- Uma ação na página, em um formulário ou em uma janela.
- Um link que precisa parecer botão, com `asChild`.

## Quando não usar
- A ação espera uma resposta e precisa mostrar sucesso ou erro: use [ActionButton](action-button.md).
- Copiar um texto: use [CopyButton](copy-button.md).

## Uso
```tsx
import { Button } from "pingaui";

<Button variant="secondary" onClick={abrir}>Abrir</Button>
```

Use um só botão `primary` por área da tela. `soft` destaca uma segunda ação sem competir com ele.

Só com ícone, use `iconOnly` e diga o nome em `aria-label`. Para o traço ficar igual ao dos ícones da biblioteca, passe `strokeWidth={1.75}` e `absoluteStrokeWidth` aos ícones Lucide.

## Propriedades
Aceita também os atributos de `<button>`. Para embrulhar o botão em um componente seu, use `ButtonProps`; se ele também recebe `iconOnly`, some `IconOnlyProps`. Com `asChild`, `disabled` e `loading` também barram o clique do filho.

| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `variant` | `"primary" \| "soft" \| "secondary" \| "ghost" \| "danger" \| "danger-solid"` | `"primary"` | peso visual. `danger-solid` é preenchido: para a ação sem volta, na hora de confirmar |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | altura e espaço interno |
| `iconOnly` | `boolean` | `false` | quadrado, só com ícone; exige `aria-label` ou `aria-labelledby` |
| `loading` | `boolean` | `false` | mostra o indicador sobre o texto, sem mudar a largura; ignora cliques e mantém o foco |
| `asChild` | `boolean` | `false` | aplica o visual ao filho (um link, por exemplo) |
| `showSpinner` | `boolean` | `true` | `false` quando o conteúdo já traz o próprio indicador |

## Estados
| Estado | O que acontece |
|---|---|
| pressionado | encolhe 3% e escurece; quem abre janela, menu ou lista só muda de cor |
| `loading` | mostra o indicador no lugar do texto e ignora cliques; `data-loading` |
| `disabled` | esmaecido, ignora cliques |

## Teclado
| Tecla | O que faz |
|---|---|
| Enter ou Espaço | aciona o botão |

## Acessibilidade
- É um `<button>` nativo, com `type="button"` por padrão.
- Durante o carregamento usa `aria-busy` e `aria-disabled` em vez de `disabled`, para o foco não se perder.
- Em tela de toque, a área mínima é de 44 px.
- Em tela de até 480 px, texto que não cabe quebra em mais linhas. Uma palavra maior que a tela, como um e-mail, quebra dentro do botão.
- Com movimento reduzido, o toque só muda a cor.
