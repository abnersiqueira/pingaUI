# ThemeSwitch

Alterna entre o tema claro e o escuro, com sol e lua que giram e se cruzam.

<!-- busca: botão, tema, claro, escuro, modo noturno -->
<!-- grupo: Ações -->

## Quando usar
- No topo do sistema ou na tela de preferências.

## Quando não usar
- Escolher entre três opções, como "igual ao aparelho": use botões ou uma lista.

## Uso
```tsx
import { ThemeSwitch, applyTheme } from "pingaui";

<ThemeSwitch theme={theme} onThemeChange={theme => { applyTheme({ theme }); setTheme(theme); }} />
```

O componente só mostra e pede a troca. `applyTheme` escreve no `<html>`, e guardar a preferência fica com o sistema. Para a página não piscar ao abrir, escreva `data-theme` no `<html>` antes de ela aparecer, no servidor ou em um script no `<head>`.

## Propriedades
Aceita também as de [Button](button.md), menos `children`, `asChild`, `loading`, `showSpinner`, `onClick` e `aria-label`.

| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `theme` | `"dark" \| "light"` | obrigatória | tema em uso |
| `onThemeChange` | `(theme) => void` | obrigatória | recebe o tema pedido |
| `label` | `string` | "Usar tema claro" ou "Usar tema escuro" | nome acessível |

## Estados
| Estado | O que acontece |
|---|---|
| `theme="dark"` | mostra o sol, que leva ao claro |
| `theme="light"` | mostra a lua, que leva ao escuro |

## Acessibilidade
- O nome diz o que o clique faz, e muda junto com o tema.
- Com movimento reduzido, os ícones só esmaecem.
