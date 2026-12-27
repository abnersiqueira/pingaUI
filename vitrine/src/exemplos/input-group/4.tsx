// Com erro
import { InputGroup } from "pingaui";
import { useState } from "react";

export default function Exemplo() {
  const [desconto, setDesconto] = useState("120");
  const erro = Number(desconto) > 100 ? "O desconto vai até 100%." : undefined;
  return <InputGroup label="Desconto" inputMode="numeric" value={desconto} onChange={e => setDesconto(e.target.value.replace(/\D/g, ""))} end="%" error={erro} />;
}
