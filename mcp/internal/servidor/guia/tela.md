# Montar uma tela com o pingaUI

Siga os passos na ordem. Cada um diz o que consultar.

1. **Veja o projeto.** No `package.json`, confira se há `pingaui`; se não houver, leia `guia` com `topico: "instalacao"`. Procure onde `pingaui/estilos.css` é importado e onde está o `<Toaster />`: cada um aparece uma vez, na raiz. O pingaUI não mexe no `<body>`: se o sistema ainda não definiu fonte e fundo, ponha no CSS dele `body { margin: 0; background: var(--g-bg); color: var(--g-text); font-family: var(--g-font); }`. Abra uma tela pronta e siga o jeito dela de buscar dados, navegar e organizar arquivos.
2. **Liste o que a tela precisa.** Dados, filtros, ações e, para cada consulta: carregando, vazio, vazio por causa do filtro, erro e pronto. Para cada ação: enviando, falhou e concluída.
3. **Escolha a receita e os componentes.** Leia `guia` com `topico: "receitas"` (lista, painel, formulário, detalhe, configurações) e com `topico: "escolha"`; o que não estiver lá, procure com `buscar_componentes`, pelo que a pessoa quer fazer ("escolher período"). Se a busca avisar que nada combina ou a biblioteca não tiver, use HTML simples com as variáveis `--g-*`. Não invente componente.
4. **Leia antes de usar.** Chame `ler_componentes` com todos os que escolheu, até 5 por vez. Os nomes e as propriedades não são os do shadcn nem os do Material UI.
5. **Escreva.** Leia `guia` com `topico: "regras"`. Para lista com cadastro e exclusão, parta de `topico: "exemplo"`.
6. **Confira.** Chame `conferir_tela` com o caminho absoluto de cada arquivo que mudou. Corrija todos os erros e confira de novo, até "Nenhum erro". Corrija os avisos; se mantiver um, diga por quê. Depois rode o verificador de tipos do projeto (`npx tsc --noEmit` ou o script dele), porque a conferência não conhece os tipos das suas variáveis.
7. **Entregue.** Diga o que ficou de fora, o que você supôs e o que não verificou. Se não abriu a tela no navegador, diga isso.

Se faltar uma informação, como o endereço da API, e ninguém puder responder, deixe a parte isolada em uma função com nome claro e avise na entrega. Não invente dados que pareçam reais.
