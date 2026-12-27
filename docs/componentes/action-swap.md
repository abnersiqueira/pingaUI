# ActionSwap

Alterna entre estados que ficam, como pausar e retomar, trocando texto, ícone e cor no mesmo lugar.

<!-- busca: botão, alternar, trocar, seguir, pausar, fixar, toggle -->
<!-- grupo: Ações -->

## Quando usar
- Um controle que passa por poucos estados relacionados: "Pausar robô" e "Retomar robô".
- Uma confirmação curta que volta sozinha, com `holdMs`.

## Quando não usar
- Salvar ou enviar uma vez: use [ActionButton](action-button.md).
- Trocar o tema: use [ThemeSwitch](theme-switch.md).
- O texto nunca muda: use [Button](button.md).

## Uso
```tsx
import { ActionSwap } from "pingaui";

<ActionSwap
  value={pausado ? "pausado" : "ativo"}
  onValueChange={valor => setPausado(valor === "pausado")}
  states={[
    { id: "ativo", label: "Pausar robô", pendingLabel: "Retomando…" },
    { id: "pausado", label: "Retomar robô", pendingLabel: "Pausando…" },
  ]}
  onAction={destino => gravar(destino.id)}
/>
```

O texto diz o que o clique faz, e não o estado: "Pausar robô", em vez de "Robô ativo". `pendingLabel` fica no estado de **destino**: "Pausando…" está em `pausado`.

A troca só acontece depois que `onAction` termina. Se ela lançar um erro, o botão mostra "Tentar de novo", e o novo clique repete a mesma troca. A mensagem do erro é só anunciada a leitores de tela; para exibi-la, use `onError`.

Com `value`, o sistema precisa aceitar cada `onValueChange`, inclusive o da volta de `holdMs`. Se `value` mudar por fora durante a ação, vale a troca pedida no botão quando ela termina.

Sem `value`, o componente guarda o estado, a partir de `defaultValue`.

## Largura
O botão acompanha o texto de cada estado. Ao lado de outra ação e em linha de tabela, use `reserveWidth`, para o vizinho não andar e receber o clique errado.

## Propriedades
Aceita também as de [Button](button.md), menos `children`, `type`, `loading`, `asChild`, `showSpinner`, `iconOnly` e `onClick`.

| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `states` | `[ActionSwapState, ActionSwapState, ...]` | obrigatória | dois ou mais estados, em ordem; o último volta ao primeiro |
| `value` | `string` | – | `id` do estado atual, quando ele vive fora |
| `defaultValue` | `string` | o primeiro | `id` do estado inicial |
| `onValueChange` | `(value: string) => void` | – | recebe o `id` do novo estado |
| `onAction` | `(next, current) => void \| Promise<void>` | – | roda antes da troca; se lançar, o estado não muda |
| `onError` | `(error: unknown) => void` | – | recebe o erro |
| `reserveWidth` | `boolean` | `false` | mantém a largura do maior texto |
| `pendingLabel` | `string` | `"Aguarde…"` | espera, para estados sem texto próprio |
| `errorLabel` | `string` | `"Tentar de novo"` | texto do erro |
| `failureMessage` | `string` | `"Não foi possível concluir. Tente de novo."` | anunciada quando o erro não traz mensagem ou vem do navegador |

### Cada estado
| Campo | Tipo | Descrição |
|---|---|---|
| `id` | `string` | obrigatório; usado em `value` e `onValueChange` |
| `label` | `string` | obrigatório; texto e nome acessível |
| `icon` | `ReactNode` | ícone à direita do texto |
| `variant` | igual ao Button | peso visual neste estado |
| `pendingLabel` | `string` | texto enquanto a ação que leva a este estado roda |
| `holdMs` | `number` | passa sozinho ao próximo depois deste tempo, sem chamar `onAction`; até lá, o clique é ignorado |

## Estados
| Estado | O que acontece |
|---|---|
| parado | mostra o estado atual, também em `data-value` |
| esperando | o indicador aparece após 150 ms e dura ao menos 400 ms |
| erro | fica até nova tentativa, ou até `value` mudar |

Depois de uma troca, cliques são ignorados por meio segundo, para um duplo clique não desfazê-la.

## Teclado
| Tecla | O que faz |
|---|---|
| Enter ou Espaço | vai ao próximo estado; manter a tecla pressionada conta uma vez |

## Acessibilidade
- A espera, o novo estado e o erro são anunciados a leitores de tela.
- Com `aria-label`, o nome começa pelo texto visível: "Pausar robô do suporte".
- Durante `holdMs`, o botão é anunciado como indisponível.
- O foco fica no botão em todos os estados.
- Com movimento reduzido, a largura troca sem animar.
