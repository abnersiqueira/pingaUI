// Tabela larga, código sem quebra e conteúdo suspeito
import { StreamingResponse } from "pingaui";

const texto = `| Pedido | Cliente | E-mail | Transportadora | Previsão | Valor | Observação |
|---|---|---|---|---:|---:|---|
| 1042 | Padaria Aurora | financeiro.contas-a-pagar.matriz@padaria-aurora.exemplo.com.br | Rota Sul | 28/12 | R$ 2.480,00 | Entregar pela porta dos fundos |
| 1043 | Clínica Vértice | contato@vertice.exemplo.com | Expresso Litoral | 29/12 | R$ 950,00 | – |

\`\`\`ts
const pedidosAtrasados = pedidos.filter(pedido => pedido.previsao < hoje && !pedido.entregueEm).map(pedido => ({ ...pedido, atraso: dias(hoje, pedido.previsao) }));
\`\`\`

O texto promete um site, e o link leva a outro: [banco.com.br](https://mal.exemplo.com/entrar). Este nem vira link: [clique aqui](javascript:alert(1)). HTML aparece como texto: <img src=x onerror=alert(1)>. E a imagem não é buscada: ![recibo](https://mal.exemplo.com/r.png?dado=segredo)`;

export default () => <StreamingResponse content={texto} style={{ width: "100%", maxWidth: 640 }} />;
