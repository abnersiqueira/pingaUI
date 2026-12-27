// Número com botões, teclado e arraste
import { NumberField } from "pingaui";

export default () => <NumberField label="Atendentes" defaultValue={12} min={1} max={50} suffix={n => n === 1 ? " pessoa" : " pessoas"} />;
