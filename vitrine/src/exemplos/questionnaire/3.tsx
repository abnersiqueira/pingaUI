// Já preenchido, com textos próprios
import { Questionnaire, toast } from "pingaui";

export default () => (
  <Questionnaire
    style={{ width: "100%", maxWidth: 420 }}
    defaultAnswers={{ canais: ["whatsapp"], tamanho: "pequena" }}
    labels={{ next: "Próxima", submit: "Criar meu espaço", progress: (atual, total) => `Passo ${atual} de ${total}` }}
    onComplete={r => { toast({ title: `Canais escolhidos: ${r.canais?.length ?? 0}`, tone: "success" }); }}
    doneMessage="Tudo pronto. Seu espaço já está no ar."
    questions={[
      { id: "canais", type: "multiple", title: "Por onde seus clientes falam com você?", options: [{ value: "whatsapp", label: "WhatsApp" }, { value: "instagram", label: "Instagram" }, { value: "site", label: "Chat do site" }] },
      { id: "tamanho", type: "single", title: "Quantas pessoas atendem?", options: [{ value: "pequena", label: "Até 5" }, { value: "media", label: "De 6 a 20" }, { value: "grande", label: "Mais de 20" }] },
    ]}
  />
);
