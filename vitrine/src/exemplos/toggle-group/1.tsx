// Botões que ficam pressionados, um ou vários
import { ToggleGroup, ToggleGroupItem } from "pingaui";
import { Bold, Italic } from "lucide-react";

export default () => (
  <div>
  <ToggleGroup type="multiple" label="Estilo" defaultValue={["negrito"]}>
    <ToggleGroupItem value="negrito" label="Negrito"><Bold size={16} /></ToggleGroupItem>
    <ToggleGroupItem value="italico" label="Itálico"><Italic size={16} /></ToggleGroupItem>
  </ToggleGroup>
  </div>
);
