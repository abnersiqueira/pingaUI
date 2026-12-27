# Toolbar

Barra de ferramentas, parada ou flutuando, que vira os controles da ferramenta escolhida em vez de abrir uma janela.

<!-- busca: barra de ferramentas, editor, quadro, mapa, fluxo, documento, formatação, flutuante, vidro, teclado, mais -->
<!-- peso: Toolbar 9 -->
<!-- grupo: Ações -->

## Quando usar
- Várias ações sobre o mesmo conteúdo, usadas o tempo todo: editor de texto, quadro, mapa, documento, fluxo.
- Uma ferramenta precisa de um ou mais controles, como buscar, comentar ou mudar a letra.

## Quando não usar
- Duas ou três ações soltas: use [ButtonGroup](button-group.md).
- Filtros de uma lista: use [FilterToolbar](filter-toolbar.md).
- Só trocar de opção: use [ToggleGroup](toggle-group.md), que também cabe dentro da barra.

## Uso
```tsx
import { Toolbar, ToolbarButton, ToolbarGroup, ToolbarPanel, ToolbarSeparator } from "pingaui";
import { Bold, Search, Undo2 } from "lucide-react";

export default () => (
  <Toolbar label="Formatação">
    <ToolbarGroup label="Histórico" priority={1}>
      <ToolbarButton label="Desfazer" shortcut="Ctrl+Z" icon={<Undo2 />} onClick={() => {}} />
    </ToolbarGroup>
    <ToolbarSeparator />
    <ToolbarGroup label="Estilo">
      <ToolbarButton label="Negrito" icon={<Bold />} pressed={false} onClick={() => {}} />
    </ToolbarGroup>
    <ToolbarPanel value="buscar" label="Buscar" icon={<Search />}>
      <input type="text" aria-label="Buscar no texto" placeholder="Buscar" />
    </ToolbarPanel>
  </Toolbar>
);
```

### Flutuando
`floating` prende a barra a um lado do elemento em volta, que precisa de `position: relative`. Ela é de vidro, e só ela pega o clique: o resto da área continua livre.

```tsx
<div style={{ position: "relative", height: 420 }}>
  <div style={{ height: "100%", overflow: "auto", paddingBottom: "var(--g-toolbar-bottom)", scrollPaddingBottom: "var(--g-toolbar-bottom)" }}>…</div>
  <Toolbar label="Quadro" floating placement="bottom">…</Toolbar>
</div>
```

A barra escreve no elemento em volta quanto ocupa do lado em que está: `--g-toolbar-top`, `--g-toolbar-bottom`, `--g-toolbar-left` ou `--g-toolbar-right`. Use no espaço interno e no `scroll-padding` da área que rola, para nada ficar escondido embaixo dela.

### A barra vira a ferramenta
Escolher um `ToolbarPanel` troca o conteúdo da barra pelos controles dele, com "Voltar". A borda presa não sai do lugar. Um painel dentro de outro abre mais um nível, e o nome dele em `activePanel` leva o caminho: `"texto/cor"`.

Se o painel aberto sai da tela, a barra volta um nível e avisa em `onActivePanelChange`. Aberta de fora, por `activePanel`, a barra não puxa o foco de quem está em outro lugar: para um atalho como Ctrl+F, ponha `autoFocus` no campo.

### Sem espaço
Os grupos que não cabem vão para o menu "Mais", do menor `priority` ao maior. O menu lê os botões do grupo, e por isso aceita também um `ToggleGroup`. Não saem da barra os grupos com campo ou com menu próprio, nem o que está fora de um `ToolbarGroup`.

## Propriedades
### Toolbar
| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `label` | `string` | obrigatória | nome da barra |
| `floating` | `boolean` | `false` | flutua, de vidro, presa a um lado |
| `placement` | `"top" \| "bottom" \| "left" \| "right"` | `"bottom"` | o lado, quando flutua |
| `align` | `"start" \| "center" \| "end"` | `"start"`; `"center"` flutuando | lugar ao longo do lado |
| `orientation` | `"horizontal" \| "vertical"` | pelo lado | flutuando à esquerda ou à direita, vertical; no resto, horizontal |
| `appearance` | `"panel" \| "flat" \| "none"` | `"none"` | superfície da barra parada |
| `activePanel`, `defaultActivePanel` | `string \| null` | – | ferramenta aberta |
| `onActivePanelChange` | `(panel: string \| null) => void` | – | |
| `labels` | `{ back?, more? }` | `"Voltar"`, `"Mais"` | textos |
| `classNames` | `Partial<Record<ToolbarPart, string>>` | – | uma classe por parte |

### ToolbarGroup
| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `label` | `string` | obrigatória | nome do grupo |
| `priority` | `number` | `0` | o menor sai antes; no empate, o último |

### ToolbarButton
| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `label` | `string` | obrigatória | nome, dica e linha do menu "Mais" |
| `icon` | `ReactNode` | – | |
| `pressed` | `boolean` | – | com ela, o botão liga e desliga |
| `showLabel` | `boolean` | `false` | o nome ao lado do ícone |
| `shortcut` | `string` | – | texto do atalho na dica e no menu; quem ouve a tecla é o sistema |
| `disabled` | `boolean` | `false` | não age, mas continua na fila das setas |

### ToolbarPanel
As de `ToolbarButton`, menos `pressed`, e:

| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `value` | `string` | obrigatória | identifica a ferramenta |
| `children` | `ReactNode` | obrigatória | os controles dela |

`ToolbarSeparator` some quando o grupo de um dos lados vai para "Mais". Todas aceitam `className`, `style`, `ref` e os atributos do elemento.

## Teclado
A barra toda é uma parada de Tab, com o que estiver dentro dela, e lembra o último controle usado.

| Tecla | O que faz |
|---|---|
| Tab | entra na barra e sai dela |
| ← → | andam entre os controles; na vertical, ↑ ↓ |
| Home, End | primeiro e último |
| Enter ou Espaço | aciona; em uma ferramenta, abre |
| Esc | volta um nível e devolve o foco à ferramenta, ou a "Mais", se ela está lá |

Em um campo de texto, as setas, Home e End são do campo; a seta só passa ao vizinho com o cursor na ponta do texto. Um campo que usa todas as setas, como número ou lista, sai pelo Tab, para o controle ao lado.

## Acessibilidade
- O segundo clique de um clique duplo não aciona o controle novo que ficou no mesmo ponto, nem o Enter segurado.
- Com movimento reduzido, a barra muda de tamanho na hora. Com menos transparência ou mais contraste, ela é sólida.
- Em toque, os botões têm 44 px.

## Personalizar
Partes de `classNames`: `bar` (a caixa), `panel`, `back`, `more` e `menu`. `className` e `style` vão para a área em volta da barra, que diz até onde ela cresce.

Um `<input>` ou `<textarea>` sem classe ganha o desenho da barra; com classe, fica como veio.

| Variável | Padrão | O que muda |
|---|---|---|
| `--g-toolbar-button` | `36px` | altura dos controles; em toque, nunca menos de 44 px |
| `--g-toolbar-padding` | `4px` | folga da barra |
| `--g-toolbar-gap` | `2px` | espaço entre controles |
| `--g-toolbar-radius` | `var(--g-radius)` | canto da barra |
| `--g-toolbar-button-radius` | `var(--g-radius-sm)` | canto dos controles |
| `--g-toolbar-offset` | `12px` | distância das bordas; em tela cheia no celular, `max(12px, env(safe-area-inset-bottom))` |
| `--g-toolbar-panel` | `264px` | largura máxima da ferramenta aberta em barra vertical |
