// Falha em um passo de dentro
import { Trace } from "pingaui";

export default () => (
  <Trace label="Consulta de entrega" style={{ width: "100%", maxWidth: 440 }} steps={[
    { id: "ler", title: "Entender o pedido", status: "success", duration: 380 },
    { id: "sistemas", title: "Consultar os sistemas", status: "error", duration: 30400, steps: [
      { id: "crm", title: "Cadastro do cliente", status: "success", duration: 640, detail: "Ana Souza, cliente desde 2022." },
      { id: "frete", title: "Transportadora", status: "error", duration: 30000, detail: "Sem resposta em 30 s. O robô passou a conversa para o time de entregas." },
    ] },
    { id: "responder", title: "Responder ao cliente", status: "pending" },
  ]} />
);
