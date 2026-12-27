# Sidebar

Menu lateral do sistema, que recolhe para ícones e vira gaveta no celular.

<!-- busca: menu lateral, barra lateral, navegação, nav -->
<!-- grupo: Estrutura -->

## Quando usar
- A navegação principal de um sistema, com 4 ou mais páginas.

## Quando não usar
- Partes da mesma página: use [Tabs](tabs.md).
- Um painel que abre para uma tarefa: use [Drawer](drawer.md).

## Uso
```tsx
import { Sidebar, SidebarContent, SidebarGroup, SidebarItem, SidebarProvider, SidebarTrigger } from "pingaui";

<SidebarProvider>
  <div style={{ display: "flex", height: "100dvh" }}>
    <Sidebar>
      <SidebarContent>
        <SidebarGroup label="Atendimento">
          <SidebarItem icon={<Inbox size={18} />} href="/conversas" active badge={3}>Conversas</SidebarItem>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
    <main><SidebarTrigger /></main>
  </div>
</SidebarProvider>
```

A barra ocupa a altura do contêiner, que é do sistema. Todo item fica dentro de um `SidebarGroup`, com ou sem título. No Next.js, passe `linkAs={Link}` a cada item.

Para lembrar a escolha da pessoa, controle `open` e grave em `onOpenChange`. Com um cookie, o servidor já desenha a barra certa. `useSidebar()` dá `open`, `setOpen`, `mobile` e `toggle` a qualquer peça dentro do provedor.

## Propriedades
### SidebarProvider
| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `open` | `boolean` | – | controla a barra de fora |
| `defaultOpen` | `boolean` | `true` | começa aberta |
| `onOpenChange` | `(open: boolean) => void` | – | avisa ao recolher e ao expandir |
| `shortcut` | `boolean` | `true` | `false` desliga ⌘B e Ctrl+B, se o sistema já os usa ou se há outra Sidebar na página |

### Sidebar
Aceita também os atributos de `<div>`, assim como `SidebarHeader`, `SidebarContent` e `SidebarFooter`.

| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `label` | `string` | `"Principal"` | nome da navegação e título da gaveta |

### SidebarGroup
| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `label` | `string` | – | título do grupo |

### SidebarItem
| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `children` | `string` | obrigatória | nome do item; recolhida, vira a dica |
| `icon` | `ReactNode` | – | ícone de 18 px |
| `href` | `string` | – | endereço; sem ele, é um botão |
| `linkAs` | `ElementType` | `"a"` | componente de link do roteador; precisa repassar o `ref` |
| `onSelect` | `() => void` | – | ao escolher |
| `active` | `boolean` | `false` | página atual |
| `badge` | `string \| number` | – | contagem à direita; zero não aparece |

### SidebarSubmenu
| Propriedade | Tipo | Padrão | Descrição |
|---|---|---|---|
| `label` | `string` | obrigatória | nome do submenu |
| `icon` | `ReactNode` | – | ícone de 18 px |
| `defaultOpen` | `boolean` | – | sem ele, abre se um item filho direto é o atual |

### SidebarTrigger
Aceita também o que o [Button](button.md) aceita. `labels` troca os textos `collapse`, `expand` e `open`.

## Estados
| Estado | O que acontece |
|---|---|
| recolhida | 64 px, só ícones; o nome aparece em uma dica, e a contagem vira um ponto |
| submenu com a barra recolhida | apertar abre a barra, com o submenu aberto |
| até 860 px | vira uma gaveta, que fecha ao escolher um item |
| movimento reduzido | a largura troca na hora |

Dê ícone a todos os itens do primeiro nível se a barra puder ser recolhida: sem ele, o item fica sem nada à vista.

## Teclado
| Tecla | O que faz |
|---|---|
| ⌘B ou Ctrl+B | recolhe e expande; dentro de um campo de texto, não, porque ali é negrito |
| Tab | passa por cada item |
| Esc | fecha a gaveta e devolve o foco |

## Acessibilidade
- `SidebarContent` é um `<nav>` com o nome de `label`, e o item atual tem `aria-current="page"`.
- A contagem entra no nome: "Conversas, 3".
