// Painel que sobe da base, com alturas de parada
import { BottomSheet, Button } from "pingaui";

export default () => <BottomSheet trigger={<Button variant="secondary">Abrir painel</Button>} title="Detalhes" description="Arraste para expandir.">Conteúdo do painel.</BottomSheet>;
