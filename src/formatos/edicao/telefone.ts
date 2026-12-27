import { lerColagem, lerValor, limpo, mostrar, semZero, separar, valido } from "../telefone";
import { logica, noFim, posicao, type Formato } from "./edicao";

const aceito = /[\d+]/, FORA = /^(\+|00)?(.*)$/;
const doBrasil = (numero: string) => {
  const certo = semZero(numero);
  return `${certo === numero ? "" : "0 "}${mostrar({ brasil: true, numero: certo }).replace("+55 ", "")}`;
};

/** A tela para o que foi digitado: nenhum algarismo some, nem o 55 e o zero da frente, que só saem ao deixar o campo. */
function montar(digitado: string): string {
  const [, fora, numero = ""] = FORA.exec(digitado)!;
  if (fora) return fora + (numero.startsWith("55") ? `55 ${doBrasil(numero.slice(2))}`.trim() : separar(numero));
  const certo = semZero(digitado), resto = certo.slice(2), tamanho = semZero(resto).length;
  // Com 12 números, 55 é o país, menos quando os 11 primeiros já são um telefone do DDD 55: aí o último é um dedo a mais.
  if (certo.startsWith("55") && (tamanho === 11 || (tamanho === 10 && !valido({ brasil: true, numero: certo.slice(0, 11) }))))
    return `${certo === digitado ? "" : "0 "}55 ${doBrasil(resto)}`;
  return doBrasil(digitado);
}

function cabe(digitado: string) {
  const [, fora, resto = ""] = FORA.exec(digitado)!, numero = fora ? resto : semZero(digitado);
  return numero.startsWith("55") ? semZero(numero.slice(2)).length <= 11 : numero.length <= (fora ? 15 : 11);
}

export const telefone: Formato<string> = {
  valor: texto => { const lido = lerColagem(texto); return lido ? limpo(lido) : ""; },
  texto: value => { const lido = lerValor(value ?? "") ?? lerColagem(value ?? ""); return lido ? mostrar(lido) : ""; },
  valido({ texto, digitado }) {
    const lido = lerColagem(texto);
    // O WhatsApp ainda usa celular de 8 números; quem digita um quase sempre esqueceu um algarismo.
    return lido !== null && valido(lido) && !(digitado && lido.brasil && /^..[6-9]\d{7}$/.test(lido.numero));
  },
  editar(antes, edicao) {
    const { trecho } = edicao, tudo = antes.texto.replace(/[^\d+]/g, ""), umaTecla = trecho.length === 1;
    let { a, b } = logica(antes.texto, edicao, aceito);
    const lido = umaTecla || !trecho ? null : lerColagem(trecho);
    if (trecho.length > 1 && !lido) return null;
    if (umaTecla && !(trecho === "+" ? a === 0 && !tudo.slice(b).includes("+") : /\d/.test(trecho))) return antes;
    const mais = trecho.length > 0 && a === 0 && /^\D*\+/.test(trecho);
    // Antes do + não entra número.
    if (trecho && !mais && !b && tudo.startsWith("+")) a = b = 1;
    const novos = (mais ? "+" : "") + trecho.replace(/\D/g, "");
    const digitado = tudo.slice(0, a) + novos + tudo.slice(b).replace("+", trecho ? "" : "+");
    if (umaTecla && !cabe(digitado)) return null;
    const texto = montar(digitado);
    // Colado sobre tudo, ou um telefone inteiro que não completa o que já havia: troca o campo.
    if (lido?.numero && ((!a && b === tudo.length) || (valido(lido) && !telefone.valido(noFim(texto))))) return noFim(mostrar(lido));
    return { texto, cursor: posicao(texto, aceito, a + novos.length), digitado: !lido };
  },
};
