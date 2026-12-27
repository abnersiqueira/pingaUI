# Questionnaire

Uma pergunta por vez, com caminho que muda conforme a resposta.

<!-- busca: questionário, perguntas, pesquisa, formulário em etapas, triagem, quiz, nps, onboarding -->
<!-- grupo: Escolhas -->

## Quando usar
- Triagem, pesquisa ou configuração inicial, em que cada resposta pode mudar a próxima pergunta.

## Quando não usar
- Poucos campos que a pessoa preenche de uma vez: use um formulário com [Field](field.md) e [RadioGroup](radio-group.md).

## Uso
```tsx
import { Questionnaire } from "pingaui";

<Questionnaire
  questions={[
    { id: "motivo", type: "single", title: "Qual é o motivo do contato?", options: motivos, next: r => r === "elogio" ? "texto" : undefined },
    { id: "itens", type: "multiple", title: "Quais itens?", options: itens },
    { id: "texto", type: "text", title: "Quer contar mais?", required: false },
  ]}
  onComplete={salvar}
/>
```

`next` diz para onde ir: um `id` leva à pergunta, `null` termina, e sem retorno segue a ordem. Ele roda a cada resposta, então só calcule. Se o `id` já foi visitado, a pessoa volta àquele ponto.

`onComplete` recebe só as respostas do caminho seguido. As de um caminho abandonado, e as opcionais em branco, não vão.

## Propriedades
### Questionnaire
Aceita também os atributos de `<form>`, menos `onSubmit` e `children`.

| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `questions` | `Question[]` | obrigatória | a primeira da lista abre o questionário |
| `onComplete` | `(answers: QuestionnaireAnswers) => void \| Promise<void>` | obrigatória | respostas por `id`; texto, ou lista em `multiple` |
| `defaultAnswers` | `QuestionnaireAnswers` | – | respostas que já vêm preenchidas |
| `doneMessage` | `ReactNode` | `"Respostas enviadas. Obrigado!"` | no lugar das perguntas, depois do envio |
| `labels` | `Partial<QuestionnaireLabels>` | português | botões, progresso e erros |

### Question
| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `id` | `string` | obrigatória | chave da resposta |
| `type` | `"single" \| "multiple" \| "text"` | obrigatória | uma opção, várias ou texto livre |
| `title` | `string` | obrigatória | a pergunta |
| `description` | `ReactNode` | – | texto de apoio |
| `options` | `QuestionOption[]` | obrigatória em `single` e `multiple` | `{ value, label, description? }` |
| `placeholder` | `string` | – | em `text` |
| `required` | `boolean` | `true` | `false` deixa seguir sem responder |
| `next` | `(answer, answers) => string \| null \| undefined` | – | próxima pergunta |

## Estados
| Estado | O que acontece |
|---|---|
| sem resposta | ao continuar, diz o que falta e leva o foco à primeira opção |
| enviando | o botão mostra o indicador, e as respostas não mudam |
| falhou | as respostas continuam, e o mesmo botão tenta de novo |
| enviado | `doneMessage` no lugar das perguntas |

## Teclado
| Tecla | O que faz |
|---|---|
| Setas | trocam a opção em `single` |
| Espaço | marca e desmarca em `multiple` |
| Enter | continua, menos no texto livre, em que quebra a linha |

## Acessibilidade
- O foco vai para o título da pergunta nova, e o progresso vem como descrição.
- "Pergunta 2 de 5" só aparece quando nenhuma pergunta desvia o caminho; senão, o total seria um chute.
