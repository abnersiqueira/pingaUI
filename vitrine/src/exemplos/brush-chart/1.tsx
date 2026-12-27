// Série longa com janela de zoom
import { BrushChart } from "pingaui";

const inicio = Date.UTC(2026, 0, 1);
const dados = Array.from({ length: 120 }, (_, i) => ({ date: inicio + i * 86_400_000, value: 60 + Math.round(20 * Math.sin(i / 9) + i / 4) }));
export default () => <BrushChart label="Conversas por dia" data={dados} annotations={[{ date: inicio + 70 * 86_400_000, label: "Campanha" }]} />;
