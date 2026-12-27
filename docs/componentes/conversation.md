# Conversation

Conversa com IA e pessoas: segue a resposta que chega, respeita quem está lendo e aguenta milhares de mensagens.

<!-- busca: conversa, chat, mensagem, ia, assistente, streaming, histórico, atendimento, balão, bot -->
<!-- peso: Conversation 15 -->
<!-- grupo: IA -->

## Uso
```tsx
import { Conversation, type ConversationMessage } from "pingaui";

const mensagens: ConversationMessage[] = [
  { id: "1", role: "user", createdAt: "2026-12-26T14:00:00Z", content: "Quem está com a mensalidade atrasada?" },
  { id: "2", role: "assistant", createdAt: "2026-12-26T14:00:04Z", content: "Três clientes. A Padaria Aurora é a mais antiga: venceu há 12 dias." },
];

export default () => <div style={{ height: 420, width: "100%" }}><Conversation conversationId="cobrancas" title="Cobranças" messages={mensagens} /></div>;
```

As mensagens são suas: o componente mostra a lista que recebe e avisa pelo `on…` o que a pessoa pediu. Dê uma altura à caixa em volta. Sem altura, a conversa cresce até a altura da tela e rola por dentro.

### Resposta chegando
Acrescente a mensagem com `status: "running"` e troque o `content` a cada pedaço, sempre com um objeto novo só nessa mensagem. As outras precisam continuar sendo os mesmos objetos: é assim que só a ativa redesenha.

```tsx
setMensagens(ms => ms.map(m => (m.id === id ? { ...m, content: m.content + pedaco } : m)));
```

O id provisório pode virar o definitivo a qualquer momento: a linha continua a mesma, sem pular nem contar como nova.

### Resposta formatada, etapas e fontes
Por padrão o conteúdo é texto simples. `renderMessage` põe qualquer coisa no lugar: a resposta formatada, um `Trace` com as etapas, uma lista de `Item`. Escreva a função fora do componente ou com `useCallback`: se ela muda a cada render, todas as linhas à vista redesenham a cada pedaço de texto.

```tsx
const conteudo = (m: ConversationMessage) => m.role === "assistant" ? <SuaRespostaFormatada texto={m.content} /> : m.content;

<Conversation conversationId={id} messages={mensagens} renderMessage={conteudo} />
```

A conversa já mostra "Respondendo", a falha e a interrupção no pé da mensagem, e é ela que fala com o leitor de tela. Se o componente de dentro também mostra a situação, desligue a dele. Se o conteúdo não é o próprio `content`, diga em `getText` qual texto copiar, buscar e anunciar.

### Barras de vidro
O cabeçalho e a entrada flutuam, e as mensagens rolam por baixo dos dois. A lista guarda o espaço deles sozinha: o fim, o foco e o achado da busca nunca param embaixo de uma barra. No começo da conversa o cabeçalho não tem material, porque não há nada embaixo dele. Com `chrome="docked"` os dois ficam fora da área que rola, sólidos: prefira em telas muito baixas ou quando a conversa está dentro de outra peça que já flutua.

### Entrada de mensagem
Vai em `composer`. O `MessageInput` vira a própria peça de vidro, sem você pedir; se passar `appearance` nele, vale a sua. Qualquer outro conteúdo ganha uma moldura de vidro com 8 px de folga: não ponha borda nem fundo seus. Quando a entrada cresce, ganha anexo ou sobe com o teclado do celular, o fim da conversa continua à vista, e quem está lendo acima não sai do lugar. A mensagem nova com o papel de `ownRole` leva a lista ao fim, mesmo que a pessoa esteja lendo acima.

### Histórico longo
Passe `hasOlder` e `onLoadOlder`. O pedido sai sozinho perto do topo, uma vez por leva, e também pelo botão. Ponha as antigas no começo de `messages`: o que a pessoa lê não sai do lugar.

### Trilho de momentos
`moments` marca na borda da área que rola onde algo aconteceu: a IA passou para uma pessoa, uma aprovação espera, há uma nota, um arquivo ou mensagens não lidas. Cada tipo tem uma forma. Passar o mouse diz o quê e quando, e o clique leva até lá; momentos próximos viram uma marca com a quantidade, e cada clique leva ao seguinte. Os achados da busca entram sozinhos. No toque, a mesma lista abre por um botão no cabeçalho.

