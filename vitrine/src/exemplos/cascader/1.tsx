// Assunto do atendimento
import { Cascader } from "pingaui";

const assuntos = [
  { value: "entrega", label: "Entrega", options: [{ value: "atraso", label: "Atraso" }, { value: "falta", label: "Faltou um item" }, { value: "troca", label: "Item trocado" }] },
  { value: "cobranca", label: "Cobrança", options: [
    { value: "boleto", label: "Boleto", options: [{ value: "segunda-via", label: "Segunda via" }, { value: "vencido", label: "Vencido" }] },
    { value: "cartao", label: "Cartão", options: [{ value: "recusado", label: "Recusado" }, { value: "duplicado", label: "Cobrado duas vezes" }] },
  ] },
  { value: "elogio", label: "Elogio" },
];

export default () => <div style={{ width: "100%", maxWidth: 340 }}><Cascader label="Assunto" options={assuntos} help="Define a fila que recebe a conversa." /></div>;
