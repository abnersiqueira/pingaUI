// Envio que falha e tenta de novo
import { Questionnaire } from "pingaui";
import { useRef } from "react";

export default function Exemplo() {
  const tentativas = useRef(0);
  const enviar = async () => {
    await new Promise(pronto => setTimeout(pronto, 700));
    if (++tentativas.current === 1) throw new Error("sem rede");
  };
  return (
    <Questionnaire style={{ width: "100%", maxWidth: 420 }} onComplete={enviar} doneMessage="Nota registrada. Obrigado!" questions={[
      { id: "nota", type: "single", title: "Como foi o atendimento?", options: [{ value: "bom", label: "Bom" }, { value: "medio", label: "Mais ou menos" }, { value: "ruim", label: "Ruim" }] },
    ]} />
  );
}
