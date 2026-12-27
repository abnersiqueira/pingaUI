import { centavos, emCentavos, escrever, milhares } from "../reais";
import { semInvisiveis } from "../mascara";
import { logica, noFim, posicao, type Estado, type Formato } from "./edicao";

const LIMITE = 12, aceito = /[^ ]/;

/** O texto com espaço no lugar dos pontos de milhar. Um ponto com menos de 3 números depois, no fim e sem vírgula, abre os centavos. */
function semMilhar(texto: string) {
  const ponto = texto.lastIndexOf(".");
  const provisorio = ponto >= 0 && !texto.includes(",") && texto.length - ponto <= 3;
  return [...texto].map((c, i) => (c === "." && !(provisorio && i === ponto) ? " " : c)).join("");
}
const partes = (logico: string) => {
  const [, sinal = "", inteiro = "", marca = "", casas = ""] = /^(-?)(\d*)([.,]?)(\d*)$/.exec(logico) ?? [];
  return { sinal, inteiro, marca, casas };
};

/** Monta a tela, com o cursor depois de `n` caracteres que não são ponto de milhar. `null` quando não cabe. */
function montar(logico: string, n: number, antes: Estado | null): Estado | null {
  let { sinal, inteiro, marca, casas } = partes(logico), milhar = false;
  if (casas.length > 2) {
    // O terceiro número depois do ponto diz que ele era de milhar.
    if (marca !== "." || casas.length > 3 || !/^[1-9]/.test(inteiro)) return null;
    if (n > sinal.length + inteiro.length) n--;
    inteiro += casas; marca = casas = ""; milhar = true;
  }
  if (antes && inteiro.length > LIMITE) return null;
  // Com zero na frente, "0.500" pareceria meio real.
  const texto = sinal + (/^0\d/.test(inteiro) ? inteiro : milhares(inteiro)) + marca + casas;
  return { texto, cursor: posicao(semMilhar(texto), aceito, n), digitado: true, antes: milhar && antes ? antes : undefined };
}

/** O único valor de um texto colado, em centavos. `null` se há dois, se é negativo, se não é um número inteiro à vista ou se não cabe. */
function lerColado(texto: string): number | null {
  let numero = "" as string;
  const molde = texto.replace(/R\$/gi, "").replace(/[.,]?\d[\d.,]*/g, n => { numero = n.replace(/[.,]+$/, ""); return "\0"; });
  if (!numero || /\0.*\0|[-−–]\s*\0|\0[-−–]|\(\s*\0\s*\)|\0\s*(%|(k|mi|mil|bi|tri|[mbt]\p{L}*lh\p{L}+)(?!\p{L}))/isu.test(molde)) return null;
  const [, grupos, milhar, , marca, casas = ""] = /^([1-9]\d{0,2}([.,])\d{3}(\2\d{3})*)(?:([.,])(\d+))?$/.exec(numero) ?? [];
  // Uma vírgula só é decimal: "1,234" fica para a leitura simples.
  if (grupos && (marca ? marca !== milhar || (marca === "." && casas.length < 3) : milhar === "." || grupos.length > 7)) numero = `${grupos.replace(/\D/g, "")}.${casas}`;
  else if (!/^\d*[.,]?\d*$/.test(numero)) return null;
  const total = centavos(numero.replace(",", "."));
  return total < 10 ** (LIMITE + 2) ? total : null;
}

export const reais: Formato<number | null> = {
  valor(texto) {
    const { sinal, inteiro, casas } = partes(semMilhar(texto).replace(/ /g, ""));
    if (!inteiro && !casas) return null;
    const n = Number(`${inteiro || 0}.${casas || 0}`);
    return sinal && n ? -n : n;
  },
  texto: value => { const total = emCentavos(value); return total === null ? "" : escrever(total); },
  valido: () => true,
  editar(antes, edicao) {
    const visto = semMilhar(antes.texto), logico = visto.replace(/ /g, ""), marca = logico.search(/[.,]/);
    let { a, b } = logica(visto, edicao, aceito);
    // Antes do sinal não entra nada.
    if (edicao.trecho && !b && logico.startsWith("-")) a = b = 1;
    // Apagar um trecho que leva a vírgula não junta reais com centavos.
    const direita = (a <= marca && marca < b && b < logico.length ? logico[marca]! : "") + logico.slice(b);
    if (!edicao.trecho) {
      if (antes.antes && !edicao.paraFrente && edicao.fim === antes.cursor && edicao.inicio === edicao.fim - 1) return antes.antes;
      if (b - a === 1 && a === marca && b < logico.length) return montar(logico, edicao.paraFrente ? b : a, null);
      return montar(logico.slice(0, a) + direita, a, null);
    }
    const trecho = edicao.trecho.length === 1 ? edicao.trecho : semInvisiveis(edicao.trecho), esquerda = logico.slice(0, a);
    const volta = { texto: antes.texto, cursor: edicao.fim, digitado: true };
    if (/^\d+$/.test(trecho)) return montar(esquerda + trecho + direita, a + trecho.length, volta);
    if (edicao.trecho.length > 1) {
      const total = lerColado(trecho);
      return total === null ? null : noFim(escrever(total));
    }
    if (trecho !== "," && trecho !== ".") return antes;
    // Já há uma vírgula logo ali: só passa por ela.
    if (/^[.,]/.test(direita)) return montar(esquerda + direita, a + 1, volta);
    if (/[.,]/.test(esquerda + direita) || direita.length > 2) return null;
    return montar(esquerda + trecho + direita, a + 1, volta);
  },
};
