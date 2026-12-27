# Trace

Etapas de um agent de IA ou de uma tarefa: situação, tempo, entrada e saída da ferramenta, e o que fazer quando falha.

<!-- busca: passos, etapas, robô, agente, agent, ia, raciocínio, execução, log, tarefa, ferramenta, tool, subagent -->
<!-- peso: Trace 8 -->
<!-- grupo: IA -->

## Quando usar
- Mostrar o que um agent ou uma automação está fazendo, ou o que fez: consultou o pedido, chamou um sistema, espera uma resposta.

## Quando não usar
- O histórico de quem fez o quê, com data: use [Timeline](timeline.md).
- Etapas que a pessoa percorre: use [Stepper](stepper.md).
- O pedido de aprovação em si. A etapa `waiting` só mostra que alguém precisa responder: ponha o pedido fora de `detail`, que fecha quando a situação muda.

## Uso
```tsx
import { Trace } from "pingaui";

<Trace summary running={trabalhando} label="O que a IA fez" steps={[
  { id: "ler", title: "Leu a pergunta", status: "success", duration: 420 },
  {
    id: "cobrancas", title: "Consultando cobranças", status: "running", startedAt: inicio,
    input: { Filtro: "Vencidas até 26/12" }, onCancel: () => parar("cobrancas"),
  },
]} />
```

A cada novidade, passe a lista inteira de novo: o que a pessoa abriu continua aberto. `id` precisa ser único em toda a árvore.

Só redesenha a etapa que mudou, mesmo que a lista toda seja recriada. Para isso, `detail`, `icon`, `input` e `output` em JSX ou objeto precisam ser os mesmos de antes nas etapas que não mudaram, e `renderMark` e as funções de `labels` precisam ser declaradas fora do componente. Os eventos podem ser novos a cada vez.

## Propriedades
### Trace
Aceita também os atributos de `<div>`, menos `children`.

| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `steps` | `TraceStep[]` | obrigatória | as etapas, na ordem |
| `label` | `string` | `"Passos"` | nome da lista para o leitor de tela |
| `summary` | `boolean` | `false` | uma linha acima da lista, que a abre e fecha: a etapa da vez e, no fim, "5 etapas em 12 s" |
| `running` | `boolean` | `false` | o agent ainda trabalha: entre uma etapa e outra, a lista não se recolhe nem se dá por concluída |
| `open`, `defaultOpen` | `boolean` | – | com `summary`, se a lista está aberta. Sem `open`, ela se recolhe quando tudo dá certo |
| `onOpenChange` | `(open: boolean) => void` | – | a pessoa abriu ou fechou |
| `duration` | `number` | calculado | tempo total do resumo, em milissegundos |
| `collapse` | `boolean \| number` | `false` | junta em uma linha as concluídas, menos as 3 últimas, ou quantas você disser |
| `renderMark` | `(step: TraceStep) => ReactNode` | – | troca a marca da situação; sem retorno, fica a padrão |
| `appearance` | `"panel" \| "flat" \| "none"` | `"none"` | superfície |
| `classNames` | `Partial<Record<TracePart, string>>` | – | uma classe por parte |
| `labels` | `Partial<TraceLabels>` | português | todos os textos |

### TraceStep
| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `id` | `string` | obrigatória | único em toda a árvore |
| `title` | `string` | obrigatória | o que a etapa faz |
| `status` | `TraceStatus` | obrigatória | situação, da tabela abaixo |
| `startedAt` | `number` | – | quando começou (`Date.now()`); em andamento ou esperando, mostra o tempo decorrido |
| `duration` | `number` | – | quanto levou, em milissegundos |
| `result` | `ReactNode` | – | o que saiu, em poucas palavras: "3 atrasadas" |
| `detail` | `ReactNode` | – | o que a etapa disse, ou por que falhou; aparece ao abrir |
| `input`, `output` | `unknown` | – | o que a ferramenta recebeu e devolveu; aparecem ao abrir |
| `icon` | `ReactNode` | – | qual é a ferramenta; fica ao lado da marca da situação |
| `onRetry` | `() => void \| Promise<void>` | – | botão "Repetir" |
| `onCancel` | `() => void \| Promise<void>` | – | botão "Cancelar" |
| `steps` | `TraceStep[]` | – | etapas de dentro, como as de um subagent |

