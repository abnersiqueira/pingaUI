// Quanto do plano já foi, e o que ocupa mais
import { UsageMeter } from "pingaui";

export default () => (
  <UsageMeter label="Armazenamento" unit="GB" limit={50} segments={[
    { id: "midia", label: "Fotos e vídeos", value: 21.4 },
    { id: "docs", label: "Documentos", value: 9.2 },
    { id: "audios", label: "Áudios", value: 4.8 },
  ]} />
);
