// Já escolhido, com opção desativada
import { Cascader } from "pingaui";
import { useState } from "react";

const regioes = [
  { value: "sudeste", label: "Sudeste", options: [
    { value: "sp", label: "São Paulo", options: [{ value: "campinas", label: "Campinas" }, { value: "santos", label: "Santos" }, { value: "capital", label: "São Paulo" }] },
    { value: "mg", label: "Minas Gerais", options: [{ value: "bh", label: "Belo Horizonte" }, { value: "uberlandia", label: "Uberlândia" }] },
  ] },
  { value: "sul", label: "Sul", options: [{ value: "pr", label: "Paraná", options: [{ value: "curitiba", label: "Curitiba" }] }] },
  { value: "norte", label: "Norte (em breve)", disabled: true, options: [{ value: "am", label: "Amazonas", options: [{ value: "manaus", label: "Manaus" }] }] },
];

export default function Exemplo() {
  const [onde, setOnde] = useState(["sudeste", "sp", "campinas"]);
  return <div style={{ width: "100%", maxWidth: 340 }}><Cascader label="Cidade da loja" options={regioes} value={onde} onValueChange={setOnde} /></div>;
}
