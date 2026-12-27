# Tabs

Abas com marca que desliza.

<!-- busca: abas, navegação -->
<!-- grupo: Estrutura -->

## Uso
```tsx
import { Tabs, TabsContent, TabsList, TabsTrigger } from "pingaui";

export default () => (
  <Tabs defaultValue="dados">
    <TabsList><TabsTrigger value="dados">Dados</TabsTrigger><TabsTrigger value="historico">Histórico</TabsTrigger></TabsList>
    <TabsContent value="dados">Nome, telefone e etiquetas.</TabsContent>
    <TabsContent value="historico">Conversas anteriores.</TabsContent>
  </Tabs>
);
```

## Propriedades
Sem propriedades próprias: os componentes aceitam as do Radix ou do elemento HTML.
