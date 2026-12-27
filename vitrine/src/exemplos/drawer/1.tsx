// Gaveta que entra por um dos lados
import { Button, Drawer, DrawerClose, DrawerContent, DrawerTrigger } from "pingaui";

export default () => (
  <Drawer>
    <DrawerTrigger asChild><Button variant="secondary">Abrir gaveta</Button></DrawerTrigger>
    <DrawerContent title="Filtros" description="Valem só para esta lista."><DrawerClose asChild><Button variant="primary">Aplicar</Button></DrawerClose></DrawerContent>
  </Drawer>
);
