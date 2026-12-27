const NOMES: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: "\u00a0", colon: ":", copy: "©", reg: "®", trade: "™", hellip: "…", mdash: "—", ndash: "–",
  rarr: "→", larr: "←", times: "×", middot: "·", bull: "•", deg: "°", euro: "€", laquo: "«", raquo: "»", ordm: "º", ordf: "ª",
};

/** `&amp;` e `&#38;` viram o caractere. Nome fora da lista fica como veio. */
export const decifrar = (texto: string) => texto.includes("&") ? texto.replace(/&(?:#(\d{1,7})|#x([\da-f]{1,6})|([a-z]{2,8}));/gi, (tudo, decimal?: string, hexa?: string, nome?: string) => {
  if (nome) return Object.hasOwn(NOMES, nome) ? NOMES[nome]! : tudo;
  const codigo = decimal ? Number(decimal) : Number.parseInt(hexa!, 16);
  return codigo && codigo <= 0x10ffff ? String.fromCodePoint(codigo) : "\ufffd";
}) : texto;

// Uma bandeira legítima usa etiquetas Unicode: ela vem primeiro na busca, e fica.
// Saem: etiquetas, meio caractere solto, controles de direção, largura zero, controles e preenchimentos que não se veem.
const INVISIVEIS = /(\u{1F3F4}[\u{E0020}-\u{E007E}]{2,6}\u{E007F})|[\u{E0000}-\u{E0FFF}\p{Cs}\u200b\u200e\u200f\u202a-\u202e\u2060-\u206f\ufeff\u00ad\u034f\u061c\u115f\u1160\u180e\u3164\uffa0\ufff9-\ufffb\0-\x08\v\f\x0e-\x1f\x7f-\x9f]/gu;
// O emoji composto usa um ou dois destes entre as partes. Três seguidos só servem para esconder texto.
const EMENDAS = /[\u200c\u200d\ufe00-\ufe0f]{3,}/g;

/** Tira o que a pessoa não vê, mas um robô leria, e o que troca a ordem das letras. */
export const limpar = (texto: string) => texto.replace(INVISIVEIS, "$1").replace(EMENDAS, "");