```tsx
const momentos: ConversationMoment[] = [
  { id: "a1", messageId: "m151", kind: "handoff", label: "A IA passou para Ana Souza" },
  { id: "a2", messageId: "m190", kind: "approval", label: "Reembolso espera aprovação" },
];

<Conversation conversationId={id} messages={mensagens} moments={momentos} />
```

Crie a lista fora do componente ou com `useMemo`. Um momento cuja mensagem ainda não foi carregada não aparece. Com `moments={[]}`, o trilho mostra só os achados da busca.

### Variações
Cada mensagem diz em que versão está: `version: { index: 1, count: 3 }` aparece como "2 de 3". Em `onVersionChange`, troque `messages` pelo caminho daquela versão. A conversa recebe só o caminho visível, nunca a árvore.

## Quando usar
- Conversa com IA, com ou sem pessoas junto, e atendimento em que a IA passa para alguém.
- Histórico longo, ou resposta que chega aos poucos.

## Quando não usar
- Conversa curta entre pessoas, com anexos, reações e "lida": use `ChatThread`, que já traz a entrada de mensagem. Ele monta todas as mensagens, então pesa com milhares.
- Só as etapas que a IA executou, sem conversa: `Trace`.
- Registro do que aconteceu, sem resposta: `Timeline`.

## Propriedades
### Conversation
| Propriedade | Tipo | Padrão |
|---|---|---|
| `conversationId` | `string`. Trocar reinicia a rolagem e a contagem de novas | obrigatória |
| `messages` | `ConversationMessage[]`, da mais antiga para a mais nova | obrigatória |
| `label` | `string`, nome da região para o leitor de tela | `"Conversa"` |
| `title`, `actions` | `ReactNode`, no cabeçalho | – |
| `composer` | `ReactNode`, no pé | – |
| `ownRole` | `"user" \| "assistant" \| "operator" \| "system"`, de quem está usando | `"user"` |
| `loading`, `error`, `onRetry` | `boolean`, `unknown`, `() => void` | – |
| `empty` | `ReactNode` | `"Nenhuma mensagem ainda"` |
| `hasOlder` | `boolean`. `false` mostra "Começo da conversa"; sem ela, nada aparece no topo | – |
| `loadingOlder`, `olderError`, `onLoadOlder` | `boolean`, `unknown`, `() => void` | – |
| `onEdit` | `(id, content) => void \| Promise<void>`. Se a promessa falha, o texto continua na tela | – |
| `onRegenerate` | `(id) => void` | – |
| `onContinue` | `(id) => void`, na resposta cortada pelo limite | – |
| `onResend` | `(id) => void`, na mensagem própria que falhou | – |
| `onVersionChange` | `(id, index) => void` | – |
| `onFeedback` | `(id, "up" \| "down") => void` | – |
| `copyable` | `boolean` | `true` |
| `search` | `boolean` | acima de 100 mensagens |
| `controls` | `Ref<ConversationHandle>`: `focus()`, `scrollToEnd()`, `scrollToMessage(id)`, `openSearch()`. `focus()` leva à entrada ou, se ela não aceita texto, às mensagens | – |
| `moments` | `{ id, messageId, label, kind }[]`, com `kind` `"handoff" \| "approval" \| "note" \| "file" \| "unread"`. Sem ela, não há trilho | – |
| `variant` | `"mixed" \| "bubbles" \| "text"`. `mixed`: IA em texto corrido e pessoas em balão | `"mixed"` |
| `sides` | `{ user?, assistant?, operator?, system? }`, cada um `"start" \| "end"` | `ownRole` em `end` |
| `avatars` | `boolean` | `false` |
| `appearance` | `"panel" \| "flat" \| "none"` | `"panel"` |
| `chrome` | `"floating" \| "docked"`. Cabeçalho e entrada em vidro sobre as mensagens, ou fora da área que rola, sólidos | `"floating"` |
| `classNames`, `labels` | por parte, por texto | – |
| `renderMessage`, `renderAvatar`, `renderActions` | `(message) => ReactNode` | – |
| `renderDay` | `(day: Date) => ReactNode` | – |
| `getText` | `(message) => string`, para copiar, buscar e anunciar | `content` |
| `estimateHeight` | `(message) => number`, altura provável em px. Deixa a barra de rolagem mais estável quando o conteúdo é próprio | – |

