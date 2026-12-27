# EmojiPicker

Escolha de emoji com busca em português, usados há pouco e tom de pele.

<!-- busca: emoji, emoticon, figurinha, carinha, reação, smile -->
<!-- grupo: Escolhas -->

## Quando usar
- Pôr um emoji em uma mensagem, em um nome ou em uma reação com qualquer emoji.

## Quando não usar
- Meia dúzia de reações fixas: use [Reactions](reactions.md).

## Uso
```tsx
import { Button, EmojiPicker, Popover, PopoverContent, PopoverTrigger } from "pingaui";

<Popover>
  <PopoverTrigger asChild><Button variant="ghost" iconOnly aria-label="Escolher emoji">🙂</Button></PopoverTrigger>
  <PopoverContent><EmojiPicker onSelect={inserir} /></PopoverContent>
</Popover>
```

Dentro de um Popover, a busca recebe o foco ao abrir, e no celular isso chama o teclado. Para evitar, passe `onOpenAutoFocus={e => e.preventDefault()}` ao `PopoverContent`.

Os emojis são um arquivo de 37 KB comprimidos, que só chega quando o seletor aparece pela primeira vez.

Guardar os usados há pouco e o tom de pele é do sistema: receba em `onSelect` e `onSkinToneChange`, e devolva em `recent` e `skinTone`. `recent` só é lido quando o seletor aparece, para a grade não andar sob o ponteiro.

## Propriedades
Aceita também os atributos de `<div>`, menos `children`.

| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `onSelect` | `(emoji: string, details: { name: string }) => void` | obrigatória | o emoji, já com o tom, e o nome em português |
| `recent` | `string[]` | – | primeiro grupo, do mais novo ao mais antigo |
| `skinTone` | `0 \| 1 \| 2 \| 3 \| 4 \| 5` | – | 0 é o amarelo; de 1 a 5, da pele clara à escura |
| `defaultSkinTone` | `EmojiSkinTone` | `0` | tom inicial, sem controle do sistema |
| `onSkinToneChange` | `(tone: EmojiSkinTone) => void` | – | avisa a troca de tom |
| `labels` | `Partial<EmojiPickerLabels>` | português | textos, categorias e tons |

## Estados
| Estado | O que acontece |
|---|---|
| carregando | indicador no lugar da grade; já dá para digitar a busca |
| falhou | diz e oferece tentar de novo |
| sem resultado | diz, e o texto continua no campo |

## Teclado
| Tecla | O que faz |
|---|---|
| Seta para baixo, na busca | entra na grade |
| Setas | andam pela grade; acima da primeira linha, voltam à busca |
| Home e End | começo e fim da linha |
| Page Up e Page Down | categoria anterior e próxima |
| Enter | escolhe; na busca, escolhe o primeiro resultado |
| Uma letra, na grade | volta à busca |
| Esc | limpa a busca; vazia, fecha a camada em volta |

## Acessibilidade
- O nome de cada emoji é o oficial em português, e a quantidade de resultados é anunciada.
- Quem desenha o emoji é o aparelho: o Windows mostra as bandeiras como letras. Entram só os emojis até a versão 15, de 2022.
