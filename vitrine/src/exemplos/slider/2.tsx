// Mudou sem querer? O valor de antes fica marcado
import { Slider } from "pingaui";

const reais = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

export default () => (
  <div style={{ display: "grid", gap: 24 }}>
    <Slider label="Desconto máximo" defaultValue={15} max={40} format={v => `${v}%`} />
    <Slider label="Pedidos entre" defaultValue={[200, 1200]} max={2000} step={50} format={reais} minStepsBetweenThumbs={1} />
    <p style={{ margin: 0, color: "var(--g-muted)", font: "400 13px/1.45 var(--g-font)" }}>Arraste e solte: um traço marca onde estava, e o botão devolve o valor exato. Esc no meio do arraste desiste.</p>
  </div>
);
