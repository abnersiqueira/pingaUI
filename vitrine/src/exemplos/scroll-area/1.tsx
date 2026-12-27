// Rolagem com barras finas e bordas que esmaecem
import { ScrollArea } from "pingaui";

export default () => <ScrollArea maxHeight={160} label="Clientes"><div>{Array.from({ length: 20 }, (_, i) => <p key={i} style={{ margin: 0, padding: 8 }}>Cliente {i + 1}</p>)}</div></ScrollArea>;
