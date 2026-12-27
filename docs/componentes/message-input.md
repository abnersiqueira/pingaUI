# MessageInput

Entrada de mensagem para conversar com IA ou com clientes: texto que cresce, anexos, menções, comandos, enviar e parar.

<!-- busca: mensagem, chat, conversa, compositor, prompt, anexo, menção, comando, enviar, parar, nota interna, rascunho, atendimento -->
<!-- peso: MessageInput 15 -->
<!-- grupo: IA -->

## Quando usar
- Conversa com um robô: perguntar, anexar, parar a resposta.
- Atendimento: responder ao cliente, deixar nota para a equipe, avisar que o canal fechou.

## Quando não usar
| Preciso de | Use |
|---|---|
| Enviar mensagem, com anexo, parar, rascunho ou nota | `MessageInput` |
| Citar pessoas e canais em um comentário ou descrição que se salva com o resto do formulário | [MentionInput](mention-input.md) |
| Texto longo com rótulo, ajuda e erro, sem citar ninguém | [Textarea](textarea.md) |

## Uso
```tsx
import { MessageInput } from "pingaui";

<MessageInput
  key={conversa.id}
  defaultValue={conversa.rascunho}
  onDraftChange={guardarRascunho}
  onSend={mensagem => api.enviar(conversa.id, mensagem)}
  responding={respondendo}
  onStop={parar}
/>
```

- **O campo só esvazia se `onSend` der certo.** Se a promessa falhar, texto e anexos continuam, com "Tentar de novo". Resolva quando o servidor aceitar a mensagem, e não quando a resposta da IA terminar.
- **Para trocar de conversa, troque a `key`.** Texto, anexos e o desfazer são de uma conversa só. Um anexo que estava subindo é cancelado pelo `signal`: se quiser avisar antes, leia `actionRef.current.uploading`.
- **O rascunho é seu.** O componente avisa em `onDraftChange` e não grava nada. Prefira guardar no servidor: o `localStorage` fica no computador, com dado de cliente dentro.
- **Guarde `triggers`, `labels`, `classNames` e as funções fora do render** (ou em `useMemo` e `useCallback`). Com as mesmas propriedades, a entrada não redesenha quando a conversa em volta muda. O texto que chega da IA deve ficar no próprio componente da resposta.

### Menções e comandos
```tsx
const gatilhos: MessageTrigger[] = [
  { char: "@", label: "Pessoas", items: (busca, signal) => api.pessoas(busca, signal) },
  { char: "/", label: "Comandos", items: comandos, onSelect: comando => abrir(comando.id) },
];
```

Sem `onSelect`, escolher põe uma menção no texto. Com ele é um comando: apaga o que foi digitado e avisa. A lista abre só no começo de uma palavra, então e-mail, endereço, data e "e/ou" não a abrem. A busca ignora acento quando `items` é uma lista; quando é função, quem busca é o seu servidor.

### Celular
Com o teclado aberto, a entrada sobe só o que ele cobriria. No Android, a página pode encolher junto: `<meta name="viewport" content="width=device-width, interactive-widget=resizes-content">`. No toque, Enter quebra a linha e o envio é pelo botão.

## Propriedades
### MessageInput
Aceita também os atributos de `<div>`, menos `children`. `ref` aponta para a caixa de fora.

| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `onSend` | `(draft) => void \| Promise<void>` | obrigatória | envia; falhar mantém tudo no campo |
| `defaultValue` | `MessageDraft` | – | rascunho inicial |
| `onDraftChange` | `(draft) => void` | – | a cada mudança; nunca ao montar |
| `responding` | `boolean` | `false` | a IA está respondendo |
| `onStop` | `() => void` | – | mostra "Parar resposta" enquanto `responding` |
| `sendWhileResponding` | `boolean` | `false` | permite enviar durante a resposta; a fila é sua |
| `submitOn` | `"enter" \| "mod-enter"` | `"enter"` | que tecla envia |
| `triggers` | `MessageTrigger[]` | – | listas de `@`, `/` e `#` |
| `onUpload` | `(file, { onProgress, signal }) => Promise<R>` | – | sobe um arquivo; sem ela, não há anexos |
| `accept`, `maxSize`, `maxFiles` | `string`, bytes, número | – | o que passa disso aparece com o motivo |
| `onReject` | `(files: MessageRejection[]) => void` | – | arquivos recusados, com `reason` |
| `maxLength` | `number` | – | avisa e bloqueia o envio; não corta. Conta como o `length` do JavaScript |
| `mode`, `onModeChange` | `"reply" \| "note"` | `"reply"` | resposta ou nota interna; com `onModeChange`, a escolha aparece |
| `closed` | `{ reason, actionLabel?, onAction? }` | – | uma linha de 52 px no lugar do texto; com `onModeChange`, a nota interna continua a um clique |
| `onVoice` | `() => void` | – | mostra o botão de áudio |
| `placeholder` | `string` | `"Escreva uma mensagem"` | |
| `actions`, `actionsEnd` | `ReactNode` | – | ações à esquerda, depois do anexo, e à direita, antes de enviar |
| `sendIcon` | `ReactNode` | seta | ícone do botão de enviar |
| `renderOption` | `(item, { active, query }) => ReactNode` | – | desenho de cada opção |
| `renderAttachment` | `(attachment, { remove, retry }) => ReactNode` | – | desenho de cada anexo |
| `inputProps` | atributos de `<textarea>` | – | `id`, `name`, `autoFocus`, `spellCheck`… |
| `actionRef` | `Ref<MessageInputHandle>` | – | comandos de fora |
| `appearance` | `"panel" \| "flat" \| "none" \| "glass"` | `"panel"`; na `Conversation`, `"glass"` | caixa, sem caixa, ou de vidro, para flutuar sobre o conteúdo |
| `classNames` | uma classe por parte | – | ver [Personalizar](#personalizar) |
| `labels` | `Partial<MessageInputLabels>` | português | todos os textos; `sendError` recebe o erro |

### MessageDraft
| Propriedade | Tipo | Descrição |
|---|---|---|
| `text` | `string` | no envio, sem espaço nas pontas |
| `mentions` | `{ id, label, start, end }[]` | posições em `text`; o trecho começa pelo gatilho: `@Ana Souza` |
| `attachments` | `{ id, name, ref }[]` | só os que já subiram; `ref` é o que `onUpload` devolveu |

### MessageTrigger
| Propriedade | Tipo | Descrição |
|---|---|---|
| `char` | `"@" \| "/" \| "#"` | o que abre a lista |
| `label` | `string` | nome da lista |
| `items` | `MessageTriggerItem[] \| (query, signal) => Promise<…>` | `{ id, label, description?, icon? }`; mostra até 50 |
| `onSelect` | `(item) => void` | com ele, é comando |

### MessageInputHandle
| Método | O que faz |
|---|---|
| `focus()` | leva o cursor ao texto |
| `insertText(text, "replace" \| "append")` | escreve como a pessoa: Ctrl+Z desfaz. Serve para usar uma sugestão de resposta |
| `attach(files)` | anexa arquivos soltos em outro lugar da tela |
| `uploading` | quantos anexos estão subindo |

## Estados
| Estado | O que acontece |
|---|---|
| resposta em curso | aparece Parar, ao lado de Enviar, que não sai do lugar; Enter explica por que não envia. Nota interna continua podendo |
| enviando | o texto fica; o que for digitado a mais continua depois. Um envio rápido não mostra o indicador |
| envio recusado | aviso com "Tentar de novo"; texto, menções e anexos ficam |
| anexo subindo ou com falha | bloqueia o envio, e a linha dos anexos diz por quê |
| arquivo recusado | cada um aparece com o motivo; os outros entram |
| passou do limite | contador em vermelho com "12 a mais" |
| nota interna | borda tracejada, "Só a equipe vê" e "Salvar nota" |
| encerrada | motivo, nota interna e ação em uma linha; o rascunho não se perde |
| de vidro | uma linha de 52 px, com os botões ao lado do texto, até ele crescer; com `actions` ou `actionsEnd`, duas |

## Teclado
| Tecla | O que faz |
|---|---|
| Enter | envia, ou quebra a linha no toque e com `submitOn="mod-enter"` |
| Shift+Enter | quebra a linha |
| Ctrl+Enter ou Cmd+Enter | envia, sempre |
| ↑ ↓ | com a lista aberta, muda a opção |
| Enter ou Tab | com a lista aberta, escolhe |
| Esc | fecha só a lista |
| Backspace ou Delete | na ponta de uma menção, apaga ela inteira |
| Ctrl+Z ou Cmd+Z | desfaz também menção, comando e `insertText` |

## Acessibilidade
- É um `<textarea>` comum: sem o papel `combobox`, que não vale nele. A opção ativa e a contagem chegam ao leitor de tela.
- Enter que confirma acento, japonês ou chinês não envia.
- Dentro de uma conversa que já anuncia as mensagens, "Mensagem enviada" não é dita de novo, e o resto é dito pela voz da conversa.
- Se um botão em foco some, o foco volta ao texto; no toque, à caixa, para o teclado não abrir sozinho.

## Personalizar
Cor e canto seguem o tema: use `PingaTheme` ou `applyTheme`.

| Variável | Padrão | O que muda |
|---|---|---|
| `--g-message-input-min-height` | `40px` | altura do campo vazio |
| `--g-message-input-max-height` | `200px`; de vidro, `188px` | até onde cresce; nunca passa de 40% do que se vê |
| `--g-message-input-radius` | `22px` × forma; de vidro, `18px` | canto da caixa |
| `--g-message-input-button-size` | `38px` | lado dos botões; no toque, 44 px ou mais |
| `--g-message-input-send-radius` | pílula | forma do botão de enviar |

Partes de `classNames`: `modes`, `notice`, `attachments`, `attachment`, `field`, `input`, `closed`, `bar`, `actions`, `actionsEnd`, `attach`, `voice`, `counter`, `stop`, `send`, `list`, `option`.

De vidro, só o material e o raio mudam: as variáveis e as partes são as mesmas. Use fora da `Conversation` apenas quando a entrada flutua sobre conteúdo que rola.

A lista de sugestões fica junto da caixa e cabe no espaço à vista. Se a entrada estiver em uma área baixa que corta o conteúdo, ela encolhe até 96 px: deixe espaço acima.
