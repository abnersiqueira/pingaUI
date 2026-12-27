// Faixa de valores sobre a distribuição dos dados
import { RangeHistogramSlider } from "pingaui";

export default () => <RangeHistogramSlider label="Preço" data={[12, 18, 22, 25, 25, 31, 33, 38, 40, 41, 47, 52, 60, 66, 80]} defaultValue={[20, 50]} format={n => `R$ ${n}`} />;
