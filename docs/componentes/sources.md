# Sources e Citation

De onde saiu cada afirmação da resposta: a citação no texto, o painel com o trecho e a lista de fontes.

<!-- busca: fontes, fonte, citação, referência, origem, trecho, ia, resposta, link, rag, bibliografia -->
<!-- peso: Sources 5, Citation 1.5 -->
<!-- grupo: IA -->

## Quando usar
- Mostrar em que documento, página ou registro a IA se baseou, afirmação por afirmação.
- Dizer que uma fonte mudou, saiu do ar ou está fechada para a pessoa.

## Quando não usar
- Um link comum no texto: use `<a>`.
- O que a IA fez para responder, passo a passo: use [Trace](trace.md).
- Prévia de uma pessoa ou de um link ao passar o ponteiro: use [HoverCard](hover-card.md).

## Uso
```tsx
import { Citation, Sources } from "pingaui";

const fontes = [
  { id: "manual", title: "Manual de cobrança", url: "https://ajuda.exemplo.com/manual", excerpt: "A multa é de 2% ao mês.", status: "ready" as const },
];

export default () => (
  <Sources sources={fontes}>
    <p>A multa é de 2% ao mês.<Citation sourceId="manual" /></p>
  </Sources>
);
```

Com a resposta em markdown, não escreva `Citation`: ponha a resposta dentro de `Sources` e peça à IA que cite com `[1](#fonte-manual)`, em que `manual` é o `id` da fonte.

- O número vem da ordem de `sources`, e não do que a IA escreveu. A mesma fonte tem sempre o mesmo número; ponha as novas no fim.
- Enquanto a resposta chega, use `list={false}`: a lista desceria a cada linha nova. Mostre-a quando terminar.
- Citação de uma fonte que não está em `sources` vira o texto dela. Uma fonte ainda sem dados pode entrar com `status: "loading"`.
- `Sources` não confere se o trecho sustenta a frase nem se o endereço responde: quem sabe é o sistema.

## Propriedades
### Sources
Aceita também os atributos de `<div>`.

| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `sources` | `Source[]` | obrigatória | na ordem dos números; `id` repetido conta uma vez |
| `children` | `ReactNode` | – | a resposta; as citações podem estar em qualquer profundidade |
| `citationFormat` | `"number" \| "name" \| (source, number) => string` | `"number"` | o que aparece na citação |
| `groupCitations` | `boolean` | `true` | citações coladas viram uma só, que abre todas as fontes |
| `list` | `boolean` | `true` | mostra a lista depois da resposta |
| `max` | `number` | `5` | quantas aparecem na lista antes de "Ver mais" |
| `onOpen` | `(source, event) => void` | – | ao abrir uma fonte; com `url`, `event.preventDefault()` impede a navegação; sem `url`, o título vira um botão |
| `renderSource` | `(source, { place, number, children }) => ReactNode` | – | desenha a fonte no painel (`place: "panel"`) e na lista (`"list"`); `children` é o desenho padrão, e `undefined` fica com ele |
| `appearance` | `"panel" \| "flat" \| "none"` | `"flat"` | superfície da lista |
| `labels` | `Partial<SourcesLabels>` | português | todos os textos |
| `classNames` | `Partial<Record<SourcesPart, string>>` | – | uma classe por parte |

### Source
| Campo | Tipo | Descrição |
|---|---|---|
| `id` | `string` | o mesmo de `#fonte-<id>` |
| `title` | `string` | o título |
| `shortTitle` | `string` | nome curto, para `citationFormat="name"` |
| `origin` | `string` | de onde veio: "Base de ajuda", "CRM" |
| `url` | `string` | só `http` e `https` viram link |
| `excerpt` | `string` | o trecho que sustenta a afirmação; aparece no painel |
| `status` | `SourceStatus` | veja [Estados](#estados) |
| `note` | `string` | mais sobre a situação; aparece no painel |

### Citation
Aceita também os atributos de `<button>`. Precisa estar dentro de `Sources`.

| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `sourceId` | `string` | obrigatória | o `id` da fonte |
| `children` | `ReactNode` | – | o que aparece se não houver essa fonte |

`event.preventDefault()` no `onClick` impede o painel de abrir.

## Estados
| `status` | No painel | Na lista | Na citação |
|---|---|---|---|
| `ready` | "Disponível" | nada | comum |
| `loading` | "Buscando a fonte…" | igual | comum |
| `forbidden` | "Sem acesso"; o trecho não aparece | igual | tracejada |
| `unavailable` | "Fora do ar" | igual | tracejada |
| `outdated` | "Desatualizada" | igual | tracejada |
| sem `status` | nada | nada | comum |

Cada situação tem texto e desenho próprios, e o leitor de tela a ouve já na citação. Com o painel aberto, a página rola e a resposta cresce à vontade: ele acompanha a citação e fecha quando ela sai de vista.

## Segurança
- Endereço que não é `http` nem `https`, ou incompleto, não vira link.
- O domínio de verdade aparece sempre, lido do endereço, e não do título.
- **Nada é buscado sozinho**, nem o ícone do site: o pedido contaria a terceiros o que a pessoa está lendo. Se quiser ícones, sirva-os do seu servidor e desenhe em `renderSource`.
- `forbidden` só esconde o trecho na tela. O que a pessoa não pode ver não deve sair do servidor, inclusive o título.

## Personalizar
| Parte em `classNames` | O que é |
|---|---|
| `content` | em volta da resposta |
| `citation` | a citação |
| `panel` | o painel |
| `list`, `more` | a lista e o botão "Ver mais" |
| `source` | cada fonte, no painel e na lista |
| `number`, `title`, `origin`, `status`, `excerpt` | as partes de uma fonte |

| Variável | Padrão | O que muda |
|---|---|---|
| `--g-sources-citation-size` | `11px` | letra da citação; a altura acompanha |
| `--g-sources-citation-width` | `15em` | largura máxima da citação; o que passa vira reticências |
| `--g-sources-citation-radius` | `6px`, conforme a forma do tema | canto da citação |
| `--g-sources-panel-width` | `360px` | largura do painel |
| `--g-sources-panel-height` | `420px` | altura máxima do painel, que passa a rolar |
| `--g-sources-radius` | raio do tema | canto da lista |

```tsx
<Sources
  sources={fontes}
  citationFormat="name"
  style={{ "--g-sources-panel-width": "440px" } as React.CSSProperties}
  renderSource={(fonte, { place, children }) => place === "panel" ? <>{children}<MinhasAcoes id={fonte.id} /></> : undefined}
/>
```

`sources`, `labels` e `classNames` podem ser escritos na hora: enquanto o conteúdo for igual, as citações não redesenham a cada pedaço da resposta. A exceção é `labels.citation`: declare a função fora do componente.

## Teclado
| Tecla | O que faz |
|---|---|
| Enter ou Espaço, na citação | abre o painel, ou fecha |
| Tab, no painel | passa pelos links e sai para depois da citação |
| Shift+Tab, no começo do painel | volta à citação |
| Esc | fecha o painel e volta à citação |

## Acessibilidade
- Clique, toque e Enter abrem o painel e nunca navegam; quem navega é o título da fonte.
- Há um painel só por resposta. Ele recebe o foco ao abrir; se a citação sumir, o foco vai para a peça.
- No toque, cada citação tem 44 px de área. Entre duas próximas, o toque em cima de uma sempre acerta nela; em volta, a área pode cobrir a ponta de um link vizinho, e aí abre o painel em vez de navegar.
- Ao copiar a resposta, as citações ficam de fora.
