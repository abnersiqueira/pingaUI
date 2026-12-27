# CopyButton

Copia um texto e confirma no próprio botão.

<!-- busca: botão, copiar, área de transferência, clipboard -->
<!-- grupo: Ações -->

## Quando usar
- Código, chave, link ou número que a pessoa vai colar em outro lugar.

## Quando não usar
- Baixar ou enviar um arquivo: use [ActionButton](action-button.md).

## Uso
```tsx
import { CopyButton } from "pingaui";

<CopyButton text={pedido.codigo}>Copiar código</CopyButton>
```

O ícone fica à direita do texto. Sem `children`, o botão é só o ícone e pede `aria-label`: `<CopyButton text={chave} aria-label="Copiar chave" />`. A largura não muda, então ele serve ao lado de outro controle e em linha de tabela. Com texto, use `reserveWidth` nesses lugares.

## Propriedades
Aceita também as de [ActionButton](action-button.md), menos `onAction`, `signal`, `actionRef`, `icon` e `successLabel`.

| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `text` | `string` | obrigatória | o que vai para a área de transferência |
| `children` | `ReactNode` | – | texto do botão; sem ele, só o ícone |
| `copiedLabel` | `string` | `"Copiado"` | texto depois de copiar |
| `errorLabel` | `string` | `"Não copiou"` | texto do erro |
| `failureMessage` | `string` | `"Não foi possível copiar. Selecione o texto e copie."` | anunciada a leitores de tela no erro |
| `resetAfterMs` | `number` | `1800` | tempo até voltar a parado |
| `variant` | igual ao Button | `"ghost"` | peso visual |

## Estados
| Estado | O que acontece |
|---|---|
| copiado | mostra "Copiado" por 1,8 s |
| erro | mostra "Não copiou" até nova tentativa |

## Acessibilidade
- "Copiado" e o erro são anunciados a leitores de tela.
- O foco fica no botão, inclusive dentro de uma janela.
- Funciona também em página sem HTTPS, comum em rede interna.
