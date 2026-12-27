# Regras de interface

O que todo componente do pingaUI precisa cumprir. Adaptado das skills `better-*` de [jakubkrehel/skills](https://github.com/jakubkrehel/skills) (MIT), no commit `2c72762`, ao visual e ao movimento escolhidos para o pingaUI.

Em caso de conflito, vale nesta ordem: WCAG 2.2 AA, este documento, as skills.

## Onde o pingaUI não segue as skills
As skills pedem pouco movimento. O pingaUI quer mais gesto, com estes limites.

| Gesto | Fica assim |
|---|---|
| Largura do botão acompanha o texto | Só no `ActionButton` e no `ActionSwap`, que trocam pouco, e nunca dentro de linha de tabela (`reserveWidth`). Em tela de até 480 px, teto de `max-width: 100%`; se o texto novo não couber em uma linha, troca sem animar. Em tela maior, o botão não quebra nem encolhe abaixo do texto, para caber em barra e tabela. Ao lado de "Cancelar" ou de outra ação, reservar a largura, para o clique não cair no vizinho |
| Destaque que desliza entre abas | É só decoração: `aria-hidden` e `pointer-events: none`. Foco e `aria-selected` mudam na hora. A posição vem da medida da aba, que já funciona da direita para a esquerda. Em alto contraste, a aba ativa tem borda própria |
| Painel que cresce | Recorta só durante o movimento, para não cortar o anel de foco. Fechado, o conteúdo fica fora do Tab (`visibility: hidden` ou `inert`) |
| Tempos e escala do toque | Os do tema, não os das skills. O toque é 0,97 em todo controle |

## Movimento
- Laço só enquanto algo está de fato em andamento, e registrado aqui: o indicador de espera, o arco da situação `running` da IA e da `TaskActivity` sem porcentagem e a linha da `StickyBar` em `busy`. Com movimento reduzido, param.
- Todo gesto pode ser interrompido e parte de onde está: `transition`, e `@keyframes` só para o que roda uma vez.
- A saída é mais curta e percorre menos que a entrada.
- Com "reduzir movimento", somem deslocamento, escala e mudança de tamanho; opacidade e cor continuam. O resultado aparece, nunca some de repente.
- Toda mudança de estado deixa um sinal parado: texto, ícone ou borda.
- Listar as propriedades animadas; nunca `transition: all`.
- Uma propriedade somada pelo JS (`composite: "add"`) não pode ter transição CSS: a soma salta. E `transform` e `translate` não ficam na mesma regra, porque o compactador do Vite funde os dois.
- Conferir em câmera lenta antes de dar por pronto.

## Teclado e leitores de tela
- Tudo que o ponteiro faz, o teclado faz, inclusive com uma janela aberta.
- Se o controle em foco some, o foco vai para o contêiner mais próximo, nunca para o `<body>`.
- Uma região `role="status"` existe antes do texto e é sempre o mesmo elemento. `alert` só para erro.
- O nome acessível começa pelo texto visível, em cada estado.
- Botão ocupado usa `aria-disabled`, para não perder o foco.
- Nada de que a pessoa precise some por tempo: erro e aviso com ação esperam. Exceção: com mais de 3 avisos comuns, sai o mais antigo sem ação e, se todos têm ação, o mais antigo; nunca o que está em uso.
- Esc fecha o que está com o foco, e só isso.
- O que se move sozinho, ou some depois de um clique, não pode entregar esse clique a outra ação que ficou sob o ponteiro.
- Em confirmação sem volta, o foco inicial fica em cancelar.
- Sombra não aparece em alto contraste (`forced-colors`): estado mostrado só por sombra precisa de borda ali.

## Tamanho e texto longo
- Testar cada componente com um e-mail de 60 caracteres sem espaço, em 320 px. Nada sai da tela nem empurra o botão de fechar.
- Em grade, `minmax(0, 1fr)`; em flex, `min-width: 0` no texto e `flex: none` em ícone e caixa.
- Em botão, o texto quebra só entre palavras. Só uma palavra mais larga que a tela, como um e-mail, quebra no meio.
- `overflow-wrap: anywhere` só onde o elemento não encolhe por causa disso; numa linha flex ou coluna de `<table>` apertada, ele reduz o texto a uma letra por linha. Ali, `break-word`.
- Medir o texto, não só a caixa: ela pode caber com o texto cortado dentro.
- Texto cortado tem caminho até o valor completo que funcione também por teclado e toque. Pendência: a `DataTable` só mostra sob o mouse, então a tela precisa oferecer o registro completo por link ou ação.
- Em toque, alvo de 44 px, e a linha que o contém tem pelo menos essa altura. Áreas de toque nunca se sobrepõem.
- Hover só dentro de `@media (hover: hover) and (pointer: fine)`, para não ficar preso depois do toque.
- Altura de linha definida no componente, nunca herdada da página: 1,4 ou mais em texto que quebra.

## Cor
- O componente usa a variável do papel, nunca um valor fixo nem a de outro papel por ter a cor certa.
- O contraste é medido no fundo em que o texto aparece, inclusive hover e linha selecionada, nos dois temas e em cada cor de destaque.
- Fundos, bordas, texto e seleção são neutros. O destaque aparece só em ação principal, foco, link, progresso, dado em destaque e no sinal que acompanha a seleção (marca, ícone, borda). `e2e/contraste.spec.ts` confere.
- Cor de situação (sucesso, alerta, erro, informação) não enfeita nem marca tipo de dado. Em lista, o estado comum é neutro.
- Ícone, contagem, avatar e ilustração parados são neutros. Código usa `--pinga-code-*`.
- Um só preenchimento forte por área. O item selecionado usa `--g-selected`, que é neutro em qualquer destaque.
- Nunca barra ou filete de cor na lateral de evento, cartão, aviso, citação ou item selecionado. Categoria e situação vão no fundo suave, em ponto, ícone ou etiqueta; citação, em fundo neutro. `tests/estilo.test.ts` confere.
- Sem brilho ou sombra colorida. Degradê só com função: escala, máscara de rolagem, seletor de cor.

## Personalização
Forma e cor são de quem usa. Todo componente novo cumpre isto, e `tests/apoio-contrato.tsx` e `e2e/apoio/condicoes.ts` conferem.

- Aceita `className`, `style`, `ref` e os atributos do elemento de fora, e `classNames` com uma classe por parte. O documento lista as partes na seção "Personalizar".
- As peças grandes aceitam `appearance`: `panel`, `flat` ou `none`. Gráficos aceitam `colors`.
- Cor só por variável do tema. Canto só por `--g-radius*` ou `calc(Npx * var(--g-round))`, para `shape` valer em tudo. Traço com menos de 4 px e círculo ficam de fora.
- O que aparece fora do lugar no HTML (janela, menu, cópia que segue o ponteiro) vai para `useCamada()`, para levar o tema do trecho.
- Medida que alguém pode querer mudar vira variável `--g-<componente>-<medida>`, com o valor padrão no `var()`.
- Um texto, um ícone ou uma ação a mais entra por propriedade (`actions`, `render…`), sem copiar o componente.

## Textos
- Botão começa com verbo. Texto de espera genérico é "Aguarde…"; o específico diz a ação: "Excluindo…".
- Erro diz o que houve e o próximo passo, sem adivinhar a causa. Mensagem técnica do navegador não chega à pessoa.
- Data, número e booleano saem em português.
- Todo texto padrão pode ser trocado por propriedade.

## Usar as skills originais
Lidas por inteiro em 2026-12-23, sem nada malicioso. O resultado vale só para o commit acima: `npx skills add` baixa a versão do momento, que precisa de nova leitura.

- **Podem ser usadas:** as oito `better-*`, `break`, `state-machine` e `variant`.
- **Com cuidado:** `interface-review`, `viewport-audit`, `explain-interface` e `build-design`, que lidam com conteúdo de terceiros ou editam o código direto.
- **Não usar:** `afk`, que trabalha horas sozinha com acesso aos serviços conectados, e `upskill`, que copia o histórico de conversas para dentro do projeto.
