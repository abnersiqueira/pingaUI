// Código de uso único, um dígito por casa
import { OtpInput } from "pingaui";
import { useState } from "react";

export default function Exemplo() {
  const [codigo, setCodigo] = useState("");
  return <OtpInput label="Código de verificação" value={codigo} onChange={setCodigo} />;
}
