// Pessoas sobrepostas, com contagem do excesso
import { AvatarGroup } from "pingaui";

export default () => <AvatarGroup max={3} members={["Ana Souza", "Bruno Lima", "Carla Dias", "Davi Rocha", "Elisa Melo"].map(name => ({ name }))} />;
