// Seletor que cresce até virar a própria lista
import { MorphSelect } from "pingaui";

export default () => <MorphSelect label="Prioridade" items={[{ value: "baixa", label: "Baixa" }, { value: "media", label: "Média" }, { value: "alta", label: "Alta" }]} defaultValue="media" />;
