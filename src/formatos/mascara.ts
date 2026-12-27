/** Põe `limpo` na máscara, com `#` por caractere. O excesso vai no fim, sem separador. */
export function mascarar(limpo: string, mascara: string) {
  let texto = "", i = 0;
  for (const c of mascara) {
    if (i >= limpo.length) break;
    texto += c === "#" ? limpo[i++] : c;
  }
  return texto + limpo.slice(i);
}

/** Dígito verificador, módulo 11: cada caractere vale o código ASCII menos 48; pesos de 2 a `maior`, da direita para a esquerda. */
function digito(base: string, maior: number) {
  let soma = 0;
  for (let i = 0; i < base.length; i++) soma += (base.charCodeAt(base.length - 1 - i) - 48) * (2 + (i % (maior - 1)));
  const resto = soma % 11;
  return resto < 2 ? 0 : 11 - resto;
}
export function digitosConferem(limpo: string, maior: number) {
  const base = limpo.slice(0, -2), primeiro = digito(base, maior);
  return limpo.slice(-2) === `${primeiro}${digito(base + primeiro, maior)}`;
}

/** Marcas de direção e de largura zero, que vêm junto ao copiar do WhatsApp e do Excel. */
export const semInvisiveis = (texto: string) => texto.replace(/[\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, "").trim();
