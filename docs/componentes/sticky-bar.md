# StickyBar

Cabeçalho ou rodapé preso à tela, a um painel ou a qualquer área que rola. Parado, não tem fundo; vira vidro só quando há conteúdo passando por baixo.

<!-- busca: barra fixa, cabeçalho fixo, rodapé fixo, sticky, header, footer, appbar, topo, salvar, salvando, sem conexão, vidro -->
<!-- peso: StickyBar 4 -->
<!-- grupo: Blocos -->

## Quando usar
- O título e as ações da página, ou o "Salvar" de um formulário longo, precisam continuar à mão.
- A pessoa precisa saber, sem procurar, se o que fez está salvo ou se a conexão caiu.

## Quando não usar
- Conteúdo que cabe na tela: uma linha comum basta.
- Aviso que pede uma ação: use [Alert](alert.md) ou [Toaster](toast.md).

## Uso
```tsx
import { Button, StickyBar } from "pingaui";

<StickyBar as="header" title="Pedidos" end={<Button size="sm">Novo pedido</Button>} />
```

Ponha a barra **direto dentro da área que rola**, antes do conteúdo (ou depois, com `side="bottom"`). Ela descobre sozinha se quem rola é a página ou uma caixa.

### Título grande que passa para a barra
```tsx
<StickyBar as="header" title="Pedidos" collapse />
```

O título aparece grande logo abaixo da barra. Quando sai da tela, o texto passa para ela. O leitor de tela encontra um título só, o grande. Dentro de um painel, use `headingLevel={2}`.

### A linha diz a situação
```tsx
<StickyBar as="footer" side="bottom" status={salvando ? { tone: "busy" } : mudou ? { tone: "warning" } : null} end={<Button>Salvar</Button>} />
```

| `tone` | Linha | Texto padrão |
|---|---|---|
| `busy` | um trecho que corre; pontilhada e parada com movimento reduzido | "Salvando…" |
| `warning` | lisa, com um ponto antes do texto | "Alterações não salvas" |
| `danger` | dupla | "Sem conexão" |
| `success` | lisa e mais forte | "Tudo salvo" |

Use `busy` só enquanto algo está de fato em andamento. Para trocar o texto, passe `label`, ou `labels` para todos.

### Nada fica embaixo da barra
A barra mede a própria altura e avisa a área que rola, que passa a parar âncoras e foco abaixo dela. Na área ficam `--g-sticky-top` e `--g-sticky-bottom`, para você usar:

```css
.menu-lateral { position: sticky; top: var(--g-sticky-top, 0px); }
```

Se o seu CSS já define `scroll-padding`, ele vence: some a variável, como em `scroll-padding-top: calc(var(--g-sticky-top, 0px) + 24px)`.

## Propriedades
### StickyBar
Aceita também os atributos do elemento de fora, menos `title`.

| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `side` | `"top" \| "bottom"` | `"top"` | de que lado fica presa |
| `size` | `"regular" \| "compact"` | `"regular"` | 56 ou 48 px |
| `as` | `"div" \| "header" \| "footer" \| "nav"` | `"div"` | elemento de fora; use `header` e `footer` só na página |
| `start` | `ReactNode` | – | antes do título: voltar, menu |
| `title` | `ReactNode` | – | em uma linha |
| `end` | `ReactNode` | – | ações |
| `children` | `ReactNode` | – | conteúdo próprio, no lugar dos três |
| `collapse` | `boolean` | `false` | título grande que passa para a barra; só com `title` e `side="top"` |
| `headingLevel` | `1 \| 2 \| 3` | `1` com `collapse` | faz do título um cabeçalho |
| `status` | `{ tone, label? } \| null` | – | situação na linha e em texto |
| `labels` | `Partial<StickyBarLabels>` | português | texto de cada `tone` |
| `classNames` | `Partial<Record<StickyBarPart, string>>` | – | uma classe por parte |

## Estados
| Estado | O que acontece |
|---|---|
| nada por baixo | sem fundo, linha nem sombra |
| conteúdo por baixo | vidro, linha e sombra; altura e título não mudam |
| com `status` | a linha muda de cor e de forma, também com nada por baixo |
| mais contraste, cores forçadas ou `material: "solid"` | fundo sólido no lugar do vidro |
| dentro de janela ou menu de vidro | fundo sólido |

## Teclado
Tab passa pelos controles na ordem em que aparecem. Quem recebe o foco pelo teclado nunca fica coberto pela barra.

## Acessibilidade
- A situação é lida quando muda, sem interromper (`role="status"`).
- Em `forced-colors` a linha continua com a forma de cada situação.

## Limites
- Dentro de uma grade com linhas definidas (`grid-template-rows`), a barra ocupa duas linhas: a dela e a de um pixel invisível que percebe a rolagem.
- Em volta da barra, `overflow: hidden` conta como área que rola. Para só recortar, use `overflow: clip`.
- Duas barras no mesmo lado: dê à segunda `style={{ top: 56 }}`.

## Personalizar
Partes de `classNames`: `start`, `title`, `status`, `end`, `line` e `heading`.

| Variável | Padrão | O que muda |
|---|---|---|
| `--g-sticky-bar-height` | `56px`, ou `48px` na compacta | altura |
| `--g-sticky-bar-padding` | `16px` | espaço dos lados |
| `--g-sticky-bar-gap` | `12px` | espaço entre as partes |
| `--g-sticky-bar-title-size` | `15px` | título na barra |
| `--g-sticky-bar-heading-size` | `--g-fs-3xl` | título grande |

Defina as variáveis de altura e espaço na área que rola quando usar `collapse`, para o título grande acompanhar. Cor, forma e letra vêm do tema.
