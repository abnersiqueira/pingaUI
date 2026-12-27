# StreamingResponse

A resposta da IA enquanto chega, em markdown, segura e sem a tela pular.

<!-- busca: resposta, ia, robô, streaming, markdown, texto, chat, llm, gpt, continuar, interrompida -->
<!-- peso: StreamingResponse 15 -->
<!-- grupo: IA -->

## Quando usar
- Mostrar um texto escrito por IA, chegando aos poucos ou já pronto.
- Mostrar markdown que você não escreveu: HTML e endereço perigoso não passam.

## Quando não usar
- Conversa entre pessoas: use [ChatThread](chat-thread.md).
- O que a IA está fazendo, passo a passo: use [Trace](trace.md).
- Um trecho de código seu, com nome de arquivo e linhas recolhidas: use [CodeBlock](code-block.md).
- Fórmulas, diagramas e notas de rodapé: não há suporte. Um diagrama entra por `renderCode`.

## Uso
```tsx
import { StreamingResponse } from "pingaui";

export default ({ texto, chegando }: { texto: string; chegando: boolean }) => (
  <StreamingResponse content={texto} status={chegando ? "running" : "success"} />
);
```

A cada pedaço, passe o texto **inteiro** até ali. Só o fim é lido de novo, e só o bloco que mudou redesenha: o parágrafo, a linha da tabela ou o item da lista.

O componente não conhece o seu provedor de IA. Quem sabe se a conexão caiu, se a pessoa parou ou se a resposta foi cortada é o sistema: diga pelo `status`.

## Propriedades
### StreamingResponse
Aceita também os atributos de `<div>`, menos `children`.

| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `content` | `string` | obrigatória | o texto acumulado, em markdown |
| `status` | `ResponseStatus` | `"success"` | veja [Estados](#estados) |
| `error` | `ReactNode` | – | o motivo, em palavras da pessoa; aparece junto do aviso |
| `onRetry` | `() => void` | – | refaz a resposta; sem ela, não há botão |
| `onResume` | `() => void` | – | continua de onde parou; sem ela, não há botão |
| `actions` | `ReactNode` | – | mais ações no aviso de resposta incompleta |
| `imageOrigins` | `string[]` | nenhuma | origens de onde a imagem carrega sozinha |
| `remoteImages` | `"link" \| "ask"` | `"link"` | as outras imagens: só um link, ou um botão que busca se a pessoa pedir |
| `headingLevel` | `1` a `6` | `3` | nível, na página, do título `#` da resposta |
| `renderCode` | `({ code, language, open }) => ReactNode` | – | desenha o bloco de código |
| `renderLink` | `({ href, host, children }) => ReactNode` | – | desenha o link, com o endereço já conferido |
| `renderTable` | `({ header, rows, open, children }) => ReactNode` | – | desenha a tabela; `children` é a padrão |
| `renderImage` | `({ src, alt, host }) => ReactNode` | – | desenha a imagem; nada foi buscado ainda |
| `appearance` | `"panel" \| "flat" \| "none"` | `"none"` | superfície em volta |
| `labels` | `Partial<StreamingResponseLabels>` | português | todos os textos |
| `classNames` | `Partial<Record<StreamingResponsePart, string>>` | – | uma classe por parte |

Em cada `render…`, devolver `undefined` mantém o desenho padrão, e `null` não mostra nada.

## Estados
O texto que já chegou nunca some.

| `status` | O que a pessoa vê | Botões, se houver o evento |
|---|---|---|
| `pending` | "Preparando a resposta…" até o primeiro texto | – |
| `running` | o texto e um cursor no fim | – |
| `success` | só o texto | – |
| `interrupted` | "A conexão caiu e a resposta ficou incompleta." | Continuar e Tentar de novo |
| `cancelled` | "Você interrompeu a resposta." | Continuar e Tentar de novo |
| `truncated` | "A resposta atingiu o limite de tamanho." | Continuar; sem `onResume`, Tentar de novo |
| `error` | "Não foi possível concluir a resposta." e o `error` | Tentar de novo |

Enquanto chega, a marca que abriu já vale (`**negr` aparece em negrito), e o que ainda não dá para entender espera: link pela metade, `-` sozinho, cabeçalho de tabela sem a primeira linha. Em coluna alinhada à direita ou ao centro, a célula aparece inteira quando termina: assim o valor não anda enquanto cresce. As colunas ficam com a largura decidida na primeira linha.

## Segurança
O texto é de fora, mesmo quando a IA é sua: ela pode repetir o que leu em um e-mail ou em um site.

- HTML aparece como texto. Só `<br>` quebra linha.
- Link só com `http`, `https`, `mailto` e `tel`. Caminho interno, como `/sair`, não vira link.
- O domínio de verdade aparece ao lado do link.
- **Imagem remota não é buscada sozinha:** o endereço dela pode levar dados da conversa. Libere só origens suas em `imageOrigins`, ou use `remoteImages="ask"`.
- Caracteres invisíveis e de troca de direção saem, também do código copiado.

`renderLink` e `renderImage` recebem endereço conferido, mas o que você faz com ele é por sua conta: buscar `src` sem perguntar traz o risco de volta.

## Citações
`[1](#fonte-manual)` no texto vira a citação da fonte `manual` quando há em volta quem tenha as fontes. Sem isso, sai só o texto "1".

## Markdown aceito
Parágrafos, títulos com `#`, listas com até 12 níveis, tarefas, citações, código, tabelas, régua, negrito, itálico, riscado, links, referências e imagens. As diferenças do CommonMark que mais aparecem são de propósito:

- `**Nota:**texto` e `**prazo **` ficam em negrito, e `**` sem fim vale até o fim do parágrafo: são deslizes comuns da IA.
- `---` logo abaixo de um texto é uma régua, e não transforma em título o que a pessoa já leu.
- Texto com recuo de 4 espaços não vira código: use três crases.
- Lista com linha em branco entre os itens tem o mesmo espaço das outras.

## Personalizar
| Parte em `classNames` | O que é |
|---|---|
| `content` | tudo o que veio da resposta |
| `heading`, `paragraph`, `list`, `quote` | título, parágrafo, lista e citação |
| `code`, `table` | a caixa do código e a da tabela |
| `link`, `image` | link e quadro da imagem |
| `notice` | "Preparando…" e o aviso de resposta incompleta |

| Variável | Padrão | O que muda |
|---|---|---|
| `--g-streaming-response-size` | `15px` | tamanho do texto; títulos e tabelas acompanham |
| `--g-streaming-response-leading` | `1.62` | altura da linha |
| `--g-streaming-response-gap` | `1em` | espaço entre os blocos |
| `--g-streaming-response-measure` | `none` | largura máxima |
| `--g-streaming-response-enter` | `180ms` | tempo em que um bloco novo surge |
| `--g-streaming-response-radius` | raio do tema | canto do código e da tabela |
| `--g-streaming-response-code-height` | `none` | altura máxima do código, que passa a rolar |
| `--g-streaming-response-image-width`, `-image-ratio` | `480px`, `16 / 9` | quadro reservado para a imagem |
| `--g-streaming-response-string`, `-number`, `-function` | por tema | cores do código; palavra-chave usa `--g-accent` |

```tsx
<StreamingResponse
  content={texto}
  style={{ "--g-streaming-response-size": "17px" } as React.CSSProperties}
  renderCode={({ language, code }) => language === "mermaid" ? <MeuDiagrama texto={code} /> : undefined}
/>
```

Durante o streaming, declare as funções `render…` fora do componente ou com `useCallback`: uma função nova a cada pedaço redesenha a resposta inteira. `labels`, `classNames` e `imageOrigins` podem ser escritos na hora.

Para manter as quebras de linha simples do texto, use `white-space: pre-line` na classe `paragraph`.

## Teclado
| Tecla | O que faz |
|---|---|
| Tab | passa pelos links, pelo botão de copiar, pelas ações e pelas áreas que rolam |
| Setas | rolam a tabela ou o código em foco |

## Acessibilidade
- O leitor de tela ouve dois avisos: "Respondendo" e a resposta pronta. Até 280 letras, ela inteira; acima disso, o primeiro parágrafo. O texto que cresce não é anunciado.
- Resposta que já aparece pronta não fala. Dentro de uma peça que já anuncia, esta fica calada.
- Se o botão em foco some ao tentar de novo, o foco vai para a resposta.
- As cores do código usam a CSS Custom Highlight API. Sem ela, ou em alto contraste, o código fica em uma cor só.
- Com movimento reduzido, o bloco novo aparece de uma vez.
