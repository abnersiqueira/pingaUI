# ActionButton

Botão de ação que espera uma resposta e mostra envio, sucesso e erro sozinho.

<!-- busca: botão, salvar, enviar, carregando -->
<!-- grupo: Ações -->

## Quando usar
- O clique grava, envia ou exclui e leva algum tempo.
- O envio de um formulário, com `type="submit"`.

## Quando não usar
- A ação é imediata: use [Button](button.md).
- O botão alterna entre estados que ficam, como pausar e retomar: use [ActionSwap](action-swap.md).

## Uso
```tsx
import { ActionButton } from "pingaui";

<ActionButton onAction={({ signal }) => salvar(signal)}>Salvar</ActionButton>
```

Se `onAction` lançar um erro, o botão mostra "Tentar de novo". A mensagem do erro é só anunciada a leitores de tela, então lance frases que a pessoa entenda. Para exibi-la, use `onError` (com um [toast](toast.md), por exemplo). Fechar a tela não cancela o envio. Depois de um sucesso, novos cliques são ignorados até voltar a parado.

## Ícone
O ícone fica sempre à direita do texto: seta com o botão parado e, depois, o indicador, o visto ou o alerta. Troque a seta com `icon` quando a ação não leva adiante, como excluir:

```tsx
<ActionButton icon={<Trash2 size={16} strokeWidth={1.75} absoluteStrokeWidth />} onAction={excluir}>Excluir</ActionButton>
```

`icon={null}` tira o ícone do botão parado; os dos outros estados continuam.

## Largura
O botão muda de largura para acompanhar o texto. Se o texto novo não couber em uma linha, a troca é sem animação.

Ao lado de outra ação, como Cancelar no rodapé de uma janela, e em linha de tabela, use `reserveWidth`. Sem isso, o vizinho anda e pode receber o clique errado.

```tsx
<ActionButton reserveWidth onAction={excluir}>Excluir</ActionButton>
<Button variant="ghost">Cancelar</Button>
```

## Em formulários
Com `type="submit"`, o navegador valida (exceto com `noValidate`) e chama `onAction`. O `onSubmit` do `<form>` **não** é chamado.

Com react-hook-form, `handleSubmit` termina normalmente quando os dados são inválidos, o que mostraria "Pronto". Faça a ação falhar nesse caso; quem mostra o problema é o `error` de cada campo:

```tsx
<form noValidate>
  <Field label="Nome" error={errors.nome && "Preencha o nome"} {...register("nome", { required: true })} />
  <ActionButton
    type="submit"
    onAction={() => handleSubmit(salvar, () => { throw new Error("Revise os campos"); })()}
  >
    Salvar
  </ActionButton>
</form>
```

## Propriedades
Aceita também as de [Button](button.md), menos `loading`, `asChild`, `showSpinner` e `onClick`. Com `iconOnly`, os estados aparecem só como ícone e o nome acessível diz qual é.

| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `onAction` | `({ signal }) => void \| Promise<void>` | obrigatória | a ação; se lançar, o botão vai para o estado de erro |
| `icon` | `ReactNode` | seta | ícone à direita do texto com o botão parado; com `iconOnly`, passe o ícone em `children` |
| `signal` | `AbortSignal` | – | cancela de fora, mesmo se o botão já saiu da tela; use um `AbortController` novo por cancelamento, ou `actionRef` |
| `actionRef` | `Ref<ActionButtonHandle>` | – | dá acesso a `actionRef.current.cancel()` |
| `resetAfterMs` | `number` | `2400` | tempo até voltar a parado; 0 mantém o sucesso |
| `onError` | `(error: unknown) => void` | – | recebe o erro |
| `reserveWidth` | `boolean` | `false` | mantém a largura do maior texto |
| `pendingLabel` | `string` | `"Aguarde…"` | texto durante o envio |
| `successLabel` | `string` | `"Pronto"` | texto do sucesso |
| `errorLabel` | `string` | `"Tentar de novo"` | texto do erro |
| `failureMessage` | `string` | `"Não foi possível concluir. Tente de novo."` | anunciada quando o erro não traz mensagem ou vem do navegador (`TypeError`, `DOMException`) |

## Estados
O estado atual fica em `data-state`.

| Estado | O que acontece |
|---|---|
| `idle` | parado, pronto para o clique |
| `pending` | o indicador aparece após 150 ms e dura ao menos 400 ms |
| `success` | volta a parado após `resetAfterMs` |
| `error` | fica até nova tentativa; em formulário, some quando um campo muda |

Cancelar só vale enquanto a ação roda. Se ela já terminou e o indicador cumpre o tempo mínimo, o botão mostra o resultado.

## Os mesmos estados em outro controle
`useAction` é o gancho por trás do botão. Recebe `onAction`, `signal`, `resetAfterMs` e `onError`; devolve `status`, `error`, `busy` (indicador visível), `run()`, `cancel()` e `reset()`.

## Teclado
| Tecla | O que faz |
|---|---|
| Enter ou Espaço | inicia a ação; manter a tecla pressionada conta uma vez, também num campo do formulário |

## Acessibilidade
- A espera, o sucesso e o erro são anunciados a leitores de tela.
- Com `aria-label`, o nome começa pelo texto visível de cada estado: "Tentar de novo Excluir Ana".
- O foco fica no botão em todos os estados.
- Com movimento reduzido, a largura troca sem animar e a seta só esmaece.
