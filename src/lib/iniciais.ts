/** Sem foto, as iniciais: a biblioteca nunca busca imagem por conta própria. */
export const iniciais = (nome: string) => nome.trim().split(/\s+/).slice(0, 2).map(parte => parte[0]?.toUpperCase()).join("");