`input` e `output` aceitam JSX, texto ou dados. Um objeto com até 12 campos simples vira lista; o resto, JSON. Acima de 20 mil caracteres, mostra o começo e avisa. São mostrados como vieram: tire senhas e chaves antes.

`formatDuration(ms)` devolve o mesmo texto de duração: "850 ms", "1,2 s", "2 min 5 s", "1 h 5 min".

## Estados
| Estado | O que acontece |
|---|---|
| `pending` | círculo tracejado e "Na fila"; aceita cancelar |
| `running` | arco girando, "Em andamento" e o tempo decorrido; aceita cancelar |
| `waiting` | pausa e "Esperando você"; dentro de outra etapa, abre a de fora; aceita cancelar |
| `success` | visto; à vista ficam só o resultado e a duração |
| `error` | X e "Falhou"; a etapa e as de fora já abrem, e a pessoa pode fechar; aceita repetir |
| `timeout` | relógio e "Sem resposta"; avisa que a ação pode ter acontecido; abre como a falha; aceita repetir |
| `denied` | círculo cortado e "Recusado" |
| `cancelled` | quadrado e "Cancelado"; aceita repetir |

- O componente não decide que uma ferramenta demorou demais: mude a etapa para `timeout` quando desistir de esperar. Sem isso, ela fica em andamento, com o tempo correndo.
- Se `onRetry` ou `onCancel` devolver uma promessa, o botão espera por ela. Se ela falhar, aparece "Não deu certo. Tente de novo.".
- Com `summary`, a lista não se recolhe sozinha se houve problema, se a pessoa mexeu nela ou se o ponteiro ou o foco está ali.
- Com `collapse`, esperando, em andamento e com problema ficam sempre à vista, quantas forem. A etapa que a pessoa abriu também.

### De onde vem cada situação
"App": o protocolo não informa, e o sistema decide. Levantamento de dezembro de 2026, na documentação e no código de cada um.

| pingaUI | AI SDK | Mastra | MCP Tasks |
|---|---|---|---|
| `pending` | `input-streaming` | `tool-call-input-streaming-*` | – |
| `running` | `input-available` | `tool-call`, `tool-execution-start` | `working` |
| `waiting` | `approval-requested` | `tool-call-approval`, `tool-call-suspended` | `input_required` |
| `success` | `output-available` | `tool-result` | `completed` |
| `error` | `output-error` | `tool-error` | `failed` |
| `denied` | `output-denied` | `tool-output-denied` | recusa na elicitação |
| `cancelled` | app | `tool-execution-abort` | `cancelled` |
| `timeout` | app | app | app |

Se a conversa parou com a ferramenta em `input-available`, feche a etapa: senão ela gira para sempre.

## Teclado
| Tecla | O que faz |
|---|---|
| Tab | passa pelo resumo, pelas etapas que abrem e pelas ações |
| Enter ou Espaço | abre, fecha ou aciona |
| Setas | rolam a entrada ou a saída longa que está com o foco |

## Acessibilidade
- Cada etapa diz título, resultado, situação e duração.
- O leitor de tela é avisado quando uma etapa de fora espera a pessoa, começa ou dá problema, e quando todas terminam. As de dentro não falam, para não interromper sem parar.
- O tempo decorrido não é anunciado. No lugar dele, a etapa diz a que horas começou.
- Quando o botão em foco some, o foco vai para a etapa.

## Personalizar
Partes de `classNames`: `summary`, `list`, `step`, `row`, `mark`, `icon`, `title`, `result`, `side`, `content`, `data`, `actions` e `hint`. Cada etapa tem `data-status` no `<li>`.

| Variável | Padrão | O que muda |
|---|---|---|
| `--g-trace-row` | 36 px; 28 px em `density="compact"` | altura da linha. No toque, a que abre tem pelo menos 44 px |
| `--g-trace-mark` | 18 px | tamanho da marca e do ícone |
| `--g-trace-gap` | 10 px | espaço entre marca, ícone e título |
| `--g-trace-indent` | alinha com o título | recuo do que abre |
| `--g-trace-padding` | 8 px | respiro da caixa, em `panel` e `flat` |
| `--g-trace-data-height` | 240 px | altura em que a entrada ou a saída passa a rolar |

Cores, cantos e letra vêm do tema: use `applyTheme` no app inteiro ou `PingaTheme` em um trecho.
