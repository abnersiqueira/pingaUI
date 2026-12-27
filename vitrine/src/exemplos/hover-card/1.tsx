// Prévia que abre com o ponteiro parado
import { HoverCard, HoverCardProfile } from "pingaui";

export default () => <HoverCard content={<HoverCardProfile name="Ana Souza" role="Suporte" bio="Atende de segunda a sexta." stats={[{ label: "Conversas", value: 128 }]} />}><a href="#" style={{ color: "var(--g-accent)", fontWeight: 550, textDecorationThickness: 1, textUnderlineOffset: 4 }}>Ana Souza</a></HoverCard>;
