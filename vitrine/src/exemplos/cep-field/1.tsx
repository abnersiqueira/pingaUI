// Buscar o endereço
import { CepField, Field, isValidCep } from "pingaui";
import { useRef, useState } from "react";

// Dados fictícios. No seu sistema, consulte o serviço de CEP.
const ruas: Record<string, string> = { "01001000": "Rua das Acácias", "80010000": "Rua do Mercado" };
const buscar = (cep: string) => new Promise<string | undefined>(r => setTimeout(() => r(ruas[cep]), 900));

export default function Exemplo() {
  const [rua, setRua] = useState("");
  const [buscando, setBuscando] = useState(false);
  const [aviso, setAviso] = useState("");
  const ultimo = useRef("");

  const mudou = async (cep: string) => {
    ultimo.current = cep;
    setAviso("");
    if (!isValidCep(cep)) return setBuscando(false);
    setBuscando(true);
    const achada = await buscar(cep);
    // A pessoa já escreveu outro CEP.
    if (ultimo.current !== cep) return;
    setBuscando(false);
    setRua(achada ?? "");
    setAviso(achada ? `Endereço encontrado: ${achada}` : "CEP não encontrado. Escreva o endereço.");
  };
  return (
    <div style={{ display: "grid", gap: 16, width: 320 }}>
      <CepField label="CEP" help="Teste com 01001-000" loading={buscando} loadingLabel="Buscando endereço…" onValueChange={mudou} />
      <Field label="Rua" value={rua} onChange={e => setRua(e.target.value)} />
      <p role="status" style={{ margin: 0, minHeight: "1.5em" }}>{aviso}</p>
    </div>
  );
}
