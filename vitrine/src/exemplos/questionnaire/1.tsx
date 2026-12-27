// Triagem que muda de caminho
import { Questionnaire, type Question } from "pingaui";

const perguntas: Question[] = [
  { id: "motivo", type: "single", title: "Como podemos ajudar?", next: r => r === "elogio" ? "texto" : undefined, options: [
    { value: "entrega", label: "Problema na entrega", description: "Atraso, falta ou item trocado" },
    { value: "cobranca", label: "Cobrança" },
    { value: "elogio", label: "Quero elogiar alguém" },
  ] },
  { id: "itens", type: "multiple", title: "O que está acontecendo?", description: "Marque tudo o que valer.", options: [
    { value: "atraso", label: "Está demorando" }, { value: "valor", label: "O valor está errado" }, { value: "outro", label: "Outra coisa" },
  ] },
  { id: "texto", type: "text", title: "Quer contar mais?", description: "Se preferir, envie sem escrever.", placeholder: "Escreva aqui", required: false },
];

export default () => (
  <Questionnaire style={{ width: "100%", maxWidth: 420 }} questions={perguntas} onComplete={() => new Promise<void>(pronto => setTimeout(pronto, 900))} doneMessage="Recebemos! Um atendente responde em até 10 minutos." />
);
