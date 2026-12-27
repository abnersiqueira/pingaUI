import { isValidCep, mascaraCep } from "../cep";
import { isValidCnpj, mascaraCnpj } from "../cnpj";
import { isValidCpf, mascaraCpf } from "../cpf";
import { mascarar } from "../mascara";
import { logica, posicao, type Formato } from "./edicao";

interface Opcoes {
  mascara: string;
  aceito: RegExp;
  /** O formato inteiro, com ou sem separadores. */
  completo: string;
  confere: (value: string) => boolean;
}

function mascarado({ mascara, aceito, completo, confere }: Opcoes): Formato<string> {
  const filtrar = (texto: string) => [...texto].filter(c => aceito.test(c)).join("").toUpperCase();
  const cabem = filtrar(mascara.replace(/#/g, "0")).length;
  // Isolado de letras e números, para as letras do rótulo e um número de rua não entrarem.
  const inteiro = new RegExp(`(?:^|[^\\p{L}\\p{N}])(${completo})(?![\\p{L}\\p{N}])`, "gu");
  return {
    valor: filtrar,
    texto: value => mascarar(filtrar(value ?? ""), mascara),
    valido: ({ texto }) => confere(filtrar(texto)),
    editar(antes, edicao) {
      const { trecho } = edicao, tudo = filtrar(antes.texto), novos = filtrar(trecho), { a, b } = logica(antes.texto, edicao, aceito);
      const umaTecla = trecho.length === 1;
      if (trecho && !novos) return umaTecla ? antes : null;
      if (umaTecla && tudo.length - (b - a) + 1 > cabem) return null;
      const achados = [...trecho.matchAll(inteiro)];
      const troca = achados.length === 1 ? filtrar(achados[0]![1]!) : undefined;
      const texto = mascarar(troca ?? tudo.slice(0, a) + novos + tudo.slice(b), mascara);
      return { texto, cursor: posicao(texto, aceito, troca?.length ?? a + novos.length), digitado: trecho.length < 2 };
    },
  };
}

// PURE: quem usa um campo não leva o formato dos outros.
export const cpf = /* @__PURE__ */ mascarado({ mascara: mascaraCpf, aceito: /\d/, completo: "\\d{3}\\.?\\d{3}\\.?\\d{3}-?\\d{2}", confere: isValidCpf });
export const cnpj = /* @__PURE__ */ mascarado({ mascara: mascaraCnpj, aceito: /[A-Za-z\d]/, completo: "[A-Za-z\\d]{2}\\.?[A-Za-z\\d]{3}\\.?[A-Za-z\\d]{3}/?[A-Za-z\\d]{4}-?\\d{2}", confere: isValidCnpj });
export const cep = /* @__PURE__ */ mascarado({ mascara: mascaraCep, aceito: /\d/, completo: "\\d{5}-?\\d{3}", confere: isValidCep });
