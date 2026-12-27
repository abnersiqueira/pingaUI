// Com usados há pouco e tom de pele guardado
import { EmojiPicker, type EmojiSkinTone } from "pingaui";
import { useState } from "react";

export default function Exemplo() {
  // No seu sistema, guarde os dois com as preferências da pessoa.
  const [usados, setUsados] = useState(["👍🏽", "❤️", "🎉"]), [tom, setTom] = useState<EmojiSkinTone>(3);
  const usar = (emoji: string) => setUsados([emoji, ...usados.filter(e => e !== emoji)].slice(0, 16));
  return (
    <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 12, width: "100%", maxWidth: 336 }}>
      <EmojiPicker recent={usados} skinTone={tom} onSkinToneChange={setTom} onSelect={usar} />
      <span>Último escolhido: {usados[0]}</span>
    </div>
  );
}