As ações só aparecem se você passar a função delas. `ref` e as demais propriedades vão para a `section`.

### ConversationMessage
| Propriedade | Tipo | Padrão |
|---|---|---|
| `id` | `string` | obrigatória |
| `role` | `"user" \| "assistant" \| "operator" \| "system"` | obrigatória |
| `content` | `string` | obrigatória |
| `createdAt` | `Date \| string \| number` | obrigatória |
| `author` | `{ name: string; avatar?: string }` | – |
| `status` | `"pending" \| "running" \| "success" \| "error" \| "cancelled" \| "interrupted" \| "truncated"` | `"success"` |
| `version` | `{ index: number; count: number }`, com `index` a partir de 0 | – |
| `feedback` | `"up" \| "down"` | – |

A mensagem pode ter campos seus: `renderMessage` recebe o mesmo tipo que você passou em `messages`.

## Estados
| Situação | O que aparece |
|---|---|
| Carregando, sem mensagens | Esqueleto |
| Vazia | `empty` |
| Erro sem mensagens | Aviso no meio, com "Tentar de novo" |
| Erro com mensagens | Aviso no topo; as mensagens continuam |
| Falha nas antigas | Aviso e botão no começo da lista |
| `pending`, `running` | "Enviando…" na própria, "Respondendo" na da IA |
| `error` | "Não foi enviada" e "Enviar de novo" na própria; "A resposta falhou" e "Tentar de novo" na da IA |
| `cancelled`, `interrupted` | O texto que chegou continua, com o motivo e "Tentar de novo" |
| `truncated` | O texto que chegou continua, com "Continuar" |
| Lendo acima | Botão "Ir para o fim", "3 novas mensagens" ou "Resposta chegando" |

## Teclado e leitor de tela
| Tecla | O que faz |
|---|---|
| Setas, Page Up, Page Down, Home, End | Rolam, com o foco na lista |
| Ctrl+Enter ou ⌘+Enter | Salva a edição |
| Esc | Cancela a edição ou fecha a busca |
| Enter, Shift+Enter | Na busca, vai ao resultado de cima ou ao de baixo |
| ↑ ↓, Home, End | No trilho, uma parada de Tab só, mudam de marca |
| Enter | No trilho, vai ao momento; de novo, ao seguinte da mesma marca |

A resposta é anunciada duas vezes: "Respondendo" e, no fim, o texto. Se for longa, só o primeiro parágrafo e "Resposta pronta". Nada é lido a cada pedaço, e carregar antigas ou rolar não fala nada. O `Approval` e o `MessageInput` de dentro falam pela voz da conversa, uma coisa de cada vez.

## Cuidados
- Acima de 100 mensagens só as que estão perto da vista ficam na página, e o Ctrl+F do navegador não acha o resto. Por isso a busca própria aparece sozinha. Ela só procura no que já está em `messages`.
- A linha com foco, a que está sendo editada e o trecho selecionado continuam na página ao rolar. A impressão leva a lista inteira.
- No servidor saem o cabeçalho e a entrada; as mensagens entram no navegador, porque "Hoje" e "Ontem" dependem do fuso de quem lê.

## Personalizar
O tema muda cor, canto e fonte. `className` muda o conjunto, `classNames` muda uma parte, e as funções `render…` trocam o conteúdo.

Partes de `classNames`: `header`, `list`, `older`, `day`, `message`, `avatar`, `author`, `content`, `footer`, `notice`, `jump`, `composer`, `moments` e `moment`.

| Variável | O que muda | Padrão |
|---|---|---|
| `--g-conversation-height` | Altura | `100%` |
| `--g-conversation-max-height` | Altura máxima | `100dvh` |
| `--g-conversation-width` | Largura da coluna de leitura | `640px` |
| `--g-conversation-bubble` | Largura máxima do balão | `84%` |
| `--g-conversation-pad` | Espaço dos lados | `20px` |
| `--g-conversation-gap` | Espaço entre uma pessoa e outra | `10px` |
| `--g-conversation-text` | Tamanho do texto | `15px` |

O vidro segue o tema: com `material="solid"`, menos transparência ou mais contraste, as barras ficam sólidas no mesmo lugar.

Textos em `labels`. A data e a hora também: `day(date, thisYear)` e `time(date)`.
