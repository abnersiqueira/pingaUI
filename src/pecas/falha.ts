/** O que anunciar numa falha. TypeError e DOMException vêm do navegador, em inglês técnico ("Failed to fetch"). */
export const mensagemDaFalha = (error: unknown, padrao: string) =>
  error instanceof Error && !(error instanceof TypeError || error instanceof DOMException) && error.message ? error.message : padrao;
