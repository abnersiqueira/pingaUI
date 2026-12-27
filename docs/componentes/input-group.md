# InputGroup

Campo de texto com prefixo, sufixo, ícone ou botão dentro da borda.

<!-- busca: prefixo, sufixo, addon, campo com ícone, campo com botão -->
<!-- grupo: Campos -->

## Quando usar
- Uma parte fixa do valor precisa aparecer: `https://`, `%`, `kg`.
- Uma ação pertence ao campo: copiar, gerar, limpar.

## Quando não usar
- CPF, CNPJ, telefone, CEP ou valor em R$: use o campo de cada um, como o [CpfField](cpf-field.md) e o [MoneyField](money-field.md).
- Senha com botão de mostrar: use [PasswordField](password-field.md).
- Busca com botão de limpar: use [SearchField](search-field.md).

## Uso
```tsx
import { InputGroup } from "pingaui";

<InputGroup label="Endereço da loja" start="https://" end=".com.br" />
```

O prefixo e o sufixo não entram no valor do campo. Dentro dele, use botões `size="sm"`.

## Propriedades
Aceita também o que o [Field](field.md) aceita: `help`, `error`, `requiredLabel` e os atributos de `<input>`. O `ref` aponta para o `<input>`.

| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `label` | `ReactNode` | obrigatória | rótulo do campo |
| `start` | `ReactNode` | – | dentro da borda, antes do texto |
| `end` | `ReactNode` | – | dentro da borda, depois do texto |

## Estados
| Estado | O que acontece |
|---|---|
| foco | o anel fica em volta da caixa toda; no botão, só em volta dele |
| `error` | borda e mensagem em vermelho, como no Field |
| `readOnly` | fundo de leitura; dá para focar e copiar |
| `disabled` | a caixa toda esmaece. Desative também os botões que não devem funcionar |

## Teclado
| Tecla | O que faz |
|---|---|
| Tab | passa pelo campo e pelos botões, na ordem em que aparecem |

## Acessibilidade
- Texto em `start` e `end` entra na descrição do campo. Ícone e botão, não.
- Apertar o texto ou o ícone põe o cursor no campo.
