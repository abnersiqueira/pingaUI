// Com um gráfico pequeno
import { MetricCard, Sparkline } from "pingaui";

const hora = [612, 640, 633, 688, 702, 695, 731, 747];
export default () => (
  <div style={{ width: 280 }}>
    <MetricCard label="Conversas agora" value={747} context="pico de 812 às 10:12" chart={<Sparkline label="Conversas na última hora" data={hora} caption={false} interactive={false} height={64} />} />
  </div>
);
