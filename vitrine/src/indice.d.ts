declare module "virtual:indice" {
  const indice: { slug: string; titulo: string; resumo: string; termos: string; grupo: string; completo: boolean; exemplos: { arquivo: string; titulo: string }[] }[];
  export default indice;
}
