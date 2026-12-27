import { useEffect, useRef, type RefObject } from "react";
import { mudanca } from "../formatos/edicao/edicao";

export interface Simbolos { group: string; decimal: string }
export interface Leitura {
  /** O texto do campo, com o decimal do idioma. */
  texto: string;
  cursor: number;
  /** O trecho inserido de uma vez era um número negativo. */
  negativo: boolean;
}

/**
 * "R$ 1.234,56", "$1,234.56", "12.50": o último separador com 1 ou 2 números depois é o decimal; os outros são de milhar.
 * Com 3 casas ou mais, vale também o decimal do idioma. `null` se não há número.
 */
function lerTrecho(texto: string, decimal: string, casas: number) {
  if (!/\d/.test(texto)) return null;
  const fim = /[.,](\d+)\D*$/.exec(texto), fracao = fim?.[1] ?? "";
  const separa = !!fim && (fracao.length <= 2 || (casas > 2 && texto[fim.index] === decimal && texto.indexOf(decimal) === fim.index));
  const numero = (separa ? texto.slice(0, fim.index) : texto).replace(/\D/g, "") + (separa ? decimal + fracao : "");
  return { numero, negativo: /^\D*[-−–]/.test(texto) };
}

/**
 * Lê ponto e vírgula como a pessoa quis dizer, em campo de número com separador de milhar.
 *
 * Só o que ela insere abre as casas decimais: apagar em "1.250" deixa 125, e não 1,25. O separador que não é o decimal do
 * idioma é provisório: o terceiro número depois dele diz que era de milhar, como em "1.250,00" escrito à mão.
 */
export function useSeparador(campo: RefObject<HTMLInputElement | null>, { group, decimal }: Simbolos, casas: number) {
  const selecao = useRef<number>(undefined);
  /** Vale enquanto o campo mostra `texto`. `volta` é o que havia antes de o ponto virar milhar. */
  const provisorio = useRef<{ texto: string; volta?: { texto: string; cursor: number }; cursor: number } | null>(null);

  useEffect(() => {
    const input = campo.current;
    // O onBeforeInput do React não é o do navegador.
    const guardar = () => { selecao.current = input?.selectionStart ?? undefined; };
    input?.addEventListener("beforeinput", guardar);
    return () => input?.removeEventListener("beforeinput", guardar);
  }, [campo]);

  const semMilhar = (texto: string) => texto.split(group).join("");

  /** `null`: nada a mudar. */
  function ler(antes: string, input: HTMLInputElement, evento: Event): Leitura | null {
    const { inicio, fim, trecho } = mudanca(antes, input.value, input.selectionEnd ?? input.value.length, (evento as InputEvent).inputType, selecao.current);
    selecao.current = undefined;
    const lembrado = provisorio.current && provisorio.current.texto === semMilhar(antes) ? provisorio.current : null;
    const guardar = (texto: string, cursor: number, volta?: { texto: string; cursor: number }) => { provisorio.current = { texto: semMilhar(texto), cursor, volta }; };
    const antesDele = antes.slice(0, inicio), depoisDele = antes.slice(fim);
    provisorio.current = null;

    if (!trecho) {
      if (lembrado?.volta && fim === lembrado.cursor && inicio === fim - 1) {
        const { texto, cursor } = lembrado.volta;
        guardar(texto, cursor);
        return { texto, cursor, negativo: false };
      }
      const texto = antesDele + depoisDele;
      if (lembrado && texto.includes(decimal)) guardar(texto, inicio);
      return { texto, cursor: inicio, negativo: false };
    }

    let inserido = trecho, negativo = false, aberto = !!lembrado && !lembrado.volta;
    if (/^[.,]$/.test(trecho)) {
      // Já há um decimal: sobre ele, só passa.
      if ((antesDele + depoisDele).includes(decimal)) {
        provisorio.current = lembrado;
        return { texto: antes, cursor: depoisDele.startsWith(decimal) ? fim + 1 : fim, negativo: false };
      }
      inserido = decimal;
      aberto = trecho !== decimal;
    } else if (trecho.length > 1) {
      const lido = lerTrecho(trecho, decimal, casas);
      if (!lido) return null;
      inserido = (lido.negativo ? "-" : "") + lido.numero;
      negativo = lido.negativo;
      aberto = false;
    }

    let texto = antesDele + inserido + depoisDele;
    const cursor = inicio + inserido.length;
    if (!aberto || !texto.includes(decimal)) return { texto, cursor, negativo };
    const [inteiro = "", fracao = ""] = texto.split(decimal);
    if (casas < 3 && fracao.length === 3 && /^-?[1-9]/.test(inteiro)) {
      texto = inteiro + group + fracao;
      guardar(texto, cursor, { texto: antes, cursor: fim });
    } else guardar(texto, cursor);
    return { texto, cursor, negativo };
  }

  return { ler, esquecer: () => { provisorio.current = null; } };
}
