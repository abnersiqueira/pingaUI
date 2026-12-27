import { useEffect, useRef } from "react";
import { semAcento } from "./busca";

interface Opcao { label: string; disabled?: boolean }

/** A próxima opção ligada, dando a volta. Sem nenhuma, -1. */
function seguinte(opcoes: readonly Opcao[], de: number, passo: 1 | -1) {
  for (let i = 1; i <= opcoes.length; i++) { const j = (de + passo * i + opcoes.length * (i + 1)) % opcoes.length; if (!opcoes[j]!.disabled) return j; }
  return -1;
}

/** Para onde a tecla leva a opção ativa, ou nada. `escrevendo`: Home e End são do texto. */
export function mover(key: string, ativa: number, opcoes: readonly Opcao[], escrevendo = false): number | undefined {
  if (key === "ArrowDown") return seguinte(opcoes, ativa, 1);
  if (key === "ArrowUp") return seguinte(opcoes, ativa < 0 ? opcoes.length : ativa, -1);
  if (!escrevendo && key === "Home") return seguinte(opcoes, -1, 1);
  if (!escrevendo && key === "End") return seguinte(opcoes, opcoes.length, -1);
}

/** Digitar em uma lista sem busca leva à opção que começa assim. Repetir a mesma letra passa por todas. */
export function usePorLetra() {
  const texto = useRef(""), espera = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(espera.current), []);
  return (key: string, ativa: number, opcoes: readonly Opcao[]) => {
    if (key.length !== 1 || (key === " " && !texto.current)) return;
    clearTimeout(espera.current);
    espera.current = setTimeout(() => { texto.current = ""; }, 700);
    texto.current += semAcento(key);
    const letra = texto.current[0]!, mesma = [...texto.current].every(l => l === letra), quer = mesma ? letra : texto.current, desde = mesma ? ativa + 1 : Math.max(0, ativa);
    for (let i = 0; i < opcoes.length; i++) { const j = (desde + i) % opcoes.length, o = opcoes[j]!; if (!o.disabled && semAcento(o.label).startsWith(quer)) return j; }
  };
}
