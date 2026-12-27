// JSON em árvore, com busca e cópia do caminho
import { JsonViewer } from "pingaui";

export default () => <JsonViewer label="Resposta" data={{ id: 42, nome: "Ana Souza", ativo: true, canais: ["whatsapp", "email"] }} />;
